import type { User } from 'firebase/auth';
import { ExternalLink, FolderSync } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnalysisTab } from './components/AnalysisTab';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DatabaseTab, type DriveStatusInfo } from './components/DatabaseTab';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { IdentityTab } from './components/IdentityTab';
import { QuestionnaireTab } from './components/QuestionnaireTab';
import { ToastContainer } from './components/ToastContainer';
import { DISC_PROFILES } from './data/discData';
import type {
  ActiveTab,
  AssessmentRecord,
  ParticipantDraft,
  ToastMessage,
} from './types/disc';
import {
  STORAGE_KEYS,
  calculateScores,
  createSampleRecords,
  determineProfileType,
  generateRecordId,
  generateSimulatedAnswers,
  getTodayIsoDate,
  loadStoredRecords,
  saveStoredRecords,
  sendRecordToWebhook,
} from './utils/discEngine';
import {
  getDriveAccessToken,
  initDriveAuth,
  signInWithGoogleDrive,
  signOutGoogleDrive,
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

const NAV_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'identity', label: 'Petunjuk & Identitas' },
  { id: 'questionnaire', label: 'Kuesioner' },
  { id: 'analysis', label: 'Analisis Individu' },
  { id: 'database', label: 'Rekap & Database' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('identity');

  // Permanent storage records (local cache + Google Drive synced database)
  const [records, setRecords] = useState<AssessmentRecord[]>(() => loadStoredRecords());

  // Selected record for Tab 3 (default latest)
  const [activeRecordId, setActiveRecordId] = useState<string | null>(() => {
    const initial = loadStoredRecords();
    return initial.length > 0 ? initial[0].id : null;
  });

  // Draft participant identity & answers
  const [draft, setDraft] = useState<ParticipantDraft>(() => ({
    participantName: '',
    roleDepartment: '',
    assessmentDate: getTodayIsoDate(),
  }));
  const [answers, setAnswers] = useState<Record<number, number>>({});

  // Optional Google Apps Script webhook URL
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.WEBHOOK_URL) || '';
    } catch {
      return '';
    }
  });

  // Google Drive Auth & Sync State (token kept strictly in memory via googleDriveAuth.ts)
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [isDriveConnected, setIsDriveConnected] = useState(false);
  const [isLoggingInDrive, setIsLoggingInDrive] = useState(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [driveFolderName, setDriveFolderName] = useState<string | null>(null);
  const [driveFileId, setDriveFileId] = useState<string | null>(null);
  const [driveFileExists, setDriveFileExists] = useState(false);
  const [driveLastSyncedAt, setDriveLastSyncedAt] = useState<string | null>(null);

  // Pending new assessment record awaiting explicit confirmation before writing to Google Drive
  const [pendingDriveRecord, setPendingDriveRecord] = useState<AssessmentRecord | null>(null);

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

  // Initialize Firebase Auth listener for Google Drive
  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user) => {
        setDriveUser(user);
        setIsDriveConnected(true);
      },
      () => {
        setDriveUser(null);
        setIsDriveConnected(false);
      }
    );
    return unsubscribe;
  }, []);

  // Persist records to localStorage whenever changed
  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

  const handleDriveError = useCallback(
    (err: unknown, fallbackTitle: string) => {
      if (err instanceof DriveAuthExpiredError) {
        setDriveUser(null);
        setIsDriveConnected(false);
        pushToast('error', 'Sesi Google Drive berakhir', err.message);
        return;
      }
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengakses Google Drive.';
      pushToast('error', fallbackTitle, message);
    },
    [pushToast]
  );

  // Read-only load from user's Google Drive folder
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

        if (result.fileExists) {
          setRecords(result.records);
          setActiveRecordId((prev) => {
            if (prev && result.records.some((r) => r.id === prev)) return prev;
            return result.records[0]?.id ?? null;
          });
          if (showSuccessToast) {
            pushToast(
              'success',
              'Database Google Drive dimuat',
              `${result.records.length} data peserta dimuat dari "${result.folderName}" (${DRIVE_DB_FILENAME}).`
            );
          }
        } else if (showSuccessToast) {
          pushToast(
            'info',
            `Folder "${result.folderName}" terhubung`,
            `Belum ada file ${DRIVE_DB_FILENAME} di folder ini. Klik "Sinkronkan ke Drive" di tab Rekap & Database untuk menyimpan database awal.`
          );
        }
      } catch (err) {
        handleDriveError(err, 'Gagal memuat database Google Drive');
      } finally {
        setIsSyncingDrive(false);
      }
    },
    [handleDriveError, pushToast]
  );

  // Write/update JSON database file in Google Drive (ONLY invoked after explicit user confirmation)
  const writeRecordsToDrive = useCallback(
    async (nextRecords: AssessmentRecord[], successTitle: string) => {
      const token = getDriveAccessToken();
      if (!token) {
        setIsDriveConnected(false);
        pushToast(
          'error',
          'Belum masuk ke Google Drive',
          'Silakan klik "Masuk dengan Google" untuk menyinkronkan data ke Google Drive.'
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
          `${nextRecords.length} laporan tersimpan pada ${saved.fileName} di Google Drive.`
        );
      } catch (err) {
        handleDriveError(err, 'Gagal menyimpan ke Google Drive');
      } finally {
        setIsSyncingDrive(false);
      }
    },
    [driveFileId, handleDriveError, pushToast]
  );

  const handleConnectDrive = useCallback(async () => {
    setIsLoggingInDrive(true);
    try {
      const { user, accessToken } = await signInWithGoogleDrive();
      setDriveUser(user);
      setIsDriveConnected(true);
      await loadFromDriveWithToken(accessToken, true);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : err instanceof Error
          ? err.message
          : 'Gagal masuk dengan akun Google.';
      pushToast('error', 'Login Google dibatalkan', msg);
    } finally {
      setIsLoggingInDrive(false);
    }
  }, [loadFromDriveWithToken, pushToast]);

  const handleDisconnectDrive = useCallback(async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setIsDriveConnected(false);
    setDriveFileId(null);
    setDriveFileExists(false);
    setDriveLastSyncedAt(null);
    pushToast(
      'info',
      'Akun Google terputus',
      'Data tetap tersimpan aman di penyimpanan lokal browser.'
    );
  }, [pushToast]);

  const handleReloadFromDrive = useCallback(async () => {
    const token = getDriveAccessToken();
    if (!token) {
      setIsDriveConnected(false);
      pushToast('error', 'Sesi login diperlukan', 'Silakan masuk dengan Google terlebih dahulu.');
      return;
    }
    await loadFromDriveWithToken(token, true);
  }, [loadFromDriveWithToken, pushToast]);

  const handleSyncCurrentToDrive = useCallback(() => {
    void writeRecordsToDrive(records, 'Sinkronisasi Google Drive berhasil');
  }, [records, writeRecordsToDrive]);

  const handleUploadCsvToDrive = useCallback(async () => {
    const token = getDriveAccessToken();
    if (!token) {
      setIsDriveConnected(false);
      pushToast('error', 'Sesi login diperlukan', 'Silakan masuk dengan Google terlebih dahulu.');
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

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  const switchTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartNewAssessment = useCallback(() => {
    setDraft({
      participantName: '',
      roleDepartment: '',
      assessmentDate: getTodayIsoDate(),
    });
    setAnswers({});
    switchTab('identity');
  }, [switchTab]);

  const handleSelectAnswer = useCallback((questionId: number, value: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const handleQuickSimulate = useCallback(() => {
    const simulated = generateSimulatedAnswers();
    setAnswers(simulated);
    if (!draft.participantName.trim()) {
      const sampleNames = [
        'Dimas Anggara',
        'Larasati Putri',
        'Fajar Nugroho',
        'Intan Permatasari',
        'Hendra Wijaya',
      ];
      const randomName = sampleNames[Math.floor(Math.random() * sampleNames.length)];
      setDraft((prev) => ({
        ...prev,
        participantName: `${randomName} (Simulasi)`,
        roleDepartment: prev.roleDepartment || 'Divisi Operasional · Uji Coba',
      }));
    }
    pushToast(
      'info',
      'Simulasi 32 pernyataan terisi',
      'Seluruh jawaban telah diisi otomatis untuk uji coba. Klik Selesai & Simpan untuk melihat hasil.'
    );
  }, [draft.participantName, pushToast]);

  const handleClearAnswers = useCallback(() => {
    setAnswers({});
    pushToast('info', 'Jawaban dikosongkan', 'Seluruh pilihan pada kuesioner telah direset.');
  }, [pushToast]);

  // Finalize saving a completed assessment record (locally + optionally to Drive after confirmation)
  const commitNewAssessmentRecord = useCallback(
    (newRecord: AssessmentRecord, syncToDrive: boolean) => {
      const nextRecords = [newRecord, ...records];
      setRecords(nextRecords);
      setActiveRecordId(newRecord.id);

      // Reset draft for next participant
      setDraft({
        participantName: '',
        roleDepartment: '',
        assessmentDate: getTodayIsoDate(),
      });
      setAnswers({});

      const archetype = DISC_PROFILES[newRecord.profileType].archetype;
      pushToast(
        'success',
        'Hasil asesmen berhasil disimpan',
        `${newRecord.participantName} tercatat dengan profil ${newRecord.profileType} (${archetype}).`
      );

      switchTab('analysis');

      if (syncToDrive && isDriveConnected) {
        void writeRecordsToDrive(nextRecords, 'Tersimpan ke Google Drive');
      }

      // Non-blocking sync to Google Apps Script Webhook if configured
      if (webhookUrl.trim()) {
        void sendRecordToWebhook(webhookUrl, newRecord).then((res) => {
          if (res.ok) {
            pushToast('info', 'Sinkronisasi Google Sheets', res.message);
          } else {
            pushToast('error', 'Sinkronisasi Webhook gagal', res.message);
          }
        });
      }
    },
    [isDriveConnected, pushToast, records, switchTab, webhookUrl, writeRecordsToDrive]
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

    const scores = calculateScores(answers);
    const profileType = determineProfileType(scores);
    const newRecord: AssessmentRecord = {
      id: generateRecordId(),
      timestamp: new Date().toISOString(),
      participantName: cleanName,
      roleDepartment: draft.roleDepartment.trim(),
      assessmentDate: draft.assessmentDate || getTodayIsoDate(),
      scores,
      profileType,
      answers: { ...answers },
    };

    // Mandatory explicit user confirmation before writing/mutating Google Drive database
    if (isDriveConnected) {
      setPendingDriveRecord(newRecord);
      return;
    }

    commitNewAssessmentRecord(newRecord, false);
  }, [answers, commitNewAssessmentRecord, draft, isDriveConnected, pushToast, switchTab]);

  const handleConfirmSaveToDrive = useCallback(() => {
    if (!pendingDriveRecord) return;
    const recordToSave = pendingDriveRecord;
    setPendingDriveRecord(null);
    commitNewAssessmentRecord(recordToSave, true);
  }, [commitNewAssessmentRecord, pendingDriveRecord]);

  const handleViewDetail = useCallback(
    (id: string) => {
      setActiveRecordId(id);
      switchTab('analysis');
    },
    [switchTab]
  );

  const handleDeleteSingle = useCallback(
    (id: string) => {
      const target = records.find((r) => r.id === id);
      const nextRecords = records.filter((r) => r.id !== id);
      setRecords(nextRecords);
      if (activeRecordId === id) {
        setActiveRecordId(nextRecords.length > 0 ? nextRecords[0].id : null);
      }
      pushToast(
        'success',
        'Laporan berhasil dihapus',
        target
          ? `Data peserta ${target.participantName} telah dihapus permanen.`
          : 'Data peserta telah dihapus permanen.'
      );
      if (isDriveConnected) {
        void writeRecordsToDrive(nextRecords, 'Database Google Drive diperbarui');
      }
    },
    [activeRecordId, isDriveConnected, pushToast, records, writeRecordsToDrive]
  );

  const handleDeleteBulk = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      const nextRecords = records.filter((r) => !idSet.has(r.id));
      setRecords(nextRecords);
      if (activeRecordId && idSet.has(activeRecordId)) {
        setActiveRecordId(nextRecords.length > 0 ? nextRecords[0].id : null);
      }
      pushToast(
        'success',
        `${ids.length} laporan dihapus permanen`,
        'Statistik dan daftar rekap telah diperbarui otomatis.'
      );
      if (isDriveConnected) {
        void writeRecordsToDrive(nextRecords, 'Database Google Drive diperbarui');
      }
    },
    [activeRecordId, isDriveConnected, pushToast, records, writeRecordsToDrive]
  );

  const handleResetAll = useCallback(() => {
    setRecords([]);
    setActiveRecordId(null);
    pushToast(
      'success',
      'Seluruh database direset',
      'Semua data laporan telah dihapus permanen dari penyimpanan lokal.'
    );
    if (isDriveConnected) {
      void writeRecordsToDrive([], 'Database Google Drive dikosongkan');
    }
  }, [isDriveConnected, pushToast, writeRecordsToDrive]);

  const handleLoadSampleData = useCallback(() => {
    const samples = createSampleRecords();
    setRecords(samples);
    setActiveRecordId(samples[0]?.id ?? null);
    pushToast(
      'success',
      'Data contoh berhasil dimuat',
      `${samples.length} data peserta contoh ditambahkan ke database lokal.`
    );
  }, [pushToast]);

  const handleSaveWebhookUrl = useCallback((url: string) => {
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
  }, []);

  const driveStatus: DriveStatusInfo = useMemo(
    () => ({
      connected: isDriveConnected,
      userName: driveUser?.displayName || null,
      userEmail: driveUser?.email || null,
      folderName: driveFolderName,
      fileExists: driveFileExists,
      lastSyncedAt: driveLastSyncedAt,
      isLoggingIn: isLoggingInDrive,
      isSyncing: isSyncingDrive,
    }),
    [
      driveFileExists,
      driveFolderName,
      driveLastSyncedAt,
      driveUser,
      isDriveConnected,
      isLoggingInDrive,
      isSyncingDrive,
    ]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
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

          {/* Zone 2: 4 Clean Single-Line Navigation Links (Desktop) */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-7 md:flex">
            {NAV_TABS.map((tab) => {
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
          {NAV_TABS.map((tab) => {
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
        {/* Compact Google Drive Database Bar on Tabs 1-3 (Tab 4 renders the full Drive control card) */}
        {activeTab !== 'database' && (
          <div className="no-print mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <FolderSync className="h-4 w-4 shrink-0 text-slate-700" />
              {isDriveConnected ? (
                <>
                  <span className="font-semibold text-emerald-700">Google Drive Terhubung</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    Folder:{' '}
                    <strong className="font-medium text-slate-800">
                      {driveFolderName || DEFAULT_DRIVE_FOLDER_ID}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-500">{driveUser?.email}</span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-800">Database Google Drive</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    Masuk dengan Google agar hasil asesmen otomatis tersimpan ke folder Drive tujuan.
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <a
                href={DEFAULT_DRIVE_FOLDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline"
              >
                <span>Buka Folder</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {!isDriveConnected ? (
              <GoogleSignInButton
                onClick={handleConnectDrive}
                loading={isLoggingInDrive}
                label="Masuk dengan Google"
              />
            ) : (
              <button
                type="button"
                onClick={() => switchTab('database')}
                className="text-left text-xs font-semibold text-slate-700 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                Kelola Sinkronisasi →
              </button>
            )}
          </div>
        )}

        {activeTab === 'identity' && (
          <IdentityTab
            draft={draft}
            onChangeDraft={setDraft}
            onStartTest={() => switchTab('questionnaire')}
            answeredCount={answeredCount}
          />
        )}

        {activeTab === 'questionnaire' && (
          <QuestionnaireTab
            draft={draft}
            answers={answers}
            onSelectAnswer={handleSelectAnswer}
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
            onSelectRecord={(id) => setActiveRecordId(id)}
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
            driveStatus={driveStatus}
            onConnectDrive={handleConnectDrive}
            onDisconnectDrive={handleDisconnectDrive}
            onReloadFromDrive={handleReloadFromDrive}
            onSyncToDrive={handleSyncCurrentToDrive}
            onUploadCsvToDrive={handleUploadCsvToDrive}
            onSaveWebhookUrl={handleSaveWebhookUrl}
            onViewDetail={handleViewDetail}
            onDeleteSingle={handleDeleteSingle}
            onDeleteBulk={handleDeleteBulk}
            onResetAll={handleResetAll}
            onLoadSampleData={handleLoadSampleData}
            onStartNewAssessment={handleStartNewAssessment}
            onNotify={pushToast}
          />
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            DISC Behavioral Assessment &amp; Analytics Dashboard ·{' '}
            <strong className="font-semibold text-slate-700">Pembuat: Renny Antikawati</strong>
          </span>
          <span>
            Database Google Drive &amp; penyimpanan lokal aktif · Ekspor CSV UTF-8 tersedia kapan saja
          </span>
        </div>
      </footer>

      {/* Explicit Confirmation Dialog before writing newly submitted assessment to Google Drive */}
      <ConfirmDialog
        open={pendingDriveRecord !== null}
        title="Simpan Hasil Asesmen ke Google Drive"
        message={
          pendingDriveRecord
            ? `Simpan hasil asesmen atas nama ${pendingDriveRecord.participantName} (Profil ${
                pendingDriveRecord.profileType
              }) ke file "${DRIVE_DB_FILENAME}" di folder Google Drive "${
                driveFolderName || DEFAULT_DRIVE_FOLDER_ID
              }"?`
            : ''
        }
        confirmLabel="Simpan ke Google Drive"
        cancelLabel="Batal"
        variant="neutral"
        onConfirm={handleConfirmSaveToDrive}
        onCancel={() => setPendingDriveRecord(null)}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
