import type { User } from 'firebase/auth';
import { CloudUpload, Database, ExternalLink } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnalysisTab } from './components/AnalysisTab';
import { ComparisonTab } from './components/ComparisonTab';
import { ConfirmDialog } from './components/ConfirmDialog';
import {
  DatabaseTab,
  type CloudStatusInfo,
  type DriveStatusInfo,
} from './components/DatabaseTab';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { IdentityTab } from './components/IdentityTab';
import { QuestionnaireTab } from './components/QuestionnaireTab';
import { ToastContainer } from './components/ToastContainer';
import { DISC_PROFILES } from './data/discData';
import type {
  ActiveTab,
  AssessmentRecord,
  DiscAnswerMap,
  ParticipantDraft,
  ToastMessage,
} from './types/disc';
import {
  STORAGE_KEYS,
  calculateMmiScores,
  countCompletedBlocks,
  createSampleRecords,
  generateRecordId,
  generateSimulatedAnswers,
  getTodayIsoDate,
  loadStoredRecords,
  resolveThreeGraphProfiles,
  saveStoredRecords,
  sendRecordToWebhook,
} from './utils/discEngine';
import {
  addAdminToFirestore,
  checkIsAdminUser,
  createAssessmentInFirestore,
  deleteAssessmentFromFirestore,
  deleteBulkAssessmentsFromFirestore,
  formatUserFriendlyFirestoreError,
  listAdminsFromFirestore,
  removeAdminFromFirestore,
  subscribeToAssessments,
  updateAssessmentRoleInFirestore,
  uploadLocalRecordsToFirestore,
  type AdminUserEntry,
} from './utils/firestoreDb';
import {
  getDriveAccessToken,
  parseFirebaseAuthError,
  signInWithGoogle,
  signInWithGoogleDrive,
  signOutAccount,
  subscribeToAuthState,
} from './utils/googleDriveAuth';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_DRIVE_FOLDER_URL,
  DRIVE_DB_FILENAME,
  DriveAuthExpiredError,
  loadRecordsFromDrive,
  saveRecordsToDrive,
  uploadCsvSnapshotToDrive,
} from './utils/googleDriveDb';

const BASE_NAV_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'identity', label: 'Petunjuk & Identitas' },
  { id: 'questionnaire', label: 'Kuesioner' },
  { id: 'analysis', label: 'Analisis Individu' },
  { id: 'database', label: 'Rekap & Database' },
];

const ADMIN_COMPARISON_TAB: { id: ActiveTab; label: string } = {
  id: 'comparison',
  label: 'DISC Comparison',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('identity');

  // Local fallback cache (also preserves any pre-cloud entries until uploaded)
  const [localRecords, setLocalRecords] = useState<AssessmentRecord[]>(() => loadStoredRecords());

  // Central real-time Firestore records (authoritative whenever user is signed in)
  const [cloudRecords, setCloudRecords] = useState<AssessmentRecord[]>([]);
  const [cloudLoaded, setCloudLoaded] = useState(false);

  // Firebase Auth & Role state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [admins, setAdmins] = useState<AdminUserEntry[]>([]);
  const [isLoggingInCloud, setIsLoggingInCloud] = useState(false);
  const [isMigratingLocal, setIsMigratingLocal] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  // Google Drive Backup OAuth state (token kept strictly in memory via googleDriveAuth.ts)
  const [isDriveConnected, setIsDriveConnected] = useState(false);
  const [isLoggingInDrive, setIsLoggingInDrive] = useState(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [driveFolderName, setDriveFolderName] = useState<string | null>(null);
  const [driveFileId, setDriveFileId] = useState<string | null>(null);
  const [driveFileExists, setDriveFileExists] = useState(false);
  const [driveLastSyncedAt, setDriveLastSyncedAt] = useState<string | null>(null);

  // Pending record awaiting Google Sign-In so every participant saves to the shared cloud DB
  const [pendingSignInRecord, setPendingSignInRecord] = useState<AssessmentRecord | null>(null);

  // Active records come strictly from the central Cloud Firestore database once signed in
  const records = authUser ? cloudRecords : [];

  // Selected record for Tab 3
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);

  // Draft participant identity & 24-block M/L answers
  const [draft, setDraft] = useState<ParticipantDraft>(() => ({
    participantName: '',
    gender: '',
    roleDepartment: '',
    assessmentDate: getTodayIsoDate(),
  }));
  const [answers, setAnswers] = useState<DiscAnswerMap>({});

  // Optional Google Apps Script webhook URL
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.WEBHOOK_URL) || '';
    } catch {
      return '';
    }
  });

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist localRecords cache to localStorage
  useEffect(() => {
    saveStoredRecords(localRecords);
  }, [localRecords]);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user, driveToken) => {
      setAuthUser(user);
      setAuthReady(true);
      setIsDriveConnected(Boolean(user && driveToken));
      if (!user) {
        setIsAdmin(false);
        setCloudRecords([]);
        setCloudLoaded(false);
      }
    });
    return unsubscribe;
  }, []);

  // Check admin privilege & attach real-time Firestore onSnapshot listener when signed in
  const authUid = authUser?.uid ?? null;
  const authEmail = authUser?.email ?? null;
  useEffect(() => {
    if (!authReady || !authUser || !authUid) {
      setIsAdmin(false);
      return;
    }

    let cancelled = false;
    let unsubscribeSnapshot: (() => void) | null = null;
    setIsAdmin(false);

    const startLiveSync = async () => {
      const adminFlag = await checkIsAdminUser(authUser);
      if (cancelled) return;
      setIsAdmin(adminFlag);
      if (adminFlag) {
        try {
          const list = await listAdminsFromFirestore();
          if (!cancelled) setAdmins(list);
        } catch {
          // ignore if admin list cannot be read
        }
      } else {
        setAdmins([]);
      }

      unsubscribeSnapshot = subscribeToAssessments({
        user: authUser,
        isAdmin: adminFlag,
        onData: (items) => {
          setCloudRecords(items);
          setCloudLoaded(true);
          setActiveRecordId((prev) => {
            if (prev && items.some((r) => r.id === prev)) return prev;
            return items[0]?.id ?? null;
          });
        },
        onError: (err) => {
          setCloudLoaded(true);
          pushToast(
            'error',
            'Gagal memuat database cloud',
            err.message.includes('permission')
              ? 'Akses ditolak. Pastikan akun Google Anda terverifikasi.'
              : 'Periksa koneksi internet Anda lalu muat ulang halaman.'
          );
        },
      });
    };

    void startLiveSync();

    return () => {
      cancelled = true;
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, [authReady, authUser, authUid, authEmail, pushToast]);

  // Count how many pre-existing local records are not yet in Firestore (so Renny can migrate old data in 1 click)
  const unsyncedLocalRecords = useMemo(() => {
    if (!authUser || !cloudLoaded) return [];
    const cloudIds = new Set(cloudRecords.map((r) => r.id));
    return localRecords.filter((r) => !cloudIds.has(r.id));
  }, [authUser, cloudLoaded, cloudRecords, localRecords]);

  // Standard Google Sign-In for central real-time Firestore database
  const handleSignInCloud = useCallback(async () => {
    setIsLoggingInCloud(true);
    try {
      const user = await signInWithGoogle();
      setUnauthorizedDomain(null);
      pushToast(
        'success',
        'Berhasil masuk ke Database Cloud',
        `Terhubung sebagai ${user.displayName || user.email}. Data tersinkronisasi secara real-time.`
      );
    } catch (err) {
      const parsed = parseFirebaseAuthError(err, 'Login Google gagal');
      if (parsed.isUnauthorizedDomain) {
        setUnauthorizedDomain(window.location.hostname || 'domain-ini');
      }
      pushToast('error', parsed.title, parsed.message);
    } finally {
      setIsLoggingInCloud(false);
    }
  }, [pushToast]);

  const handleSignOutAll = useCallback(async () => {
    await signOutAccount();
    setIsDriveConnected(false);
    setDriveFileId(null);
    setDriveFileExists(false);
    setDriveLastSyncedAt(null);
    pushToast('info', 'Anda telah keluar', 'Masuk kembali dengan Google untuk sinkronisasi cloud.');
  }, [pushToast]);

  const handleMigrateLocalToCloud = useCallback(async () => {
    if (!authUser || unsyncedLocalRecords.length === 0) return;
    setIsMigratingLocal(true);
    try {
      const existingIds = new Set(cloudRecords.map((r) => r.id));
      const uploadedCount = await uploadLocalRecordsToFirestore(
        unsyncedLocalRecords,
        existingIds,
        authUser
      );
      // Clear migrated local-only cache so count drops to 0 cleanly
      setLocalRecords([]);
      pushToast(
        'success',
        `${uploadedCount} data lokal berhasil diunggah ke Cloud`,
        'Seluruh data lama kini tersimpan permanen di database cloud terpusat.'
      );
    } catch (err) {
      pushToast(
        'error',
        'Gagal migrasi data lokal',
        formatUserFriendlyFirestoreError(err, 'Gagal mengunggah data lokal ke cloud.')
      );
    } finally {
      setIsMigratingLocal(false);
    }
  }, [authUser, cloudRecords, pushToast, unsyncedLocalRecords]);

  // Google Drive error handler
  const handleDriveError = useCallback(
    (err: unknown, fallbackTitle: string) => {
      if (err instanceof DriveAuthExpiredError) {
        setIsDriveConnected(false);
        pushToast('error', 'Sesi Google Drive berakhir', err.message);
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengakses Google Drive.';
      pushToast('error', fallbackTitle, message);
    },
    [pushToast]
  );

  // Read-only load from Google Drive folder
  const loadFromDriveWithToken = useCallback(
    async (accessToken: string, showSuccessToast = true) => {
      setIsSyncingDrive(true);
      try {
        const result = await loadRecordsFromDrive(accessToken, DEFAULT_DRIVE_FOLDER_ID);
        setDriveFolderName(result.folderName);
        setDriveFileId(result.fileId);
        setDriveFileExists(result.fileExists);
        if (result.updatedAt) {
          setDriveLastSyncedAt(result.updatedAt);
        }

        if (result.fileExists && showSuccessToast) {
          pushToast(
            'success',
            `Folder "${result.folderName}" terhubung`,
            `Ditemukan file cadangan ${DRIVE_DB_FILENAME} (${result.records.length} peserta). Klik "Sinkronkan ke Drive" untuk memperbarui cadangan dari database cloud.`
          );
        } else if (showSuccessToast) {
          pushToast(
            'info',
            `Folder "${result.folderName}" terhubung`,
            `Klik "Sinkronkan ke Drive" atau "Simpan CSV ke Drive" untuk mencadangkan data cloud ke folder ini.`
          );
        }
      } catch (err) {
        handleDriveError(err, 'Gagal mengakses folder Google Drive');
      } finally {
        setIsSyncingDrive(false);
      }
    },
    [handleDriveError, pushToast]
  );

  const writeRecordsToDrive = useCallback(
    async (nextRecords: AssessmentRecord[], successTitle: string) => {
      const token = getDriveAccessToken();
      if (!token) {
        setIsDriveConnected(false);
        pushToast(
          'error',
          'Google Drive belum terhubung',
          'Klik "Hubungkan Google Drive" terlebih dahulu.'
        );
        return;
      }

      setIsSyncingDrive(true);
      try {
        const saved = await saveRecordsToDrive(
          token,
          nextRecords,
          driveFileId,
          DEFAULT_DRIVE_FOLDER_ID
        );
        setDriveFileId(saved.fileId);
        setDriveFileExists(true);
        setDriveLastSyncedAt(saved.updatedAt);
        pushToast(
          'success',
          successTitle,
          `${nextRecords.length} laporan tersimpan pada ${saved.fileName} di folder Google Drive.`
        );
      } catch (err) {
        handleDriveError(err, 'Gagal mencadangkan ke Google Drive');
      } finally {
        setIsSyncingDrive(false);
      }
    },
    [driveFileId, handleDriveError, pushToast]
  );

  const handleConnectDrive = useCallback(async () => {
    setIsLoggingInDrive(true);
    try {
      const { accessToken } = await signInWithGoogleDrive();
      setUnauthorizedDomain(null);
      setIsDriveConnected(true);
      await loadFromDriveWithToken(accessToken, true);
    } catch (err) {
      const parsed = parseFirebaseAuthError(err, 'Koneksi Google Drive dibatalkan');
      if (parsed.isUnauthorizedDomain) {
        setUnauthorizedDomain(window.location.hostname || 'domain-ini');
      }
      pushToast('error', parsed.title, parsed.message);
    } finally {
      setIsLoggingInDrive(false);
    }
  }, [loadFromDriveWithToken, pushToast]);

  const handleDisconnectDrive = useCallback(() => {
    setIsDriveConnected(false);
    setDriveFileId(null);
    setDriveFileExists(false);
    setDriveLastSyncedAt(null);
    pushToast('info', 'Koneksi Google Drive diputus', 'Database cloud real-time tetap aktif.');
  }, [pushToast]);

  const handleReloadFromDrive = useCallback(async () => {
    const token = getDriveAccessToken();
    if (!token) {
      setIsDriveConnected(false);
      pushToast('error', 'Sesi Drive berakhir', 'Silakan klik "Hubungkan Google Drive" kembali.');
      return;
    }
    await loadFromDriveWithToken(token, true);
  }, [loadFromDriveWithToken, pushToast]);

  const handleSyncCurrentToDrive = useCallback(() => {
    void writeRecordsToDrive(records, 'Cadangan Google Drive berhasil diperbarui');
  }, [records, writeRecordsToDrive]);

  const handleUploadCsvToDrive = useCallback(async () => {
    const token = getDriveAccessToken();
    if (!token) {
      setIsDriveConnected(false);
      pushToast('error', 'Sesi Drive berakhir', 'Silakan klik "Hubungkan Google Drive" kembali.');
      return;
    }

    setIsSyncingDrive(true);
    try {
      const saved = await uploadCsvSnapshotToDrive(token, records, DEFAULT_DRIVE_FOLDER_ID);
      setDriveLastSyncedAt(saved.updatedAt);
      pushToast(
        'success',
        'Rekap CSV tersimpan di Google Drive',
        `File ${saved.fileName} berhasil diunggah ke folder Google Drive Anda.`
      );
    } catch (err) {
      handleDriveError(err, 'Gagal mengunggah CSV ke Google Drive');
    } finally {
      setIsSyncingDrive(false);
    }
  }, [handleDriveError, pushToast, records]);

  // Keep activeRecordId valid if records change
  const activeRecord = useMemo(() => {
    if (records.length === 0) return null;
    if (activeRecordId) {
      const found = records.find((r) => r.id === activeRecordId);
      if (found) return found;
    }
    return records[0];
  }, [records, activeRecordId]);

  const completedBlockCount = useMemo(() => countCompletedBlocks(answers), [answers]);

  const switchTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartNewAssessment = useCallback(() => {
    setDraft({
      participantName: '',
      gender: '',
      roleDepartment: '',
      assessmentDate: getTodayIsoDate(),
    });
    setAnswers({});
    switchTab('identity');
  }, [switchTab]);

  const handleSelectChoice = useCallback(
    (blockId: number, kind: 'most' | 'least', optionIndex: number) => {
      setAnswers((prev) => {
        const current = prev[blockId] ?? { most: null, least: null };
        if (kind === 'most') {
          return {
            ...prev,
            [blockId]: {
              most: optionIndex,
              least: current.least === optionIndex ? null : current.least,
            },
          };
        }
        return {
          ...prev,
          [blockId]: {
            most: current.most === optionIndex ? null : current.most,
            least: optionIndex,
          },
        };
      });
    },
    []
  );

  const handleQuickSimulate = useCallback(() => {
    if (!authUser || !isAdmin) return;
    const simulated = generateSimulatedAnswers();
    setAnswers(simulated);
    if (!draft.participantName.trim()) {
      const sampleNames: Array<{ name: string; gender: 'Pria' | 'Wanita' }> = [
        { name: 'Dimas Anggara', gender: 'Pria' },
        { name: 'Larasati Putri', gender: 'Wanita' },
        { name: 'Fajar Nugroho', gender: 'Pria' },
        { name: 'Intan Permatasari', gender: 'Wanita' },
        { name: 'Hendra Wijaya', gender: 'Pria' },
      ];
      const pick = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      setDraft((prev) => ({
        ...prev,
        participantName: `${pick.name} (Simulasi)`,
        gender: prev.gender || pick.gender,
        roleDepartment: prev.roleDepartment || 'Divisi Operasional · Uji Coba',
      }));
    }
    pushToast(
      'info',
      'Simulasi 24 kotak M & L terisi',
      'Seluruh 24 kotak MMI Form A telah diisi otomatis. Klik Selesai & Simpan untuk melihat 3 grafik DISC.'
    );
  }, [authUser, draft.participantName, isAdmin, pushToast]);

  const handleClearAnswers = useCallback(() => {
    setAnswers({});
    pushToast('info', 'Jawaban dikosongkan', 'Seluruh pilihan M & L pada 24 kotak telah direset.');
  }, [pushToast]);

  // Save completed record into central Firestore cloud DB
  const persistAssessmentToCloud = useCallback(
    async (newRecord: AssessmentRecord, user: User) => {
      try {
        const savedId = await createAssessmentInFirestore(newRecord, user);
        setActiveRecordId(savedId);

        setDraft({
          participantName: '',
          gender: '',
          roleDepartment: '',
          assessmentDate: getTodayIsoDate(),
        });
        setAnswers({});

        const archetype = DISC_PROFILES[newRecord.profileType].archetype;
        pushToast(
          'success',
          'Tersimpan di Database Cloud Real-Time',
          `${newRecord.participantName} tercatat dengan profil ${newRecord.profileType} (${archetype}) — Mask: ${newRecord.publicProfileType}, Core: ${newRecord.coreProfileType}.`
        );
        switchTab('analysis');

        if (webhookUrl.trim()) {
          void sendRecordToWebhook(webhookUrl, newRecord).then((res) => {
            if (res.ok) {
              pushToast('info', 'Sinkronisasi Google Sheets', res.message);
            } else {
              pushToast('error', 'Sinkronisasi Webhook gagal', res.message);
            }
          });
        }
      } catch (err) {
        pushToast(
          'error',
          'Gagal menyimpan ke Cloud',
          formatUserFriendlyFirestoreError(err, 'Gagal menyimpan hasil asesmen ke database cloud.')
        );
      }
    },
    [pushToast, switchTab, webhookUrl]
  );

  const handleSubmitAssessment = useCallback(() => {
    const cleanName = draft.participantName.trim();
    if (!cleanName) {
      pushToast(
        'error',
        'Nama peserta wajib diisi',
        'Mohon lengkapi Nama Lengkap pada tab Petunjuk & Identitas terlebih dahulu.'
      );
      switchTab('identity');
      return;
    }

    const metrics = calculateMmiScores(answers);
    const { profileType, publicProfileType, coreProfileType } = resolveThreeGraphProfiles(metrics);

    const newRecord: AssessmentRecord = {
      id: generateRecordId(),
      timestamp: new Date().toISOString(),
      participantName: cleanName,
      gender: draft.gender,
      roleDepartment: draft.roleDepartment.trim(),
      assessmentDate: draft.assessmentDate || getTodayIsoDate(),
      testFormat: 'MMI_FORM_A',
      mostScores: metrics.most,
      leastScores: metrics.least,
      changeScores: metrics.change,
      scores: metrics.intensity,
      profileType,
      publicProfileType,
      coreProfileType,
      answers: { ...answers },
    };

    // If user is not signed in yet, prompt Google Sign-In so data goes straight to central Cloud DB
    if (!authUser) {
      setPendingSignInRecord(newRecord);
      return;
    }

    void persistAssessmentToCloud(newRecord, authUser);
  }, [answers, authUser, draft, persistAssessmentToCloud, pushToast, switchTab]);

  const handleSignInAndSavePending = useCallback(async () => {
    if (!pendingSignInRecord) return;
    const recordToSave = pendingSignInRecord;
    setIsLoggingInCloud(true);
    try {
      const user = await signInWithGoogle();
      setUnauthorizedDomain(null);
      setPendingSignInRecord(null);
      await persistAssessmentToCloud(recordToSave, user);
    } catch (err) {
      const parsed = parseFirebaseAuthError(err, 'Belum dapat menyimpan ke Cloud');
      if (parsed.isUnauthorizedDomain) {
        setUnauthorizedDomain(window.location.hostname || 'domain-ini');
      }
      pushToast('error', parsed.title, parsed.message);
    } finally {
      setIsLoggingInCloud(false);
    }
  }, [pendingSignInRecord, persistAssessmentToCloud, pushToast]);

  const handleViewDetail = useCallback(
    (id: string) => {
      setActiveRecordId(id);
      switchTab('analysis');
    },
    [switchTab]
  );

  const handleDeleteSingle = useCallback(
    async (id: string) => {
      const target = records.find((r) => r.id === id);
      if (authUser) {
        try {
          await deleteAssessmentFromFirestore(id);
          pushToast(
            'success',
            'Laporan dihapus dari Database Cloud',
            target
              ? `Data peserta ${target.participantName} telah dihapus permanen.`
              : 'Data peserta telah dihapus permanen.'
          );
          if (isDriveConnected) {
            const nextRecords = records.filter((r) => r.id !== id);
            void writeRecordsToDrive(nextRecords, 'Cadangan Google Drive diperbarui');
          }
        } catch (err) {
          pushToast(
            'error',
            'Gagal menghapus data',
            formatUserFriendlyFirestoreError(err, 'Pastikan Anda memiliki hak akses menghapus.')
          );
        }
        return;
      }

      const nextLocal = localRecords.filter((r) => r.id !== id);
      setLocalRecords(nextLocal);
      if (activeRecordId === id) {
        setActiveRecordId(nextLocal[0]?.id ?? null);
      }
      pushToast(
        'success',
        'Laporan lokal dihapus',
        target ? `Data peserta ${target.participantName} telah dihapus.` : 'Data telah dihapus.'
      );
    },
    [activeRecordId, authUser, isDriveConnected, localRecords, pushToast, records, writeRecordsToDrive]
  );

  const handleDeleteBulk = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      if (authUser) {
        try {
          await deleteBulkAssessmentsFromFirestore(ids);
          pushToast(
            'success',
            `${ids.length} laporan dihapus dari Cloud`,
            'Statistik dan daftar rekap telah diperbarui otomatis di semua perangkat.'
          );
          if (isDriveConnected) {
            const nextRecords = records.filter((r) => !idSet.has(r.id));
            void writeRecordsToDrive(nextRecords, 'Cadangan Google Drive diperbarui');
          }
        } catch (err) {
          pushToast(
            'error',
            'Gagal menghapus laporan terpilih',
            formatUserFriendlyFirestoreError(err, 'Terjadi kesalahan saat menghapus.')
          );
        }
        return;
      }

      const nextLocal = localRecords.filter((r) => !idSet.has(r.id));
      setLocalRecords(nextLocal);
      if (activeRecordId && idSet.has(activeRecordId)) {
        setActiveRecordId(nextLocal[0]?.id ?? null);
      }
      pushToast('success', `${ids.length} laporan lokal dihapus`);
    },
    [activeRecordId, authUser, isDriveConnected, localRecords, pushToast, records, writeRecordsToDrive]
  );

  const handleResetAll = useCallback(async () => {
    if (!authUser || !isAdmin) return;
    if (authUser) {
      try {
        const allIds = cloudRecords.map((r) => r.id);
        await deleteBulkAssessmentsFromFirestore(allIds);
        setLocalRecords([]);
        setActiveRecordId(null);
        pushToast(
          'success',
          'Seluruh database cloud direset',
          'Semua data laporan yang tampil telah dihapus permanen.'
        );
        if (isDriveConnected) {
          void writeRecordsToDrive([], 'Cadangan Google Drive dikosongkan');
        }
      } catch (err) {
        pushToast(
          'error',
          'Gagal mereset database cloud',
          formatUserFriendlyFirestoreError(err, 'Terjadi kesalahan saat menghapus data.')
        );
      }
      return;
    }

    setLocalRecords([]);
    setActiveRecordId(null);
    pushToast('success', 'Database lokal direset', 'Semua data lokal telah dihapus.');
  }, [authUser, cloudRecords, isAdmin, isDriveConnected, pushToast, writeRecordsToDrive]);

  const handleLoadSampleData = useCallback(() => {
    if (authUser) {
      pushToast(
        'info',
        'Mode Database Cloud Aktif',
        isAdmin
          ? 'Gunakan "Isi Simulasi Cepat" pada tab Kuesioner untuk mencoba pengiriman data langsung ke Cloud Database.'
          : 'Silakan lengkapi 24 kotak pada tab Kuesioner untuk menyimpan hasil asesmen ke Cloud Database.'
      );
      switchTab('questionnaire');
      return;
    }
    const samples = createSampleRecords();
    setLocalRecords(samples);
    setActiveRecordId(samples[0]?.id ?? null);
    pushToast(
      'success',
      'Data contoh lokal dimuat',
      `${samples.length} data peserta contoh ditambahkan ke penyimpanan lokal.`
    );
  }, [authUser, isAdmin, pushToast, switchTab]);

  const handleSaveWebhookUrl = useCallback(
    (url: string) => {
      if (!authUser || !isAdmin) return;
      setWebhookUrl(url);
      try {
        if (url) {
          localStorage.setItem(STORAGE_KEYS.WEBHOOK_URL, url);
        } else {
          localStorage.removeItem(STORAGE_KEYS.WEBHOOK_URL);
        }
      } catch {
        // ignore storage error
      }
    },
    [authUser, isAdmin]
  );

  const handleAddAdmin = useCallback(
    async (uid: string, email: string) => {
      if (!authUser || !isAdmin) return;
      try {
        await addAdminToFirestore(uid, email, authUser);
        const updated = await listAdminsFromFirestore();
        setAdmins(updated);
        pushToast(
          'success',
          'Admin tambahan aktif',
          `${email} sekarang dapat melihat seluruh data peserta dari perangkat lain.`
        );
      } catch (err) {
        pushToast(
          'error',
          'Gagal menambahkan Admin',
          err instanceof Error ? err.message : 'Periksa format UID dan email.'
        );
      }
    },
    [authUser, isAdmin, pushToast]
  );

  const handleRemoveAdmin = useCallback(
    async (uid: string) => {
      if (!authUser || !isAdmin) return;
      try {
        await removeAdminFromFirestore(uid);
        setAdmins((prev) => prev.filter((a) => a.uid !== uid));
        pushToast('success', 'Akses Admin dicabut', 'Akun tersebut kembali ke mode peserta biasa.');
      } catch (err) {
        pushToast(
          'error',
          'Gagal mencabut akses Admin',
          err instanceof Error ? err.message : 'Terjadi kesalahan.'
        );
      }
    },
    [authUser, isAdmin, pushToast]
  );

  const handleUpdateRoleDepartment = useCallback(
    async (recordId: string, nextRole: string): Promise<boolean> => {
      if (!authUser || !isAdmin) {
        pushToast(
          'error',
          'Akses khusus Administrator',
          'Hanya Administrator yang dapat mengubah jabatan peserta.'
        );
        return false;
      }

      const trimmedRole = nextRole.trim().slice(0, 160);
      try {
        const savedRole = await updateAssessmentRoleInFirestore(recordId, trimmedRole);
        setCloudRecords((prev) =>
          prev.map((item) =>
            item.id === recordId ? { ...item, roleDepartment: savedRole } : item
          )
        );
        pushToast(
          'success',
          'Jabatan peserta diperbarui',
          savedRole
            ? `Posisi jabatan diperbarui menjadi "${savedRole}". Evaluasi kesesuaian dan prioritas jabatan telah diperbarui otomatis.`
            : 'Posisi jabatan dikosongkan dan disimpan ke database cloud.'
        );
        if (isDriveConnected) {
          const nextRecords = records.map((item) =>
            item.id === recordId ? { ...item, roleDepartment: savedRole } : item
          );
          void writeRecordsToDrive(nextRecords, 'Cadangan Google Drive diperbarui');
        }
        return true;
      } catch (err) {
        pushToast(
          'error',
          'Gagal memperbarui jabatan',
          formatUserFriendlyFirestoreError(err, 'Pastikan akun Anda memiliki hak akses Administrator.')
        );
        return false;
      }
    },
    [authUser, isAdmin, isDriveConnected, pushToast, records, writeRecordsToDrive]
  );

  const verifiedAdmin = Boolean(authUser && isAdmin);

  const visibleNavTabs = useMemo(
    () => (verifiedAdmin ? [...BASE_NAV_TABS, ADMIN_COMPARISON_TAB] : BASE_NAV_TABS),
    [verifiedAdmin]
  );

  // Guard: non-admin users can never stay on the Admin-only DISC Comparison tab
  useEffect(() => {
    if (!verifiedAdmin && activeTab === 'comparison') {
      setActiveTab('identity');
    }
  }, [verifiedAdmin, activeTab]);

  const cloudStatus: CloudStatusInfo = useMemo(
    () => ({
      signedIn: Boolean(authUser),
      isAdmin: verifiedAdmin,
      userUid: authUser?.uid || null,
      userName: authUser?.displayName || null,
      userEmail: authUser?.email || null,
      loading: !authReady || (Boolean(authUser) && !cloudLoaded),
      isLoggingIn: isLoggingInCloud,
      unsyncedLocalCount: unsyncedLocalRecords.length,
      isMigratingLocal,
      unauthorizedDomain,
    }),
    [
      authReady,
      authUser,
      cloudLoaded,
      verifiedAdmin,
      isLoggingInCloud,
      isMigratingLocal,
      unauthorizedDomain,
      unsyncedLocalRecords.length,
    ]
  );

  const driveStatus: DriveStatusInfo = useMemo(
    () => ({
      connected: isDriveConnected,
      userName: authUser?.displayName || null,
      userEmail: authUser?.email || null,
      folderName: driveFolderName,
      fileExists: driveFileExists,
      lastSyncedAt: driveLastSyncedAt,
      isLoggingIn: isLoggingInDrive,
      isSyncing: isSyncingDrive,
    }),
    [
      authUser,
      driveFileExists,
      driveFolderName,
      driveLastSyncedAt,
      isDriveConnected,
      isLoggingInDrive,
      isSyncingDrive,
    ]
  );

  return (
    <div className="print-root-reset min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation Bar (Strict 3-Zone Contract: Brand — 4 Single-Line Tabs — 1 Primary Action) */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => switchTab('identity')}
            className="text-left text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded"
          >
            DISC Analytics
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links (Desktop) */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 md:flex">
            {visibleNavTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'database' && records.length > 0 && (
                    <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-400">
                      ({records.length})
                    </span>
                  )}
                  {isActive && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white" />}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleStartNewAssessment}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              Asesmen Baru
            </button>
          </div>
        </div>

        {/* Mobile Compact Horizontal Tabs */}
        <nav
          aria-label="Navigasi utama mobile"
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-800 px-3 md:hidden"
        >
          {visibleNavTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === 'database' && records.length > 0 && (
                  <span className="ml-1 font-mono text-[11px] tabular-nums text-slate-400">
                    ({records.length})
                  </span>
                )}
                {isActive && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-white" />}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Viewport */}
      <main className="print-full-width mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {/* Compact Central Cloud Database Status Bar on Tabs 1-3 */}
        {activeTab !== 'database' && activeTab !== 'comparison' && (
          <div className="no-print mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <Database className="h-4 w-4 shrink-0 text-slate-700" />
              {authUser ? (
                <>
                  <span className="font-semibold text-emerald-700">
                    {isAdmin
                      ? 'Database Cloud Real-Time · Mode Admin'
                      : 'Database Cloud Real-Time Aktif'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-600">{authUser.email}</span>
                  {verifiedAdmin && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <a
                        href={DEFAULT_DRIVE_FOLDER_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline"
                      >
                        <span>Folder Drive</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </>
                  )}
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-800">
                    Database Cloud Terpusat Belum Aktif
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    Masuk dengan Google agar hasil pengisian Anda otomatis terkumpul di dashboard
                    pusat.
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!authUser ? (
                <GoogleSignInButton
                  onClick={handleSignInCloud}
                  loading={isLoggingInCloud}
                  label="Masuk dengan Google"
                />
              ) : (
                <>
                  {unsyncedLocalRecords.length > 0 && (
                    <button
                      type="button"
                      onClick={handleMigrateLocalToCloud}
                      disabled={isMigratingLocal}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <CloudUpload className="h-3.5 w-3.5" />
                      <span>
                        {isMigratingLocal
                          ? 'Mengunggah...'
                          : `Unggah ${unsyncedLocalRecords.length} Data Lokal`}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => switchTab('database')}
                    className="text-left text-xs font-semibold text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
                  >
                    Lihat Rekap ({records.length}) →
                  </button>
                  {!verifiedAdmin && (
                    <button
                      type="button"
                      onClick={handleSignOutAll}
                      className="text-left text-xs font-medium text-slate-500 hover:text-rose-600 hover:underline whitespace-nowrap shrink-0"
                    >
                      Keluar
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'identity' && (
          <IdentityTab
            draft={draft}
            onChangeDraft={setDraft}
            onStartTest={() => switchTab('questionnaire')}
            completedBlockCount={completedBlockCount}
            isAdmin={verifiedAdmin}
          />
        )}

        {activeTab === 'questionnaire' && (
          <QuestionnaireTab
            draft={draft}
            answers={answers}
            isAdmin={verifiedAdmin}
            onSelectChoice={handleSelectChoice}
            onQuickSimulate={handleQuickSimulate}
            onClearAnswers={handleClearAnswers}
            onGoToIdentity={() => switchTab('identity')}
            onSubmitAssessment={handleSubmitAssessment}
          />
        )}

        {activeTab === 'analysis' && (
          <AnalysisTab
            record={activeRecord}
            allRecords={records}
            isAdmin={verifiedAdmin}
            onSelectRecord={(id) => setActiveRecordId(id)}
            onUpdateRoleDepartment={handleUpdateRoleDepartment}
            onStartNewAssessment={handleStartNewAssessment}
            onGoToDatabase={() => switchTab('database')}
            onCopySuccess={() =>
              pushToast(
                'success',
                'Ringkasan teks disalin',
                'Hasil analisis lengkap siap ditempel di email, dokumen, atau pesan.'
              )
            }
            onCopyError={() =>
              pushToast(
                'error',
                'Gagal menyalin ke clipboard',
                'Pastikan izin clipboard aktif pada browser Anda.'
              )
            }
          />
        )}

        {activeTab === 'database' && (
          <DatabaseTab
            records={records}
            webhookUrl={webhookUrl}
            cloudStatus={cloudStatus}
            driveStatus={driveStatus}
            admins={admins}
            onAddAdmin={handleAddAdmin}
            onRemoveAdmin={handleRemoveAdmin}
            onSignInCloud={handleSignInCloud}
            onSignOutCloud={handleSignOutAll}
            onMigrateLocalToCloud={handleMigrateLocalToCloud}
            onConnectDrive={handleConnectDrive}
            onDisconnectDrive={handleDisconnectDrive}
            onReloadFromDrive={handleReloadFromDrive}
            onSyncToDrive={handleSyncCurrentToDrive}
            onUploadCsvToDrive={handleUploadCsvToDrive}
            onSaveWebhookUrl={handleSaveWebhookUrl}
            onViewDetail={handleViewDetail}
            onUpdateRoleDepartment={handleUpdateRoleDepartment}
            onDeleteSingle={handleDeleteSingle}
            onDeleteBulk={handleDeleteBulk}
            onResetAll={handleResetAll}
            onLoadSampleData={handleLoadSampleData}
            onStartNewAssessment={handleStartNewAssessment}
            onNotify={pushToast}
          />
        )}

        {activeTab === 'comparison' && verifiedAdmin && (
          <ComparisonTab
            records={records}
            authUser={authUser}
            webhookUrl={webhookUrl}
            onViewDetail={handleViewDetail}
            onNotify={pushToast}
          />
        )}
      </main>

      {/* Print-Only Repeating PDF Watermark (visible on every printed PDF page) */}
      <div className="print-watermark-layer" aria-hidden="true">
        <span className="print-watermark-text">by Renny Antikawati</span>
        <span className="print-watermark-text">by Renny Antikawati</span>
        <span className="print-watermark-text">by Renny Antikawati</span>
      </div>
      <div className="print-watermark-footer" aria-hidden="true">
        by Renny Antikawati
      </div>

      {/* Quiet Minimal Footer */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            DISC Behavioral Assessment &amp; Analytics Dashboard ·{' '}
            <strong className="font-semibold text-slate-700">Pembuat: Renny Antikawati</strong>
          </span>
          <span>
            Database Cloud Real-Time (Firestore) &amp; Cadangan Google Drive · Ekspor CSV UTF-8
          </span>
        </div>
      </footer>

      {/* Prompt Google Sign-In before saving so every participant's submission reaches the central Cloud DB */}
      <ConfirmDialog
        open={pendingSignInRecord !== null}
        title="Masuk dengan Google untuk Menyimpan ke Database Pusat"
        message={
          pendingSignInRecord
            ? `Hasil asesmen atas nama ${pendingSignInRecord.participantName} siap disimpan. Masuk dengan akun Google agar data Anda otomatis masuk ke Database Cloud Terpusat dan langsung tercatat di dashboard.`
            : ''
        }
        confirmLabel={isLoggingInCloud ? 'Menghubungkan...' : 'Masuk dengan Google & Simpan'}
        cancelLabel="Batal"
        variant="neutral"
        onConfirm={handleSignInAndSavePending}
        onCancel={() => setPendingSignInRecord(null)}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
