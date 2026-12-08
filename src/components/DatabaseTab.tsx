import {
  AlertTriangle,
  Check,
  CloudUpload,
  Code2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FolderSync,
  Link2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ALL_PROFILE_CODES,
  DIMENSION_META,
  DISC_PROFILES,
  GOOGLE_APPS_SCRIPT_CODE,
} from '../data/discData';
import { PEOPLE_STRENGTH_PROFILES } from '../data/peopleInsights';
import type { AssessmentRecord, ProfileCode } from '../types/disc';
import {
  evaluateBehavioralIndicators,
  evaluateEntrepreneurPotential,
  evaluatePeopleOrientation,
  evaluateTeamCircumplex,
  evaluateThreeGraphConclusion,
  exportRecordsToCSV,
  formatIndonesianDate,
  formatSignedNumber,
  formatTimestamp,
  getEffectiveRecommendedJobLevels,
  isValidWebhookUrl,
  testWebhookConnection,
} from '../utils/discEngine';
import { FIREBASE_PROJECT_ID } from '../firebase';
import type { AdminUserEntry } from '../utils/firestoreDb';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_DRIVE_FOLDER_URL,
  DRIVE_DB_FILENAME,
} from '../utils/googleDriveDb';
import { ConfirmDialog } from './ConfirmDialog';
import { DiscCircumplexChart } from './DiscCircumplexChart';
import { GoogleSignInButton } from './GoogleSignInButton';

export interface DriveStatusInfo {
  connected: boolean;
  userName: string | null;
  userEmail: string | null;
  folderName: string | null;
  fileExists: boolean;
  lastSyncedAt: string | null;
  isLoggingIn: boolean;
  isSyncing: boolean;
}

export interface CloudStatusInfo {
  signedIn: boolean;
  isAdmin: boolean;
  userUid: string | null;
  userName: string | null;
  userEmail: string | null;
  loading: boolean;
  isLoggingIn: boolean;
  unsyncedLocalCount: number;
  isMigratingLocal: boolean;
  unauthorizedDomain: string | null;
}

interface DatabaseTabProps {
  records: AssessmentRecord[];
  webhookUrl: string;
  cloudStatus: CloudStatusInfo;
  driveStatus: DriveStatusInfo;
  admins: AdminUserEntry[];
  onAddAdmin: (uid: string, email: string) => Promise<void>;
  onRemoveAdmin: (uid: string) => Promise<void>;
  onSignInCloud: () => void;
  onSignOutCloud: () => void;
  onMigrateLocalToCloud: () => void;
  onConnectDrive: () => void;
  onDisconnectDrive: () => void;
  onReloadFromDrive: () => void;
  onSyncToDrive: () => void;
  onUploadCsvToDrive: () => void;
  onSaveWebhookUrl: (url: string) => void;
  onViewDetail: (id: string) => void;
  onDeleteSingle: (id: string) => void;
  onDeleteBulk: (ids: string[]) => void;
  onResetAll: () => void;
  onLoadSampleData: () => void;
  onStartNewAssessment: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type ConfirmAction =
  | { type: 'single'; id: string; name: string }
  | { type: 'bulk'; ids: string[] }
  | { type: 'resetAll' }
  | { type: 'syncDrive' }
  | { type: 'uploadCsvDrive' }
  | null;

export function DatabaseTab({
  records,
  webhookUrl,
  cloudStatus,
  driveStatus,
  admins,
  onAddAdmin,
  onRemoveAdmin,
  onSignInCloud,
  onSignOutCloud,
  onMigrateLocalToCloud,
  onConnectDrive,
  onDisconnectDrive,
  onReloadFromDrive,
  onSyncToDrive,
  onUploadCsvToDrive,
  onSaveWebhookUrl,
  onViewDetail,
  onDeleteSingle,
  onDeleteBulk,
  onResetAll,
  onLoadSampleData,
  onStartNewAssessment,
  onNotify,
}: DatabaseTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [profileFilter, setProfileFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [showConclusions, setShowConclusions] = useState(true);

  // Admin access management local form state
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Webhook local form state
  const [urlInput, setUrlInput] = useState(webhookUrl);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Filtered rows (supports searching by participant name, role, ID, or recommended profession/job title)
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesProfile = profileFilter === 'ALL' || rec.profileType === profileFilter;
      if (!matchesProfile) return false;
      if (!q) return true;
      const insight = DISC_PROFILES[rec.profileType];
      const peopleProfile = PEOPLE_STRENGTH_PROFILES[rec.profileType];
      const entrepreneur = evaluateEntrepreneurPotential(rec);
      const behavioralIndicators = evaluateBehavioralIndicators(rec);
      const effectiveJobLevels = getEffectiveRecommendedJobLevels(rec);
      const professionText = [
        ...insight.suitableProfessions,
        ...(entrepreneur.hasPotential ? ['Entrepreneur / Business Owner', 'enterpreneur', 'wirausaha'] : []),
      ]
        .join(' ')
        .toLowerCase();
      const jobTitleText = effectiveJobLevels
        .map((t) => `${t.level} ${t.titles.join(' ')}`)
        .join(' ')
        .toLowerCase();
      const peopleText = `${peopleProfile.headline} ${peopleProfile.teamRole} ${peopleProfile.leadershipStyle} ${behavioralIndicators.socialEnergy} ${behavioralIndicators.roleScope}`.toLowerCase();
      return (
        rec.participantName.toLowerCase().includes(q) ||
        rec.roleDepartment.toLowerCase().includes(q) ||
        rec.id.toLowerCase().includes(q) ||
        professionText.includes(q) ||
        jobTitleText.includes(q) ||
        peopleText.includes(q)
      );
    });
  }, [records, searchQuery, profileFilter]);

  // Aggregate statistics across all stored records
  const aggregateStats = useMemo(() => {
    const total = records.length;
    if (total === 0) {
      return {
        total: 0,
        avgD: 0,
        avgI: 0,
        avgS: 0,
        avgC: 0,
        topProfile: null as { code: ProfileCode; count: number; archetype: string } | null,
        distribution: [] as Array<{
          code: ProfileCode;
          count: number;
          archetype: string;
          fill: string;
        }>,
      };
    }

    let sumD = 0;
    let sumI = 0;
    let sumS = 0;
    let sumC = 0;
    const freqMap: Partial<Record<ProfileCode, number>> = {};

    for (const r of records) {
      sumD += r.changeScores.D;
      sumI += r.changeScores.I;
      sumS += r.changeScores.S;
      sumC += r.changeScores.C;
      freqMap[r.profileType] = (freqMap[r.profileType] || 0) + 1;
    }

    const distribution = (Object.entries(freqMap) as Array<[ProfileCode, number]>)
      .map(([code, count]) => {
        const insight = DISC_PROFILES[code];
        return {
          code,
          count,
          archetype: insight.archetype,
          fill: DIMENSION_META[insight.primary].hex,
        };
      })
      .sort((a, b) => b.count - a.count);

    return {
      total,
      avgD: Number((sumD / total).toFixed(1)),
      avgI: Number((sumI / total).toFixed(1)),
      avgS: Number((sumS / total).toFixed(1)),
      avgC: Number((sumC / total).toFixed(1)),
      topProfile: distribution[0] ?? null,
      distribution,
    };
  }, [records]);

  const teamCircumplex = useMemo(() => evaluateTeamCircumplex(records), [records]);

  const allVisibleSelected =
    filteredRecords.length > 0 && filteredRecords.every((r) => selectedIds.has(r.id));

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredRecords.forEach((r) => next.delete(r.id));
      } else {
        filteredRecords.forEach((r) => next.add(r.id));
      }
      return next;
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Prune any selected IDs that no longer exist in records
  const activeSelectedIds = useMemo(
    () => Array.from(selectedIds).filter((id) => records.some((r) => r.id === id)),
    [selectedIds, records]
  );

  const handleConfirmProceed = () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'single') {
      onDeleteSingle(confirmAction.id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(confirmAction.id);
        return next;
      });
    } else if (confirmAction.type === 'bulk') {
      onDeleteBulk(confirmAction.ids);
      setSelectedIds(new Set());
    } else if (confirmAction.type === 'resetAll') {
      if (cloudStatus.isAdmin) {
        onResetAll();
        setSelectedIds(new Set());
      }
    } else if (confirmAction.type === 'syncDrive') {
      if (cloudStatus.isAdmin) {
        onSyncToDrive();
      }
    } else if (confirmAction.type === 'uploadCsvDrive') {
      if (cloudStatus.isAdmin) {
        onUploadCsvToDrive();
      }
    }
    setConfirmAction(null);
  };

  const handleExportCSV = () => {
    if (!cloudStatus.isAdmin) return;
    if (records.length === 0) {
      onNotify('info', 'Belum ada data untuk diekspor', 'Tambahkan minimal satu asesmen peserta terlebih dahulu.');
      return;
    }
    exportRecordsToCSV(records);
    onNotify(
      'success',
      'File CSV berhasil diunduh',
      `${records.length} data peserta beserta skor M/L/Change dan rincian 24 kotak MMI Form A diekspor dalam format UTF-8 BOM.`
    );
  };

  const handleSaveWebhook = () => {
    if (!cloudStatus.isAdmin) return;
    const trimmed = urlInput.trim();
    if (!trimmed) {
      onSaveWebhookUrl('');
      onNotify('info', 'Webhook dinonaktifkan', 'Data asesmen tetap tersimpan permanen di penyimpanan lokal browser.');
      return;
    }
    if (!isValidWebhookUrl(trimmed)) {
      onNotify(
        'error',
        'Format URL tidak valid',
        'Pastikan URL Google Apps Script Web App diawali https://.'
      );
      return;
    }
    onSaveWebhookUrl(trimmed);
    onNotify(
      'success',
      'URL Webhook tersimpan',
      'Setiap pengisian kuesioner baru akan otomatis dikirimkan ke Google Sheets.'
    );
  };

  const handleClearWebhook = () => {
    if (!cloudStatus.isAdmin) return;
    setUrlInput('');
    onSaveWebhookUrl('');
    onNotify('info', 'URL Webhook dihapus', 'Pengiriman otomatis ke Google Sheets dimatikan.');
  };

  const handleTestWebhook = async () => {
    if (!cloudStatus.isAdmin) return;
    const targetUrl = urlInput.trim() || webhookUrl.trim();
    if (!targetUrl) {
      onNotify('error', 'URL Webhook masih kosong', 'Tempel URL Web App Google Apps Script terlebih dahulu.');
      return;
    }
    setIsTestingWebhook(true);
    const result = await testWebhookConnection(targetUrl);
    setIsTestingWebhook(false);
    onNotify(result.ok ? 'success' : 'error', result.ok ? 'Uji Koneksi Terkirim' : 'Uji Koneksi Gagal', result.message);
  };

  const handleCopyScript = async () => {
    if (!cloudStatus.isAdmin) return;
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      onNotify('success', 'Kode Apps Script disalin', 'Tempelkan pada menu Ekstensi → Apps Script di Google Sheets Anda.');
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      onNotify('error', 'Gagal menyalin kode', 'Silakan blok dan salin kode secara manual.');
    }
  };

  const confirmDialogConfig = useMemo<{
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'neutral';
  }>(() => {
    const driveSuffix = driveStatus.connected
      ? ` Perubahan ini juga akan memperbarui file ${DRIVE_DB_FILENAME} di folder Google Drive "${
          driveStatus.folderName || DEFAULT_DRIVE_FOLDER_ID
        }".`
      : '';

    if (!confirmAction) {
      return { title: '', message: '', confirmLabel: 'Konfirmasi', variant: 'danger' };
    }
    if (confirmAction.type === 'single') {
      return {
        title: 'Hapus Laporan Peserta',
        message: `Apakah Anda yakin ingin menghapus data peserta ${confirmAction.name}? Data yang dihapus tidak dapat dipulihkan dari penyimpanan lokal.${driveSuffix}`,
        confirmLabel: 'Ya, Hapus Data',
        variant: 'danger',
      };
    }
    if (confirmAction.type === 'bulk') {
      return {
        title: `Hapus ${confirmAction.ids.length} Laporan Terpilih`,
        message: `Apakah Anda yakin ingin menghapus secara permanen ${confirmAction.ids.length} laporan peserta yang dipilih? Statistik dashboard akan diperbarui otomatis.${driveSuffix}`,
        confirmLabel: `Hapus ${confirmAction.ids.length} Laporan`,
        variant: 'danger',
      };
    }
    if (confirmAction.type === 'syncDrive') {
      return {
        title: 'Sinkronkan Database ke Google Drive',
        message: `Simpan dan perbarui file "${DRIVE_DB_FILENAME}" di folder Google Drive "${
          driveStatus.folderName || DEFAULT_DRIVE_FOLDER_ID
        }" dengan ${records.length} data laporan peserta saat ini?`,
        confirmLabel: 'Simpan ke Google Drive',
        variant: 'neutral',
      };
    }
    if (confirmAction.type === 'uploadCsvDrive') {
      return {
        title: 'Simpan Rekap CSV ke Folder Google Drive',
        message: `Unggah file rekap CSV MMI Form A (termasuk skor M/L/Change & rincian 24 kotak untuk ${records.length} peserta) langsung ke folder Google Drive "${
          driveStatus.folderName || DEFAULT_DRIVE_FOLDER_ID
        }"? Jika file dengan nama tanggal hari ini sudah ada, isinya akan diperbarui.`,
        confirmLabel: 'Unggah CSV ke Drive',
        variant: 'neutral',
      };
    }
    return {
      title: 'Reset Seluruh Database Laporan',
      message: `Tindakan ini akan menghapus seluruh data asesmen peserta yang tersimpan permanen di browser ini.${driveSuffix} Disarankan untuk melakukan Export CSV terlebih dahulu sebelum melanjutkan.`,
      confirmLabel: 'Reset Semua Data',
      variant: 'danger',
    };
  }, [confirmAction, driveStatus.connected, driveStatus.folderName, records.length]);

  const handleCopyUid = async () => {
    if (!cloudStatus.userUid) return;
    try {
      await navigator.clipboard.writeText(cloudStatus.userUid);
      setCopiedUid(true);
      onNotify('success', 'ID Akun disalin', 'Berikan ID ini ke Admin agar akun Anda mendapat akses penuh.');
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      onNotify('error', 'Gagal menyalin ID Akun');
    }
  };

  const handleAddAdminSubmit = async () => {
    if (!newAdminUid.trim() || !newAdminEmail.trim()) {
      onNotify('error', 'Lengkapi UID dan Email', 'Masukkan UID akun dan email pengguna yang ingin diberi akses Admin.');
      return;
    }
    setIsSavingAdmin(true);
    try {
      await onAddAdmin(newAdminUid.trim(), newAdminEmail.trim());
      setNewAdminUid('');
      setNewAdminEmail('');
    } finally {
      setIsSavingAdmin(false);
    }
  };

  // Gate unauthenticated browsers so users never mistake empty/offline browser state for the shared Cloud DB
  if (!cloudStatus.signedIn) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Database Cloud Terpusat (Real-Time Lintas Laptop &amp; Browser)
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Rekap Permanen &amp; Database Laporan
          </h1>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
              <Database className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Masuk dengan Google untuk Sinkronisasi Data Lintas Perangkat
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Data peserta disimpan di <strong>Database Cloud Terpusat</strong> agar seluruh hasil
              pengisian dari berbagai laptop dan browser otomatis terkumpul di satu tempat. Masuk
              dengan akun Google Anda untuk memuat data real-time.
            </p>

            <div className="mt-6 flex justify-center">
              <GoogleSignInButton
                onClick={onSignInCloud}
                loading={cloudStatus.isLoggingIn}
                label="Masuk dengan Google"
              />
            </div>

            {cloudStatus.unauthorizedDomain && (
              <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5 text-left">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div>
                      <p className="text-sm font-semibold text-amber-950">
                        Domain Hosting Belum Didaftarkan di Firebase Authentication
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-900">
                        Login Google diblokir karena domain{' '}
                        <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold text-amber-950">
                          {cloudStatus.unauthorizedDomain}
                        </code>{' '}
                        belum masuk daftar <strong>Authorized Domains</strong> pada proyek Firebase.
                        Tambahkan domain ini sekali di Firebase Console agar login langsung aktif
                        tanpa perlu deploy ulang:
                      </p>
                    </div>

                    <ol className="list-decimal space-y-1 pl-4 text-xs text-amber-900">
                      <li>
                        Buka halaman <strong>Firebase Authentication Settings</strong> melalui tombol
                        di bawah.
                      </li>
                      <li>
                        Pilih tab <strong>Authorized domains</strong> lalu klik{' '}
                        <strong>Add domain</strong>.
                      </li>
                      <li>
                        Tempel domain{' '}
                        <span className="font-mono font-semibold">
                          {cloudStatus.unauthorizedDomain}
                        </span>{' '}
                        lalu klik <strong>Add</strong>, kemudian coba klik{' '}
                        <strong>Masuk dengan Google</strong> kembali.
                      </li>
                    </ol>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!cloudStatus.unauthorizedDomain) return;
                          try {
                            await navigator.clipboard.writeText(cloudStatus.unauthorizedDomain);
                            setCopiedDomain(true);
                            onNotify(
                              'success',
                              'Domain disalin',
                              `${cloudStatus.unauthorizedDomain} siap ditempel di Firebase Console.`
                            );
                            setTimeout(() => setCopiedDomain(false), 2000);
                          } catch {
                            onNotify('error', 'Gagal menyalin domain');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100"
                      >
                        {copiedDomain ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-amber-700" />
                        )}
                        <span>{copiedDomain ? 'Domain Disalin' : 'Salin Domain'}</span>
                      </button>

                      <a
                        href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-950"
                      >
                        <span>Buka Firebase Authorized Domains</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 text-left sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">01. Akun Admin</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Masuk dengan <span className="font-mono text-slate-700">renny.antikawati@gmail.com</span>{' '}
                  (atau admin tambahan) untuk melihat seluruh data semua peserta dari perangkat mana pun.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">02. Akun Peserta</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Setiap peserta yang mengisi dan login Google datanya langsung masuk real-time ke
                  dashboard Admin secara otomatis.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">03. Gunakan URL yang Sama</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Pastikan semua laptop/browser membuka alamat aplikasi terbaru yang sudah dipublikasikan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Heading, Export/Reset & Central Cloud Status Card (Admin Only) */}
      {cloudStatus.isAdmin ? (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Database Cloud Terpusat (Real-Time) &amp; Cadangan Google Drive
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Rekap Permanen &amp; Database Laporan
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCSV}
                disabled={records.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export ke CSV / Excel</span>
              </button>

              {records.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'resetAll' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Semua Data</span>
                </button>
              )}
            </div>
          </div>

          {/* Central Real-Time Cloud Database (Firestore) Status Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <Database className="h-4 w-4 shrink-0 text-slate-800" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Database Cloud Real-Time Terpusat
                  </h2>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-semibold text-emerald-700">
                    Aktif · Mode Admin (Semua Peserta)
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-500">
                  Akun: <span className="font-medium text-slate-700">{cloudStatus.userName}</span> (
                  {cloudStatus.userEmail}) · Seluruh hasil pengisian peserta dari semua laptop dan
                  browser otomatis masuk ke tabel ini secara real-time.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {cloudStatus.unsyncedLocalCount > 0 && (
                  <button
                    type="button"
                    onClick={onMigrateLocalToCloud}
                    disabled={cloudStatus.isMigratingLocal}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    <span>
                      {cloudStatus.isMigratingLocal
                        ? 'Mengunggah...'
                        : `Unggah ${cloudStatus.unsyncedLocalCount} Data Lokal ke Cloud`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowAdminPanel((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Kelola Admin ({admins.length + 1})</span>
                </button>

                <button
                  type="button"
                  onClick={onSignOutCloud}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar Akun</span>
                </button>
              </div>
            </div>

            {/* Collapsible Additional Admin Management Panel (Admin Only) */}
            {showAdminPanel && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Tambah Admin Dashboard (Akses Lihat Semua Peserta di Perangkat Lain)
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Jika rekan tim di laptop lain menggunakan akun Google berbeda dan perlu melihat
                  seluruh hasil peserta, minta mereka klik &quot;Salin ID Akun&quot; lalu tambahkan
                  di bawah ini.
                </p>

                <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Tempel ID Akun (UID)"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Email Google rekan (contoh: hr@perusahaan.com)"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddAdminSubmit()}
                    disabled={isSavingAdmin}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{isSavingAdmin ? 'Menyimpan...' : 'Tambah Admin'}</span>
                  </button>
                </div>

                {admins.length > 0 && (
                  <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                    {admins.map((adm) => (
                      <li
                        key={adm.uid}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-medium text-slate-800">{adm.email}</span>
                          <span className="ml-2 font-mono text-[11px] text-slate-400">
                            {adm.uid}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onRemoveAdmin(adm.uid)}
                          className="text-xs font-medium text-rose-600 hover:underline"
                        >
                          Cabut Akses
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Riwayat Asesmen Anda
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {cloudStatus.userName} ({cloudStatus.userEmail})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cloudStatus.userUid && (
              <button
                type="button"
                onClick={handleCopyUid}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copiedUid ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{copiedUid ? 'ID Akun Disalin' : 'Salin ID Akun'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSignOutCloud}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      )}

      {/* Loading State while Firestore initial snapshot resolves */}
      {cloudStatus.loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-slate-400" />
          <p className="mt-2.5 text-sm font-medium text-slate-700">
            Menyinkronkan data dari Database Cloud...
          </p>
        </div>
      )}

      {/* Google Drive Folder Backup & Export Card (Admin Only) */}
      {cloudStatus.isAdmin && (
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <FolderSync className="h-4 w-4 shrink-0 text-slate-800" />
              <h2 className="text-base font-semibold text-slate-900">
                Cadangan Folder Google Drive
              </h2>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span
                className={`text-xs font-semibold ${
                  driveStatus.connected ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {driveStatus.connected ? 'Terhubung ke Google Drive' : 'Opsional (Admin)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>
                Folder Tujuan:{' '}
                <strong className="font-medium text-slate-800">
                  {driveStatus.folderName || 'Folder Database DISC'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px] text-slate-500">
                ID: {DEFAULT_DRIVE_FOLDER_ID}
              </span>
              <span aria-hidden="true">·</span>
              <a
                href={DEFAULT_DRIVE_FOLDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:text-indigo-900 hover:underline"
              >
                <span>Buka Folder Drive</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {driveStatus.connected ? (
              <p className="text-xs text-slate-500">
                File cadangan:{' '}
                <span className="font-mono text-slate-700">{DRIVE_DB_FILENAME}</span>
                {driveStatus.lastSyncedAt && (
                  <>
                    {' '}
                    · Sinkronisasi terakhir:{' '}
                    <span className="font-mono tabular-nums text-slate-700">
                      {formatTimestamp(driveStatus.lastSyncedAt)}
                    </span>
                  </>
                )}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Hubungkan Google Drive untuk mencadangkan seluruh data gabungan dari cloud atau
                mengunggah file CSV langsung ke folder Google Drive Anda.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!driveStatus.connected ? (
              <GoogleSignInButton
                onClick={onConnectDrive}
                loading={driveStatus.isLoggingIn}
                label="Hubungkan Google Drive"
              />
            ) : (
              <>
                <button
                  type="button"
                  onClick={onReloadFromDrive}
                  disabled={driveStatus.isSyncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${driveStatus.isSyncing ? 'animate-spin' : ''}`}
                  />
                  <span>Muat dari Drive</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'syncDrive' })}
                  disabled={driveStatus.isSyncing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  <span>{driveStatus.isSyncing ? 'Menyinkronkan...' : 'Sinkronkan ke Drive'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: 'uploadCsvDrive' })}
                  disabled={driveStatus.isSyncing || records.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Simpan CSV ke Drive</span>
                </button>

                <button
                  type="button"
                  onClick={onDisconnectDrive}
                  disabled={driveStatus.isSyncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Administrator-Only: DISC Circumplex Team Distribution Map & Analytics */}
      {cloudStatus.isAdmin && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Dashboard Administrator · Reporting Sebaran DISC
              </p>
              <h2 className="mt-0.5 text-base font-bold text-slate-900">
                Peta Circumplex DISC &amp; Data Sebaran Peserta
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Sebaran posisi seluruh peserta pada 4 kuadran (D · i · S · C) dan 8 prioritas
                perilaku kerja. Arahkan kursor atau klik titik peserta untuk membuka Personal
                Report.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="font-mono text-lg font-bold tabular-nums text-slate-900">
                {teamCircumplex.total}{' '}
                <span className="text-xs font-normal text-slate-500">peserta terpetakan</span>
              </p>
              {teamCircumplex.dominantQuadrant && (
                <p className="text-[11px] font-semibold text-slate-600">
                  Kuadran Dominan:{' '}
                  <span className="font-mono font-bold text-slate-900">
                    {teamCircumplex.dominantQuadrant === 'I'
                      ? 'i · INFLUENCE'
                      : teamCircumplex.dominantQuadrant === 'D'
                      ? 'D · DOMINANCE'
                      : teamCircumplex.dominantQuadrant === 'S'
                      ? 'S · STEADINESS'
                      : 'C · CONSCIENTIOUSNESS'}
                  </span>
                </p>
              )}
            </div>
          </div>

          {teamCircumplex.total === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-600">
                Belum ada data peserta untuk dipetakan pada Peta Circumplex DISC.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Titik peserta dan data sebaran 4 kuadran akan otomatis tampil setelah ada hasil
                asesmen tersimpan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:items-start">
              {/* Left: Interactive Team Circumplex Wheel */}
              <div className="flex flex-col items-center lg:col-span-5">
                <DiscCircumplexChart
                  mode="team"
                  teamEntries={teamCircumplex.entries}
                  onSelectParticipant={onViewDetail}
                  sizeClassName="w-full max-w-[390px]"
                />
                <p className="mt-3 max-w-[360px] text-center text-[11px] leading-relaxed text-slate-500">
                  Setiap titik menampilkan{' '}
                  {teamCircumplex.total > 18 ? 'nomor urut' : 'inisial'} peserta berdasarkan
                  Profil Aktual / Mirror (G3). Klik titik pada roda untuk membuka Personal Report.
                </p>
              </div>

              {/* Right: Quadrant Distribution + 8-Priority Distribution + Balance Insight */}
              <div className="space-y-5 lg:col-span-7">
                {/* 4-Quadrant Distribution */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Data Sebaran 4 Kuadran (D · i · S · C)
                    </h3>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      Total {teamCircumplex.total} peserta
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-2.5">
                    {teamCircumplex.quadrantStats.map((q) => (
                      <div
                        key={q.quadrant}
                        className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="inline-block h-3 w-3 rounded-sm border border-slate-900/20 shrink-0"
                              style={{ backgroundColor: q.colorHex }}
                            />
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {q.label}
                            </span>
                            <span className="truncate text-xs text-slate-500">
                              · {q.indonesianLabel}
                            </span>
                          </div>
                          <span className="font-mono text-xs font-bold tabular-nums text-slate-900 shrink-0">
                            {q.count} peserta ({q.percent}%)
                          </span>
                        </div>

                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${q.percent}%`,
                              backgroundColor: q.colorHex,
                            }}
                          />
                        </div>

                        {q.participants.length > 0 ? (
                          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                            {q.participants.slice(0, 8).map((p, idx) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => onViewDetail(p.id)}
                                className="inline-flex items-center gap-1 text-left font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-indigo-700 hover:decoration-indigo-500"
                              >
                                <span>{p.name}</span>
                                <span className="font-mono text-[10px] text-slate-400">
                                  ({p.profileCode})
                                </span>
                                {idx < Math.min(q.participants.length, 8) - 1 && (
                                  <span className="text-slate-300">·</span>
                                )}
                              </button>
                            ))}
                            {q.participants.length > 8 && (
                              <span className="font-mono text-[10px] text-slate-400">
                                +{q.participants.length - 8} lainnya
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-[11px] italic text-slate-400">
                            Belum ada peserta di kuadran ini (Area Gap)
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 8-Priority Distribution Grid */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Data Sebaran 8 Prioritas Circumplex
                  </h3>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {teamCircumplex.priorityStats.map((item) => {
                      const hasCount = item.count > 0;
                      return (
                        <div
                          key={item.meta.key}
                          className={`rounded-lg border px-3 py-2.5 ${
                            hasCount
                              ? 'border-slate-300 bg-white'
                              : 'border-slate-100 bg-slate-50/60 opacity-70'
                          }`}
                        >
                          <p className="font-mono text-[10px] font-bold tracking-wide text-slate-900">
                            {item.meta.label}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {item.meta.indonesianLabel}
                          </p>
                          <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                            <span className="text-sm font-bold text-slate-900">{item.count}</span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {item.percent}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Team Balance & Gap Summary */}
                <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/50 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
                    Analisis Keseimbangan &amp; Area Gap Sebaran Tim
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {teamCircumplex.balanceSummary}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Aggregate Stats & Profile Distribution Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Summary Metrics Column */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white lg:col-span-5 divide-y divide-slate-100">
          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Total Peserta Tersimpan</p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-4xl font-bold tabular-nums text-slate-900">
                {aggregateStats.total}
              </span>
              <span className="text-sm text-slate-500">laporan asesmen</span>
            </div>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">Profil DISC Terbanyak</p>
            {aggregateStats.topProfile ? (
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span
                    className="font-mono text-2xl font-bold"
                    style={{
                      color: DIMENSION_META[DISC_PROFILES[aggregateStats.topProfile.code].primary]
                        .hex,
                    }}
                  >
                    {aggregateStats.topProfile.code}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {aggregateStats.topProfile.archetype}
                  </span>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {aggregateStats.topProfile.count} peserta
                </span>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-400">Belum ada data profil</p>
            )}
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-500">
              Rata-rata Skor CHANGE (M − L)
            </p>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {(['D', 'I', 'S', 'C'] as const).map((dim) => {
                const avg =
                  dim === 'D'
                    ? aggregateStats.avgD
                    : dim === 'I'
                    ? aggregateStats.avgI
                    : dim === 'S'
                    ? aggregateStats.avgS
                    : aggregateStats.avgC;
                return (
                  <div key={dim}>
                    <span
                      className="font-mono text-xs font-semibold"
                      style={{ color: DIMENSION_META[dim].hex }}
                    >
                      {dim}
                    </span>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                      {aggregateStats.total > 0
                        ? `${avg > 0 ? '+' : ''}${avg.toFixed(1)}`
                        : '—'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Distribution Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Distribusi Tipe Profil DISC
              </h2>
              <p className="text-xs text-slate-500">
                Frekuensi kemunculan tipe profil perilaku dari seluruh peserta yang tersimpan.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {aggregateStats.distribution.length} tipe unik
            </span>
          </div>

          {aggregateStats.distribution.length === 0 ? (
            <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-center">
              <Database className="h-7 w-7 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-600">
                Grafik distribusi akan muncul saat data tersedia
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={aggregateStats.distribution}
                  margin={{ top: 10, right: 12, left: -18, bottom: 2 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="code"
                    tick={{ fill: '#334155', fontSize: 12, fontWeight: 600, fontFamily: 'IBM Plex Mono' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload as (typeof aggregateStats.distribution)[number];
                      const share = Math.round((item.count / aggregateStats.total) * 100);
                      return (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 shadow-md">
                          <p className="text-xs font-semibold text-slate-900">
                            Profil {item.code} · {item.archetype}
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-900">
                            {item.count} peserta ({share}%)
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={44}>
                    {aggregateStats.distribution.map((entry) => (
                      <Cell key={entry.code} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Table Section */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Table Filter & Bulk Action Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, jabatan, atau profesi cocok..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:w-52">
              <label htmlFor="profile-filter" className="sr-only">
                Filter Tipe Profil DISC
              </label>
              <select
                id="profile-filter"
                value={profileFilter}
                onChange={(e) => setProfileFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition-colors focus:border-slate-900 focus:outline-none"
              >
                <option value="ALL">Semua Tipe Profil ({records.length})</option>
                {ALL_PROFILE_CODES.map((code) => {
                  const count = records.filter((r) => r.profileType === code).length;
                  return (
                    <option key={code} value={code}>
                      Profil {code} — {DISC_PROFILES[code].archetype} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {records.length > 0 && (
              <button
                type="button"
                onClick={() => setShowConclusions((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <span>
                  {showConclusions ? 'Ringkas Tabel' : 'Tampilkan Kesimpulan Baca'}
                </span>
              </button>
            )}
            {activeSelectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'bulk', ids: activeSelectedIds })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Terpilih ({activeSelectedIds.length})</span>
              </button>
            )}
            <span className="font-mono text-xs tabular-nums text-slate-500">
              Menampilkan {filteredRecords.length} dari {records.length}
            </span>
          </div>
        </div>

        {/* Table Content / Empty States */}
        {records.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Database className="mx-auto h-9 w-9 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Database Laporan Masih Kosong
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Belum ada hasil asesmen yang tersimpan. Mulai asesmen baru atau muat data contoh
              untuk melihat simulasi analitik.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartNewAssessment}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Mulai Asesmen Baru
              </button>
              <button
                type="button"
                onClick={onLoadSampleData}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Muat Data Contoh
              </button>
            </div>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-800">
              Tidak ada laporan yang cocok dengan pencarian atau filter Anda.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setProfileFilter('ALL');
              }}
              className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Pencarian &amp; Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="w-11 py-3 pl-5 pr-2">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Pilih semua baris yang ditampilkan"
                      className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                  </th>
                  <th className="w-12 py-3 px-2">No</th>
                  <th className="py-3 px-3">Tanggal / Waktu</th>
                  <th className="py-3 px-3">Nama Peserta</th>
                  <th className="py-3 px-3">Jabatan / Divisi</th>
                  <th className="py-3 px-3">Skor CHANGE (M−L)</th>
                  <th className="py-3 px-3">Tipe Profil (G3)</th>
                  <th className="py-3 px-3">Rekomendasi Profesi &amp; Level</th>
                  <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((rec, index) => {
                  const isSelected = selectedIds.has(rec.id);
                  const insight = DISC_PROFILES[rec.profileType];
                  const peopleOrientation = evaluatePeopleOrientation(rec);
                  const behavioralIndicators = evaluateBehavioralIndicators(rec);
                  const threeGraphConclusion = evaluateThreeGraphConclusion(rec);
                  const entrepreneur = evaluateEntrepreneurPotential(rec);
                  const primaryHex = DIMENSION_META[insight.primary].hex;
                  const topProfessions = insight.suitableProfessions.slice(0, 3).join(', ');
                  const levelRange = insight.recommendedJobLevels.map((l) => l.level).join(' · ');

                  return (
                    <Fragment key={rec.id}>
                      <tr
                        className={`transition-colors ${
                          isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3.5 pl-5 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(rec.id)}
                            aria-label={`Pilih laporan ${rec.participantName}`}
                            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          />
                        </td>
                        <td className="py-3.5 px-2 font-mono text-xs tabular-nums text-slate-500">
                          {index + 1}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <p className="font-mono text-xs font-medium tabular-nums text-slate-800">
                            {formatIndonesianDate(rec.assessmentDate)}
                          </p>
                          <p className="font-mono text-[11px] tabular-nums text-slate-400">
                            {formatTimestamp(rec.timestamp)}
                          </p>
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => onViewDetail(rec.id)}
                            className="text-left font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                          >
                            {rec.participantName}
                          </button>
                          <p className="font-mono text-[11px] text-slate-400">
                            {rec.id}
                            {rec.gender ? ` · ${rec.gender}` : ''}
                          </p>
                        </td>
                        <td className="max-w-[180px] truncate py-3.5 px-3 text-slate-600">
                          {rec.roleDepartment || '—'}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                            <span className="font-semibold text-rose-700">
                              D:{formatSignedNumber(rec.changeScores.D)}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-amber-700">
                              I:{formatSignedNumber(rec.changeScores.I)}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-emerald-700">
                              S:{formatSignedNumber(rec.changeScores.S)}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-indigo-700">
                              C:{formatSignedNumber(rec.changeScores.C)}
                            </span>
                          </div>
                          {rec.testFormat === 'MMI_FORM_A' && (
                            <p className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-400">
                              M:{rec.mostScores.D}/{rec.mostScores.I}/{rec.mostScores.S}/
                              {rec.mostScores.C} · L:{rec.leastScores.D}/{rec.leastScores.I}/
                              {rec.leastScores.S}/{rec.leastScores.C}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-baseline gap-2">
                            <span
                              className="font-mono text-sm font-bold"
                              style={{ color: primaryHex }}
                            >
                              {rec.profileType}
                            </span>
                            <span className="text-xs font-medium text-slate-700">
                              {insight.classicalPattern}
                            </span>
                          </div>
                          {rec.testFormat === 'MMI_FORM_A' ? (
                            <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                              Mask:{rec.publicProfileType} · Core:{rec.coreProfileType} ·{' '}
                              {behavioralIndicators.socialEnergy} · {behavioralIndicators.roleScope}
                            </p>
                          ) : (
                            <p className="mt-0.5 font-mono text-[10px] font-medium text-amber-700">
                              Format Lama · {behavioralIndicators.socialEnergy} ·{' '}
                              {behavioralIndicators.roleScope}
                            </p>
                          )}
                        </td>
                        <td className="max-w-[240px] py-3.5 px-3">
                          <p
                            className="truncate text-xs font-medium text-slate-800"
                            title={
                              entrepreneur.hasPotential
                                ? `${insight.suitableProfessions.join(', ')}, Entrepreneur / Business Owner`
                                : insight.suitableProfessions.join(', ')
                            }
                          >
                            {topProfessions}
                          </p>
                          <p
                            className="mt-0.5 truncate text-[11px] text-slate-500"
                            title={levelRange}
                          >
                            {levelRange}
                          </p>
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetail(rec.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Lihat Detail</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction({
                                  type: 'single',
                                  id: rec.id,
                                  name: rec.participantName,
                                })
                              }
                              title={`Hapus data ${rec.participantName}`}
                              aria-label={`Hapus data ${rec.participantName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {showConclusions && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={9} className="border-b border-slate-200 px-5 pb-4 pt-2.5">
                            <div className="rounded-lg border border-slate-200/90 bg-white p-3.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                                  Kesimpulan Hasil Baca · {rec.participantName}
                                </span>
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] text-slate-600">
                                  <span className="font-semibold text-slate-900">
                                    {behavioralIndicators.socialEnergy} (In:{behavioralIndicators.introvertPercent}% / Ex:{behavioralIndicators.extrovertPercent}%)
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span className="font-semibold text-emerald-700">
                                    {behavioralIndicators.roleScope} (Sp:{behavioralIndicators.spesialisPercent}% / Gn:{behavioralIndicators.generalisPercent}%)
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span>
                                    People {peopleOrientation.peoplePercent}% / Tugas{' '}
                                    {peopleOrientation.taskPercent}%
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span className="font-sans font-medium text-slate-700">
                                    {threeGraphConclusion.alignmentLabel}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-2.5 grid grid-cols-1 gap-3 lg:grid-cols-3">
                                <div className="rounded-md border border-emerald-200/70 bg-emerald-50/40 px-3 py-2">
                                  <p className="text-[11px] font-bold text-emerald-800">
                                    1. Mask ({threeGraphConclusion.mask.profileCode} ·{' '}
                                    {threeGraphConclusion.mask.classicalPattern})
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                                    {threeGraphConclusion.mask.takeawayText}
                                  </p>
                                </div>
                                <div className="rounded-md border border-rose-200/70 bg-rose-50/40 px-3 py-2">
                                  <p className="text-[11px] font-bold text-rose-800">
                                    2. Core ({threeGraphConclusion.core.profileCode} ·{' '}
                                    {threeGraphConclusion.core.classicalPattern})
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                                    {threeGraphConclusion.core.takeawayText}
                                  </p>
                                </div>
                                <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2">
                                  <p className="text-[11px] font-bold text-slate-900">
                                    3. Mirror ({threeGraphConclusion.mirror.profileCode} ·{' '}
                                    {threeGraphConclusion.mirror.classicalPattern})
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                                    {threeGraphConclusion.mirror.takeawayText}
                                  </p>
                                </div>
                              </div>

                              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                                <strong className="text-slate-800">Sintesis:</strong>{' '}
                                {threeGraphConclusion.synthesisSummary}
                              </p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Optional Google Apps Script Webhook Integration Panel (Admin Only) */}
      {cloudStatus.isAdmin && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link2 className="h-4 w-4 text-slate-700" />
                <h2 className="text-base font-semibold text-slate-900">
                  Integrasi Google Sheets (Webhook Google Apps Script · Opsional)
                </h2>
                <span className="text-xs font-medium text-indigo-700">· Khusus Admin</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Tempel URL Web App Google Apps Script Anda agar setiap hasil asesmen baru otomatis
                terkirim ke spreadsheet secara real-time selain tersimpan permanen di browser ini.
              </p>
            </div>

            <span
              className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                webhookUrl ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {webhookUrl ? 'Webhook aktif tersimpan' : 'Belum dikonfigurasi'}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveWebhook}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Simpan URL
              </button>
              <button
                type="button"
                onClick={handleTestWebhook}
                disabled={isTestingWebhook}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isTestingWebhook ? 'Menguji...' : 'Tes Koneksi'}</span>
              </button>
              {webhookUrl && (
                <button
                  type="button"
                  onClick={handleClearWebhook}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 whitespace-nowrap shrink-0"
                >
                  Putuskan
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowScriptCode((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
            >
              <Code2 className="h-4 w-4" />
              <span>
                {showScriptCode
                  ? 'Sembunyikan Kode Google Apps Script'
                  : 'Lihat Kode Google Apps Script Siap Pakai'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copiedScript ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-500" />
              )}
              <span>{copiedScript ? 'Kode Disalin' : 'Salin Kode Apps Script'}</span>
            </button>
          </div>

          {showScriptCode && (
            <pre className="mt-3 max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              <code>{GOOGLE_APPS_SCRIPT_CODE}</code>
            </pre>
          )}
        </div>
      )}

      {/* Confirmation Dialog for Single Delete, Bulk Delete, Reset All, and Google Drive Writes */}
      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmDialogConfig.title}
        message={confirmDialogConfig.message}
        confirmLabel={confirmDialogConfig.confirmLabel}
        variant={confirmDialogConfig.variant}
        onConfirm={handleConfirmProceed}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
