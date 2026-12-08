import {
  AlertTriangle,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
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
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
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
import { FIREBASE_PROJECT_ID } from '../firebase';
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
  onUpdateRoleDepartment: (recordId: string, roleDepartment: string) => Promise<boolean>;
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

type AdminToolSection = 'admins' | 'drive' | 'sheets';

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
  onUpdateRoleDepartment,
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
  const [showDistributionChart, setShowDistributionChart] = useState(false);

  // Admin-only collapsible settings drawer (Cloud/Admins, Drive, Sheets Webhook)
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [activeToolSection, setActiveToolSection] = useState<AdminToolSection>('drive');

  // Admin-only inline role editing state
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [editingRoleValue, setEditingRoleValue] = useState('');
  const [isSavingRoleId, setIsSavingRoleId] = useState<string | null>(null);

  // Admin access management local form state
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
        ...(entrepreneur.hasPotential
          ? ['Entrepreneur / Business Owner', 'enterpreneur', 'wirausaha']
          : []),
      ]
        .join(' ')
        .toLowerCase();
      const jobTitleText = effectiveJobLevels
        .map((t) => `${t.level} ${t.titles.join(' ')}`)
        .join(' ')
        .toLowerCase();
      const peopleText =
        `${peopleProfile.headline} ${peopleProfile.teamRole} ${peopleProfile.leadershipStyle} ${behavioralIndicators.socialEnergy} ${behavioralIndicators.roleScope}`.toLowerCase();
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
      onNotify(
        'info',
        'Belum ada data untuk diekspor',
        'Tambahkan minimal satu asesmen peserta terlebih dahulu.'
      );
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
      onNotify(
        'info',
        'Webhook dinonaktifkan',
        'Data asesmen tetap tersimpan permanen di database cloud.'
      );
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
      onNotify(
        'error',
        'URL Webhook masih kosong',
        'Tempel URL Web App Google Apps Script terlebih dahulu.'
      );
      return;
    }
    setIsTestingWebhook(true);
    const result = await testWebhookConnection(targetUrl);
    setIsTestingWebhook(false);
    onNotify(
      result.ok ? 'success' : 'error',
      result.ok ? 'Uji Koneksi Terkirim' : 'Uji Koneksi Gagal',
      result.message
    );
  };

  const handleCopyScript = async () => {
    if (!cloudStatus.isAdmin) return;
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      onNotify(
        'success',
        'Kode Apps Script disalin',
        'Tempelkan pada menu Ekstensi → Apps Script di Google Sheets Anda.'
      );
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
        message: `Apakah Anda yakin ingin menghapus data peserta ${confirmAction.name}? Data yang dihapus tidak dapat dipulihkan.${driveSuffix}`,
        confirmLabel: 'Ya, Hapus Data',
        variant: 'danger',
      };
    }
    if (confirmAction.type === 'bulk') {
      return {
        title: `Hapus ${confirmAction.ids.length} Laporan Terpilih`,
        message: `Apakah Anda yakin ingin menghapus secara permanen ${confirmAction.ids.length} laporan peserta yang dipilih?${driveSuffix}`,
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
        message: `Unggah file rekap CSV MMI Form A (${records.length} peserta) langsung ke folder Google Drive "${
          driveStatus.folderName || DEFAULT_DRIVE_FOLDER_ID
        }"?`,
        confirmLabel: 'Unggah CSV ke Drive',
        variant: 'neutral',
      };
    }
    return {
      title: 'Reset Seluruh Database Laporan',
      message: `Tindakan ini akan menghapus seluruh data asesmen peserta yang tersimpan permanen.${driveSuffix} Disarankan untuk mengekspor CSV terlebih dahulu.`,
      confirmLabel: 'Reset Semua Data',
      variant: 'danger',
    };
  }, [confirmAction, driveStatus.connected, driveStatus.folderName, records.length]);

  const handleCopyUid = async () => {
    if (!cloudStatus.userUid) return;
    try {
      await navigator.clipboard.writeText(cloudStatus.userUid);
      setCopiedUid(true);
      onNotify(
        'success',
        'ID Akun disalin',
        'Berikan ID ini ke Admin agar akun Anda mendapat akses penuh.'
      );
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      onNotify('error', 'Gagal menyalin ID Akun');
    }
  };

  const handleAddAdminSubmit = async () => {
    if (!newAdminUid.trim() || !newAdminEmail.trim()) {
      onNotify(
        'error',
        'Lengkapi UID dan Email',
        'Masukkan UID akun dan email pengguna yang ingin diberi akses Admin.'
      );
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

  // Unauthenticated gate
  if (!cloudStatus.signedIn) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Rekap &amp; Database Laporan
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Database Cloud Terpusat (Real-Time Lintas Perangkat)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
          <div className="mx-auto max-w-xl text-center">
            <Database className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Masuk dengan Google untuk Sinkronisasi Data
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Seluruh hasil pengisian dari berbagai perangkat otomatis tersimpan di Database Cloud
              Terpusat. Masuk dengan akun Google Anda untuk memuat data real-time.
            </p>

            <div className="mt-6 flex justify-center">
              <GoogleSignInButton
                onClick={onSignInCloud}
                loading={cloudStatus.isLoggingIn}
                label="Masuk dengan Google"
              />
            </div>

            {cloudStatus.unauthorizedDomain && (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/80 p-5 text-left">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs font-semibold text-amber-950">
                      Domain{' '}
                      <code className="font-mono">{cloudStatus.unauthorizedDomain}</code> belum
                      terdaftar di Authorized Domains Firebase Authentication.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!cloudStatus.unauthorizedDomain) return;
                          try {
                            await navigator.clipboard.writeText(cloudStatus.unauthorizedDomain);
                            setCopiedDomain(true);
                            onNotify('success', 'Domain disalin');
                            setTimeout(() => setCopiedDomain(false), 2000);
                          } catch {
                            onNotify('error', 'Gagal menyalin domain');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                      >
                        {copiedDomain ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-amber-700" />
                        )}
                        <span>{copiedDomain ? 'Tersalin' : 'Salin Domain'}</span>
                      </button>
                      <a
                        href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950"
                      >
                        <span>Buka Pengaturan Firebase</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 print:space-y-3.5">
      {/* Print-Only Header */}
      <div className="hidden print:flex items-baseline justify-between border-b border-slate-300 pb-2">
        <div>
          <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
            DISC Behavioral Assessment &amp; Analytics Dashboard
          </p>
          <h2 className="text-base font-bold text-slate-900">
            {cloudStatus.isAdmin
              ? 'Rekap & Sebaran Laporan Peserta DISC'
              : 'Riwayat Laporan Asesmen DISC'}
          </h2>
        </div>
        <p className="font-mono text-[10.5px] font-semibold text-slate-700">
          Total {filteredRecords.length} Peserta · {formatIndonesianDate(new Date().toISOString().slice(0, 10))}
        </p>
      </div>

      {/* 1. CLEAN HEADER & COMPACT ACTION BAR */}
      {cloudStatus.isAdmin ? (
        <div className="no-print space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Rekap &amp; Database Laporan
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                <span className="font-semibold text-emerald-700">Cloud Real-Time · Mode Admin</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <span>{cloudStatus.userEmail}</span>
                {driveStatus.connected && (
                  <>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                    <span className="text-indigo-700">Drive Terhubung</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {cloudStatus.unsyncedLocalCount > 0 && (
                <button
                  type="button"
                  onClick={onMigrateLocalToCloud}
                  disabled={cloudStatus.isMigratingLocal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  <span>
                    {cloudStatus.isMigratingLocal
                      ? 'Mengunggah...'
                      : `Unggah ${cloudStatus.unsyncedLocalCount} Data Lokal`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={records.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Ekspor CSV</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                disabled={records.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSettingsDrawer((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  showSettingsDrawer
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Integrasi &amp; Admin</span>
                {showSettingsDrawer ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onSignOutCloud}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 whitespace-nowrap shrink-0"
                title="Keluar akun"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {/* Collapsible Admin Utility Drawer (Drive, Sheets Webhook, Admin Access, Reset) */}
          {showSettingsDrawer && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      { id: 'drive', label: 'Google Drive', icon: FolderSync },
                      { id: 'sheets', label: 'Google Sheets', icon: Link2 },
                      { id: 'admins', label: `Kelola Admin (${admins.length + 1})`, icon: ShieldCheck },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveToolSection(id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        activeToolSection === id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {records.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'resetAll' })}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Semua Data</span>
                  </button>
                )}
              </div>

              <div className="p-5">
                {activeToolSection === 'drive' && (
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1 text-xs text-slate-500">
                      <p className="text-sm font-semibold text-slate-900">
                        Cadangan Folder Google Drive
                      </p>
                      <p>
                        Folder:{' '}
                        <strong className="text-slate-800">
                          {driveStatus.folderName || 'Folder Database DISC'}
                        </strong>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <a
                          href={DEFAULT_DRIVE_FOLDER_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline"
                        >
                          <span>Buka Folder</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        {driveStatus.lastSyncedAt && (
                          <>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="font-mono tabular-nums">
                              Sinkron {formatTimestamp(driveStatus.lastSyncedAt)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${driveStatus.isSyncing ? 'animate-spin' : ''}`}
                            />
                            <span>Muat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'syncDrive' })}
                            disabled={driveStatus.isSyncing}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            <CloudUpload className="h-3.5 w-3.5" />
                            <span>{driveStatus.isSyncing ? 'Menyinkronkan...' : 'Sinkronkan'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'uploadCsvDrive' })}
                            disabled={driveStatus.isSyncing || records.length === 0}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                            <span>Simpan CSV</span>
                          </button>
                          <button
                            type="button"
                            onClick={onDisconnectDrive}
                            disabled={driveStatus.isSyncing}
                            className="text-xs font-medium text-slate-500 hover:text-rose-600 hover:underline px-2"
                          >
                            Putuskan
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {activeToolSection === 'sheets' && (
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        Webhook Google Sheets (Google Apps Script)
                      </p>
                      <span
                        className={`text-xs font-medium ${
                          webhookUrl ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {webhookUrl ? 'Aktif tersimpan' : 'Belum dikonfigurasi'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 lg:flex-row">
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleSaveWebhook}
                          className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Simpan URL
                        </button>
                        <button
                          type="button"
                          onClick={handleTestWebhook}
                          disabled={isTestingWebhook}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{isTestingWebhook ? 'Menguji...' : 'Tes'}</span>
                        </button>
                        {webhookUrl && (
                          <button
                            type="button"
                            onClick={handleClearWebhook}
                            className="text-xs font-medium text-slate-500 hover:text-rose-600 hover:underline px-1.5"
                          >
                            Putuskan
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowScriptCode((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        <span>
                          {showScriptCode ? 'Sembunyikan Kode Apps Script' : 'Lihat Kode Apps Script'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyScript}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        {copiedScript ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedScript ? 'Kode Disalin' : 'Salin Kode'}</span>
                      </button>
                    </div>

                    {showScriptCode && (
                      <pre className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                        <code>{GOOGLE_APPS_SCRIPT_CODE}</code>
                      </pre>
                    )}
                  </div>
                )}

                {activeToolSection === 'admins' && (
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Tambah Admin Dashboard
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Minta rekan klik &ldquo;Salin ID Akun&rdquo; lalu tambahkan UID dan email
                        Google mereka di bawah ini.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="Tempel ID Akun (UID)"
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                      <input
                        type="email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Email Google rekan"
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddAdminSubmit()}
                        disabled={isSavingAdmin}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>{isSavingAdmin ? 'Menyimpan...' : 'Tambah'}</span>
                      </button>
                    </div>

                    {admins.length > 0 && (
                      <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                        {admins.map((adm) => (
                          <li
                            key={adm.uid}
                            className="flex items-center justify-between gap-3 py-2 text-xs"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-medium text-slate-800">{adm.email}</span>
                              <span className="ml-2 font-mono text-[11px] text-slate-400">
                                {adm.uid}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onRemoveAdmin(adm.uid)}
                              className="text-xs font-medium text-rose-600 hover:underline shrink-0"
                            >
                              Cabut
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Riwayat Asesmen Anda
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {cloudStatus.userName} ({cloudStatus.userEmail})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {records.length > 0 && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak PDF</span>
              </button>
            )}
            {cloudStatus.userUid && (
              <button
                type="button"
                onClick={handleCopyUid}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copiedUid ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{copiedUid ? 'ID Disalin' : 'Salin ID Akun'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSignOutCloud}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-rose-600 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}

      {/* Loading Indicator */}
      {cloudStatus.loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <RefreshCw className="mx-auto h-5 w-5 animate-spin text-slate-400" />
          <p className="mt-2 text-xs font-medium text-slate-600">
            Menyinkronkan data dari Database Cloud...
          </p>
        </div>
      )}

      {/* 2. RINGKASAN EKSEKUTIF & PETA SEBARAN DISC (HALAMAN 1) */}
      <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
        {/* Compact 4-KPI Strip */}
        <div className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-y-0 print:grid-cols-4 print:divide-x print:divide-y-0">
          <div className="px-5 py-4 print:px-3.5 print:py-2.5">
            <p className="text-xs text-slate-500 print:text-[10px]">Total Peserta</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 print:mt-0.5 print:text-lg">
              {aggregateStats.total}
            </p>
          </div>

          <div className="px-5 py-4 print:px-3.5 print:py-2.5">
            <p className="text-xs text-slate-500 print:text-[10px]">Profil Terbanyak</p>
            {aggregateStats.topProfile ? (
              <div className="mt-1 flex items-baseline gap-2 print:mt-0.5">
                <span
                  className="font-mono text-2xl font-bold leading-none print:text-lg"
                  style={{
                    color: DIMENSION_META[DISC_PROFILES[aggregateStats.topProfile.code].primary]
                      .hex,
                  }}
                >
                  {aggregateStats.topProfile.code}
                </span>
                <span className="truncate text-xs font-medium text-slate-600 print:text-[10px]">
                  {aggregateStats.topProfile.count} org
                </span>
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-400">—</p>
            )}
          </div>

          <div className="px-5 py-4 print:px-3.5 print:py-2.5">
            <p className="text-xs text-slate-500 print:text-[10px]">Rata-rata CHANGE</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-xs tabular-nums print:mt-1 print:gap-x-1.5 print:text-[10px]">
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
                  <span key={dim}>
                    <strong style={{ color: DIMENSION_META[dim].hex }}>{dim}</strong>{' '}
                    <span className="text-slate-800">
                      {aggregateStats.total > 0 ? `${avg > 0 ? '+' : ''}${avg.toFixed(1)}` : '—'}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="px-5 py-4 print:px-3.5 print:py-2.5">
            <p className="text-xs text-slate-500 print:text-[10px]">
              {cloudStatus.isAdmin ? 'Kuadran Dominan' : 'Variasi Profil'}
            </p>
            {cloudStatus.isAdmin && teamCircumplex.dominantQuadrant ? (
              <p className="mt-1 font-mono text-lg font-bold text-slate-900 print:mt-0.5 print:text-sm">
                {teamCircumplex.dominantQuadrant === 'I'
                  ? 'i · Influence'
                  : teamCircumplex.dominantQuadrant === 'D'
                  ? 'D · Dominance'
                  : teamCircumplex.dominantQuadrant === 'S'
                  ? 'S · Steadiness'
                  : 'C · Conscientious'}
              </p>
            ) : (
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 print:mt-0.5 print:text-lg">
                {aggregateStats.distribution.length}
                <span className="ml-1 font-sans text-xs font-normal text-slate-500">tipe</span>
              </p>
            )}
          </div>
        </div>

        {/* Admin-Only: Circumplex Distribution Map & 4-Quadrant / 8-Priority Breakdown */}
        {cloudStatus.isAdmin && teamCircumplex.total > 0 && (
          <div className="border-t border-slate-100">
            <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:items-center print:grid-cols-12 print:items-center print:gap-5 print:p-4">
              <div className="flex flex-col items-center lg:col-span-5 print:col-span-5">
                <DiscCircumplexChart
                  mode="team"
                  teamEntries={teamCircumplex.entries}
                  onSelectParticipant={onViewDetail}
                  sizeClassName="w-full max-w-[320px] print:max-w-[235px]"
                />
                <p className="no-print mt-2.5 text-center text-[11px] text-slate-500">
                  Klik titik peserta pada roda untuk membuka Laporan Personal.
                </p>
              </div>

              <div className="space-y-5 lg:col-span-7 print:col-span-7 print:space-y-3">
                {/* 4-Quadrant Hairline Progress List */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 print:text-[10px]">
                    Sebaran 4 Kuadran DISC ({teamCircumplex.total} peserta)
                  </p>
                  <div className="mt-2.5 divide-y divide-slate-100 print:mt-1.5">
                    {teamCircumplex.quadrantStats.map((q) => (
                      <div key={q.quadrant} className="py-2.5 first:pt-0 last:pb-0 print:py-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs print:text-[10px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-xs shrink-0 print:h-2 print:w-2"
                              style={{ backgroundColor: q.colorHex }}
                            />
                            <span className="font-mono font-bold text-slate-900">{q.label}</span>
                            <span className="truncate text-slate-500">· {q.indonesianLabel}</span>
                          </div>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                            {q.count} ({q.percent}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1 print:h-1">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${q.percent}%`, backgroundColor: q.colorHex }}
                          />
                        </div>
                        {q.participants.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 print:mt-1 print:text-[9.5px]">
                            {q.participants.slice(0, 6).map((p, idx) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => onViewDetail(p.id)}
                                className="hover:text-indigo-700 hover:underline"
                              >
                                {p.name}{' '}
                                <span className="font-mono text-[10px] text-slate-400 print:text-[9px]">
                                  ({p.profileCode})
                                </span>
                                {idx < Math.min(q.participants.length, 6) - 1 ? ',' : ''}
                              </button>
                            ))}
                            {q.participants.length > 6 && (
                              <span className="font-mono text-[10px] text-slate-400">
                                +{q.participants.length - 6} lainnya
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-400 print:text-[9.5px]">
                            Area kosong (0 peserta)
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Compact 8-Priority Tabular Grid */}
                <div className="border-t border-slate-100 pt-4 print:pt-2.5">
                  <p className="text-xs font-semibold text-slate-500 print:text-[10px]">
                    Sebaran 8 Prioritas Kerja
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4 print:mt-1.5 print:grid-cols-4 print:gap-x-3 print:gap-y-1">
                    {teamCircumplex.priorityStats.map((item) => (
                      <div
                        key={item.meta.key}
                        className={`flex items-baseline justify-between border-b border-slate-100 pb-1 text-xs print:text-[9.5px] ${
                          item.count > 0 ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        <span className="truncate font-mono text-[11px] font-semibold print:text-[9px]">
                          {item.meta.label}
                        </span>
                        <span className="ml-2 font-mono text-[11px] font-bold tabular-nums shrink-0 print:ml-1 print:text-[9px]">
                          {item.count} ({item.percent}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Concise Balance Summary */}
                <p className="border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600 print:pt-2 print:text-[10px] print:leading-snug">
                  <strong className="font-semibold text-slate-900">Ringkasan Sebaran: </strong>
                  {teamCircumplex.balanceSummary}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Optional Toggle for 16-Profile Frequency Bar Chart */}
        {aggregateStats.distribution.length > 0 && (
          <div className={`border-t border-slate-100 ${showDistributionChart ? '' : 'print:hidden'}`}>
            <button
              type="button"
              onClick={() => setShowDistributionChart((v) => !v)}
              className="no-print flex w-full items-center justify-between px-6 py-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50/70 hover:text-slate-900"
            >
              <span className="inline-flex items-center gap-2">
                <BarChart3 className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  Grafik Distribusi Tipe Profil DISC ({aggregateStats.distribution.length} tipe unik)
                </span>
              </span>
              {showDistributionChart ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {showDistributionChart && (
              <div className="border-t border-slate-100 px-6 py-5 print:border-t-0 print:px-4 print:py-3">
                <p className="hidden print:block mb-2 text-[10px] font-semibold text-slate-500">
                  Distribusi Tipe Profil DISC ({aggregateStats.distribution.length} tipe unik)
                </p>
                <div className="h-52 w-full print:h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={aggregateStats.distribution}
                      margin={{ top: 8, right: 12, left: -18, bottom: 2 }}
                      barCategoryGap="26%"
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis
                        dataKey="code"
                        tick={{
                          fill: '#334155',
                          fontSize: 12,
                          fontWeight: 600,
                          fontFamily: 'IBM Plex Mono',
                        }}
                        axisLine={{ stroke: '#E2E8F0' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#F8FAFC' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const item = payload[0]
                            .payload as (typeof aggregateStats.distribution)[number];
                          const share = Math.round((item.count / aggregateStats.total) * 100);
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
                              <p className="text-xs font-semibold text-slate-900">
                                Profil {item.code} · {item.archetype}
                              </p>
                              <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-900">
                                {item.count} peserta ({share}%)
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="count"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={42}
                        isAnimationActive={false}
                      >
                        {aggregateStats.distribution.map((entry) => (
                          <Cell key={entry.code} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. DAFTAR LAPORAN PESERTA (HALAMAN 2+) */}
      <section
        className={`print-overflow-visible overflow-hidden rounded-xl border border-slate-200 bg-white ${
          cloudStatus.isAdmin && teamCircumplex.total > 0 ? 'print-page-break-before' : ''
        }`}
      >
        <div className="hidden print:flex items-baseline justify-between border-b border-slate-200 px-3 py-2">
          <h3 className="text-xs font-bold text-slate-900">
            Daftar Laporan Peserta ({filteredRecords.length} dari {records.length})
          </h3>
          {profileFilter !== 'ALL' && (
            <span className="font-mono text-[10px] text-slate-500">
              Filter Profil: {profileFilter}
            </span>
          )}
        </div>

        <div className="no-print flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, jabatan, atau profesi..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:w-48">
              <label htmlFor="profile-filter" className="sr-only">
                Filter Tipe Profil DISC
              </label>
              <select
                id="profile-filter"
                value={profileFilter}
                onChange={(e) => setProfileFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                <option value="ALL">Semua Profil ({records.length})</option>
                {ALL_PROFILE_CODES.map((code) => {
                  const count = records.filter((r) => r.profileType === code).length;
                  return (
                    <option key={code} value={code}>
                      {code} — {DISC_PROFILES[code].archetype} ({count})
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
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {showConclusions ? 'Ringkas Tabel' : 'Tampilkan Kesimpulan'}
              </button>
            )}
            {activeSelectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'bulk', ids: activeSelectedIds })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus ({activeSelectedIds.length})</span>
              </button>
            )}
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {filteredRecords.length}/{records.length}
            </span>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Database className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              Database Laporan Masih Kosong
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
              Belum ada hasil asesmen yang tersimpan. Mulai asesmen baru atau muat data contoh.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onStartNewAssessment}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Mulai Asesmen Baru
              </button>
              <button
                type="button"
                onClick={onLoadSampleData}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Muat Data Contoh
              </button>
            </div>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-xs font-medium text-slate-700">
              Tidak ada laporan yang cocok dengan pencarian atau filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setProfileFilter('ALL');
              }}
              className="mt-3 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="print-overflow-visible overflow-x-auto">
            <table className="print-table-fit w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 print:text-[9px]">
                  <th className="no-print w-10 py-2.5 pl-5 pr-2">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Pilih semua baris"
                      className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                  </th>
                  <th className="w-10 py-2.5 px-2 print:w-7 print:px-2 print:py-1.5">No</th>
                  <th className="py-2.5 px-3 print:px-2 print:py-1.5">Peserta &amp; Tanggal</th>
                  <th className="py-2.5 px-3 print:px-2 print:py-1.5">Jabatan / Divisi</th>
                  <th className="py-2.5 px-3 print:px-2 print:py-1.5">Skor CHANGE</th>
                  <th className="py-2.5 px-3 print:px-2 print:py-1.5">Profil (G3) &amp; Indikator</th>
                  <th className="py-2.5 px-3 print:px-2 print:py-1.5">Profesi Relevan</th>
                  <th className="no-print py-2.5 pl-3 pr-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs print:text-[10px]">
                {filteredRecords.map((rec, index) => {
                  const isSelected = selectedIds.has(rec.id);
                  const insight = DISC_PROFILES[rec.profileType];
                  const peopleOrientation = evaluatePeopleOrientation(rec);
                  const behavioralIndicators = evaluateBehavioralIndicators(rec);
                  const threeGraphConclusion = evaluateThreeGraphConclusion(rec);
                  const entrepreneur = evaluateEntrepreneurPotential(rec);
                  const primaryHex = DIMENSION_META[insight.primary].hex;
                  const topProfessions = insight.suitableProfessions.slice(0, 2).join(', ');

                  return (
                    <Fragment key={rec.id}>
                      <tr
                        className={`transition-colors ${
                          isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <td className="no-print py-3 pl-5 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(rec.id)}
                            aria-label={`Pilih ${rec.participantName}`}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                          />
                        </td>
                        <td className="py-3 px-2 font-mono text-xs tabular-nums text-slate-400 print:px-2 print:py-1.5 print:text-[10px]">
                          {index + 1}
                        </td>
                        <td className="py-3 px-3 print:px-2 print:py-1.5">
                          <button
                            type="button"
                            onClick={() => onViewDetail(rec.id)}
                            className="text-left text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline print:text-[10.5px]"
                          >
                            {rec.participantName}
                          </button>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400 print:text-[9px]">
                            {formatIndonesianDate(rec.assessmentDate)}
                            {rec.gender ? ` · ${rec.gender}` : ''}
                          </p>
                        </td>
                        <td className="max-w-[220px] py-3 px-3 text-slate-600 print:max-w-none print:px-2 print:py-1.5">
                          {cloudStatus.isAdmin && editingRoleId === rec.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingRoleValue}
                                onChange={(e) => setEditingRoleValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    setIsSavingRoleId(rec.id);
                                    void onUpdateRoleDepartment(rec.id, editingRoleValue).then(
                                      (ok) => {
                                        setIsSavingRoleId(null);
                                        if (ok) setEditingRoleId(null);
                                      }
                                    );
                                  } else if (e.key === 'Escape') {
                                    setEditingRoleId(null);
                                  }
                                }}
                                maxLength={160}
                                autoFocus
                                className="w-full min-w-[130px] rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={isSavingRoleId === rec.id}
                                onClick={() => {
                                  setIsSavingRoleId(rec.id);
                                  void onUpdateRoleDepartment(rec.id, editingRoleValue).then(
                                    (ok) => {
                                      setIsSavingRoleId(null);
                                      if (ok) setEditingRoleId(null);
                                    }
                                  );
                                }}
                                title="Simpan jabatan"
                                className="rounded bg-slate-900 p-1 text-white hover:bg-slate-800 disabled:opacity-50 shrink-0"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isSavingRoleId === rec.id}
                                onClick={() => setEditingRoleId(null)}
                                title="Batal"
                                className="rounded border border-slate-200 bg-white p-1 text-slate-500 hover:bg-slate-50 shrink-0"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="truncate print:whitespace-normal print:overflow-visible">
                                {rec.roleDepartment || '—'}
                              </span>
                              {cloudStatus.isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRoleId(rec.id);
                                    setEditingRoleValue(rec.roleDepartment || '');
                                  }}
                                  title="Edit jabatan (Khusus Administrator)"
                                  className="no-print rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-700 shrink-0"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums print:px-2 print:py-1.5 print:text-[9.5px]">
                          <div className="flex items-center gap-1.5 print:gap-1">
                            <span className="font-semibold text-rose-700">
                              D{formatSignedNumber(rec.changeScores.D)}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-amber-700">
                              I{formatSignedNumber(rec.changeScores.I)}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-emerald-700">
                              S{formatSignedNumber(rec.changeScores.S)}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-indigo-700">
                              C{formatSignedNumber(rec.changeScores.C)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap print:whitespace-normal print:px-2 print:py-1.5">
                          <div className="flex items-baseline gap-2 print:gap-1">
                            <span
                              className="font-mono text-sm font-bold print:text-xs"
                              style={{ color: primaryHex }}
                            >
                              {rec.profileType}
                            </span>
                            <span className="font-medium text-slate-700">
                              {insight.classicalPattern}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400 print:text-[9px]">
                            {behavioralIndicators.socialEnergy} · {behavioralIndicators.roleScope} ·
                            People {peopleOrientation.peoplePercent}%
                          </p>
                        </td>
                        <td className="max-w-[200px] py-3 px-3 print:max-w-none print:px-2 print:py-1.5">
                          <p
                            className="truncate font-medium text-slate-700 print:whitespace-normal print:overflow-visible"
                            title={
                              entrepreneur.hasPotential
                                ? `${insight.suitableProfessions.join(', ')}, Entrepreneur / Business Owner`
                                : insight.suitableProfessions.join(', ')
                            }
                          >
                            {topProfessions}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-400 print:text-[9px]">
                            Mask {rec.publicProfileType} · Core {rec.coreProfileType}
                          </p>
                        </td>
                        <td className="no-print py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetail(rec.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Detail</span>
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
                              title={`Hapus ${rec.participantName}`}
                              aria-label={`Hapus ${rec.participantName}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Compact Hairline Reading Conclusion Row (Mask / Core / Mirror + Synthesis) */}
                      {showConclusions && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={8} className="px-5 pb-3.5 pt-2 print:px-2.5 print:pb-2 print:pt-1.5">
                            <div className="grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-2.5 text-[11px] leading-relaxed text-slate-600 lg:grid-cols-3 print:grid-cols-3 print:gap-2.5 print:pt-1.5 print:text-[9.5px] print:leading-snug">
                              <div>
                                <span className="font-bold text-emerald-800">
                                  1. Mask ({threeGraphConclusion.mask.profileCode}):
                                </span>{' '}
                                {threeGraphConclusion.mask.takeawayText}
                              </div>
                              <div>
                                <span className="font-bold text-rose-800">
                                  2. Core ({threeGraphConclusion.core.profileCode}):
                                </span>{' '}
                                {threeGraphConclusion.core.takeawayText}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900">
                                  3. Mirror ({threeGraphConclusion.mirror.profileCode}):
                                </span>{' '}
                                {threeGraphConclusion.mirror.takeawayText}
                              </div>
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-500 print:mt-1 print:text-[9.5px] print:leading-snug">
                              <strong className="font-semibold text-slate-700">
                                Kesimpulan ({threeGraphConclusion.alignmentLabel}):
                              </strong>{' '}
                              {threeGraphConclusion.synthesisSummary}
                            </p>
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
      </section>

      {/* Print-Only Bottom Creator Footer */}
      <div className="hidden print:flex items-center justify-between border-t border-slate-200 pt-2 text-[9.5px] text-slate-500">
        <span>
          Rekap &amp; Database DISC ·{' '}
          <strong className="text-slate-700">Pembuat: Renny Antikawati</strong>
        </span>
        <span>Total {filteredRecords.length} Peserta</span>
      </div>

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
