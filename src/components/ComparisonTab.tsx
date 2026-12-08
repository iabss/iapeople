import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Printer,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DISC_PROFILES } from '../data/discData';
import type {
  AssessmentRecord,
  SavedTeamComparisonWorksheet,
  TeamAlignmentWorksheetRow,
} from '../types/disc';
import { formatTimestamp, isValidWebhookUrl } from '../utils/discEngine';
import {
  deleteTeamComparisonFromFirestore,
  formatUserFriendlyFirestoreError,
  saveTeamComparisonToFirestore,
  subscribeToTeamComparisons,
} from '../utils/firestoreDb';
import {
  evaluateTeamComparison,
  generateComparisonId,
  getMemberColor,
  sendTeamComparisonToWebhook,
} from '../utils/teamComparisonEngine';
import { ConfirmDialog } from './ConfirmDialog';
import { DiscCircumplexChart } from './DiscCircumplexChart';

interface ComparisonTabProps {
  records: AssessmentRecord[];
  authUser: User | null;
  webhookUrl: string;
  onViewDetail: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ComparisonTab({
  records,
  authUser,
  webhookUrl,
  onViewDetail,
  onNotify,
}: ComparisonTabProps) {
  // Dynamic 1 Leader vs N Members Selection
  const [leaderId, setLeaderId] = useState<string>('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [pendingMemberId, setPendingMemberId] = useState<string>('');
  const [memberSearch, setMemberSearch] = useState('');

  // Editable Team Alignment Worksheet state
  const [activeWorksheetId, setActiveWorksheetId] = useState<string | null>(null);
  const [formationTitle, setFormationTitle] = useState<string>('');
  const [worksheetRows, setWorksheetRows] = useState<TeamAlignmentWorksheetRow[]>([]);
  const [generalNotes, setGeneralNotes] = useState<string>('');
  const [worksheetSignature, setWorksheetSignature] = useState<string>('');

  // Cloud Saved Worksheets (Admin-only /team_comparisons)
  const [savedWorksheets, setSavedWorksheets] = useState<SavedTeamComparisonWorksheet[]>([]);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [isSendingSheets, setIsSendingSheets] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SavedTeamComparisonWorksheet | null>(null);

  // Subscribe to saved team comparisons in Firestore
  useEffect(() => {
    if (!authUser) {
      setSavedWorksheets([]);
      return;
    }
    const unsubscribe = subscribeToTeamComparisons({
      onData: (items) => setSavedWorksheets(items),
      onError: (err) => {
        onNotify(
          'error',
          'Gagal memuat riwayat lembar kerja tim',
          formatUserFriendlyFirestoreError(err, 'Tidak dapat memuat daftar perbandingan tersimpan.')
        );
      },
    });
    return unsubscribe;
  }, [authUser, onNotify]);

  // Auto-initialize sensible default selection (1st record as Leader, next up to 3 as Members)
  useEffect(() => {
    if (records.length === 0) {
      setLeaderId('');
      setMemberIds([]);
      return;
    }

    const validIds = new Set(records.map((r) => r.id));
    let nextLeader = leaderId;
    if (!nextLeader || !validIds.has(nextLeader)) {
      nextLeader = records[0].id;
      setLeaderId(nextLeader);
    }

    setMemberIds((prev) => {
      const cleaned = prev.filter((id) => validIds.has(id) && id !== nextLeader);
      if (cleaned.length > 0) return cleaned;
      // Default select up to 3 members if available
      const defaults = records
        .filter((r) => r.id !== nextLeader)
        .slice(0, Math.min(3, records.length - 1))
        .map((r) => r.id);
      return defaults;
    });
  }, [records, leaderId]);

  const recordById = useMemo(() => {
    const map = new Map<string, AssessmentRecord>();
    for (const r of records) map.set(r.id, r);
    return map;
  }, [records]);

  const leaderRecord = leaderId ? recordById.get(leaderId) ?? null : null;
  const selectedMembers = useMemo(
    () =>
      memberIds
        .filter((id) => id !== leaderId)
        .map((id) => recordById.get(id))
        .filter((r): r is AssessmentRecord => Boolean(r)),
    [memberIds, leaderId, recordById]
  );

  // Available candidates to add via "+ Tambah Anggota"
  const availableMemberCandidates = useMemo(() => {
    const taken = new Set([leaderId, ...memberIds]);
    const q = memberSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (taken.has(r.id)) return false;
      if (!q) return true;
      return (
        r.participantName.toLowerCase().includes(q) ||
        r.roleDepartment.toLowerCase().includes(q) ||
        r.profileType.toLowerCase().includes(q)
      );
    });
  }, [records, leaderId, memberIds, memberSearch]);

  // Keep pendingMemberId pointing to a valid candidate
  useEffect(() => {
    if (
      availableMemberCandidates.length > 0 &&
      !availableMemberCandidates.some((c) => c.id === pendingMemberId)
    ) {
      setPendingMemberId(availableMemberCandidates[0].id);
    } else if (availableMemberCandidates.length === 0) {
      setPendingMemberId('');
    }
  }, [availableMemberCandidates, pendingMemberId]);

  // Compute full Dynamic Team Compatibility Report
  const report = useMemo(() => {
    if (!leaderRecord || selectedMembers.length === 0) return null;
    return evaluateTeamComparison(leaderRecord, selectedMembers);
  }, [leaderRecord, selectedMembers]);

  // Auto-seed worksheet rows whenever team composition changes (unless loaded from saved doc)
  const currentSignature = report
    ? `${report.leader.record.id}::${report.members.map((m) => m.record.id).join(',')}`
    : '';

  useEffect(() => {
    if (!report) return;
    if (worksheetSignature !== currentSignature) {
      setWorksheetRows(report.suggestedWorksheetRows);
      setWorksheetSignature(currentSignature);
      if (!activeWorksheetId) {
        const dept = report.leader.record.roleDepartment.trim();
        setFormationTitle(
          dept
            ? `Formasi Tim ${dept}`
            : `Formasi Tim ${report.leader.record.participantName} (+${report.members.length} Anggota)`
        );
      }
    }
  }, [report, currentSignature, worksheetSignature, activeWorksheetId]);

  // Owner options for Worksheet dropdown
  const ownerOptions = useMemo(() => {
    if (!report) return ['Seluruh Tim'];
    return [
      'Kasi & Seluruh Tim',
      'Seluruh Tim',
      `Kasi (${report.leader.record.participantName.split(/\s+/)[0]})`,
      ...report.members.map(
        (m) => `${m.roleTag} (${m.record.participantName.split(/\s+/)[0]})`
      ),
    ];
  }, [report]);

  const handleChangeLeader = (nextLeaderId: string) => {
    setLeaderId(nextLeaderId);
    setMemberIds((prev) => prev.filter((id) => id !== nextLeaderId));
    setActiveWorksheetId(null);
  };

  const handleAddMember = (idToAdd?: string) => {
    const targetId = idToAdd || pendingMemberId;
    if (!targetId || targetId === leaderId) return;
    if (memberIds.includes(targetId)) return;
    if (memberIds.length >= 30) {
      onNotify(
        'info',
        'Batas maksimal anggota tercapai',
        'Maksimal 30 anggota tim dapat dibandingkan sekaligus dalam satu formasi.'
      );
      return;
    }
    setMemberIds((prev) => [...prev, targetId]);
    setActiveWorksheetId(null);
  };

  const handleRemoveMember = (idToRemove: string) => {
    setMemberIds((prev) => prev.filter((id) => id !== idToRemove));
    setActiveWorksheetId(null);
  };

  const handleAddAllRemaining = () => {
    const remaining = availableMemberCandidates.slice(0, Math.max(0, 30 - memberIds.length));
    if (remaining.length === 0) return;
    setMemberIds((prev) => [...prev, ...remaining.map((r) => r.id)]);
    setActiveWorksheetId(null);
  };

  const handleMoveWorksheetRow = (index: number, direction: -1 | 1) => {
    setWorksheetRows((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy.map((row, idx) => ({ ...row, rank: idx + 1 }));
    });
  };

  const handleUpdateWorksheetRow = (
    index: number,
    patch: Partial<TeamAlignmentWorksheetRow>
  ) => {
    setWorksheetRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  };

  const handleResetWorksheetToSuggested = () => {
    if (!report) return;
    setWorksheetRows(report.suggestedWorksheetRows);
    setGeneralNotes('');
    onNotify(
      'info',
      'Lembar kerja direset ke rekomendasi otomatis',
      'Peringkat 1–6 diurutkan ulang berdasarkan kontinum dengan kesenjangan terbesar pada formasi ini.'
    );
  };

  const handleSaveToCloud = async () => {
    if (!report || !authUser) return;
    setIsSavingCloud(true);
    try {
      const isUpdating = Boolean(activeWorksheetId);
      const idToUse = activeWorksheetId || generateComparisonId();
      const saved = await saveTeamComparisonToFirestore(
        {
          id: idToUse,
          title:
            formationTitle.trim() ||
            `Formasi Tim ${report.leader.record.participantName} (+${report.members.length})`,
          leaderId: report.leader.record.id,
          leaderName: report.leader.record.participantName,
          memberIds: report.members.map((m) => m.record.id),
          memberNames: report.members.map((m) => m.record.participantName),
          compatibilityScore: report.compatibilityScore,
          worksheetRows: worksheetRows.map((r, idx) => ({ ...r, rank: idx + 1 })),
          generalNotes,
        },
        authUser,
        isUpdating
      );
      setActiveWorksheetId(saved.id);
      onNotify(
        'success',
        isUpdating ? 'Lembar Kerja Tim diperbarui di Cloud' : 'Lembar Kerja Tim tersimpan di Cloud',
        `"${saved.title}" (${report.formationLabel}) berhasil disimpan ke database pusat.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal menyimpan Lembar Kerja Tim',
        formatUserFriendlyFirestoreError(err, 'Periksa koneksi internet dan hak akses Admin.')
      );
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleSendToSheets = async () => {
    if (!report) return;
    if (!isValidWebhookUrl(webhookUrl)) {
      onNotify(
        'info',
        'Webhook Google Sheets belum aktif',
        'Konfigurasikan URL Web App Google Apps Script di tab "Rekap & Database" terlebih dahulu.'
      );
      return;
    }

    setIsSendingSheets(true);
    try {
      const snapshot: SavedTeamComparisonWorksheet = {
        id: activeWorksheetId || generateComparisonId(),
        title:
          formationTitle.trim() ||
          `Formasi Tim ${report.leader.record.participantName} (+${report.members.length})`,
        leaderId: report.leader.record.id,
        leaderName: report.leader.record.participantName,
        memberIds: report.members.map((m) => m.record.id),
        memberNames: report.members.map((m) => m.record.participantName),
        compatibilityScore: report.compatibilityScore,
        worksheetRows: worksheetRows.map((r, idx) => ({ ...r, rank: idx + 1 })),
        generalNotes,
        createdBy: authUser?.uid || '',
        createdByEmail: authUser?.email || '',
        updatedAtIso: new Date().toISOString(),
      };
      const res = await sendTeamComparisonToWebhook(webhookUrl, snapshot, report);
      onNotify(res.ok ? 'success' : 'error', res.ok ? 'Terkirim ke Google Sheets' : 'Gagal kirim', res.message);
    } finally {
      setIsSendingSheets(false);
    }
  };

  const handleLoadSavedWorksheet = (item: SavedTeamComparisonWorksheet) => {
    const validLeader = recordById.has(item.leaderId) ? item.leaderId : records[0]?.id || '';
    const validMembers = item.memberIds.filter(
      (id) => recordById.has(id) && id !== validLeader
    );

    if (!validLeader || validMembers.length === 0) {
      onNotify(
        'error',
        'Sebagian peserta sudah dihapus',
        'Data peserta pada formasi tersimpan ini tidak lagi lengkap di database.'
      );
      return;
    }

    const sig = `${validLeader}::${validMembers.join(',')}`;
    setLeaderId(validLeader);
    setMemberIds(validMembers);
    setActiveWorksheetId(item.id);
    setFormationTitle(item.title);
    setWorksheetRows(item.worksheetRows);
    setGeneralNotes(item.generalNotes);
    setWorksheetSignature(sig);
    onNotify('success', 'Formasi & Lembar Kerja dimuat', `"${item.title}" siap ditinjau atau diperbarui.`);
  };

  const handleConfirmDeleteSaved = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteTeamComparisonFromFirestore(target.id);
      if (activeWorksheetId === target.id) {
        setActiveWorksheetId(null);
      }
      onNotify('success', 'Lembar kerja dihapus', `"${target.title}" telah dihapus dari Cloud.`);
    } catch (err) {
      onNotify(
        'error',
        'Gagal menghapus lembar kerja',
        formatUserFriendlyFirestoreError(err, 'Terjadi kesalahan saat menghapus.')
      );
    }
  };

  // Empty state if fewer than 2 records exist
  if (records.length < 2) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <Users className="mx-auto h-10 w-10 text-slate-400" />
        <p className="mt-3 text-xs font-bold uppercase tracking-wider text-indigo-700">
          Tab Khusus Administrator · DISC Comparison Report
        </p>
        <h2 className="mt-1 text-lg font-bold text-slate-900">
          Minimal 2 Data Peserta Diperlukan untuk Perbandingan Tim
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          Saat ini tersimpan {records.length} laporan peserta. Tambahkan minimal 1 Pimpinan/Kasi dan
          1 Anggota Tim melalui kuesioner DISC untuk mengaktifkan Dynamic Team Compatibility Report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Executive Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Tab Khusus Administrator · Dynamic Team Compatibility Report
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            DISC Comparison Report
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Analisis kecocokan tim dinamis multi-anggota (1 Pimpinan / Kasi vs. 1 hingga N Anggota)
            mencakup Peta DiSC Kelompok, 6 Kontinum Perilaku, Matriks Peran, dan Lembar Kerja
            Penyelarasan.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          {report && (
            <>
              <button
                type="button"
                onClick={handleSaveToCloud}
                disabled={isSavingCloud}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {isSavingCloud
                    ? 'Menyimpan...'
                    : activeWorksheetId
                    ? 'Perbarui di Cloud'
                    : 'Simpan ke Database'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak / Ekspor PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* SECTION 1: Input & Seleksi Tim Dinamis (1 vs N Anggota) */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              1 · Input &amp; Seleksi Tim Dinamis (1 vs N Anggota)
            </p>
            <h2 className="mt-0.5 text-base font-bold text-slate-900">
              Pilih Pimpinan / Kasi &amp; Anggota Tim
            </h2>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-900/15 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shrink-0">
            <Users className="h-3.5 w-3.5 text-emerald-300" />
            <span>
              {report
                ? report.formationLabel
                : `Formasi Tim: ${leaderRecord ? '1 Kasi' : '0 Kasi'} + ${selectedMembers.length} Anggota`}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Leader / Kasi Dropdown (1 Person) */}
          <div className="lg:col-span-4 space-y-3">
            <div>
              <label
                htmlFor="leader-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Pimpinan / Kasi (Leader · 1 Orang)
              </label>
              <select
                id="leader-select"
                value={leaderId}
                onChange={(e) => handleChangeLeader(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.participantName} ({r.profileType})
                    {r.roleDepartment ? ` — ${r.roleDepartment}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {leaderRecord && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-900 bg-slate-900 px-3.5 py-2.5 text-white">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 items-center rounded bg-white px-1.5 font-mono text-[10px] font-extrabold text-slate-900">
                      Kasi
                    </span>
                    <span className="truncate text-xs font-bold">
                      {leaderRecord.participantName}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-300">
                    {leaderRecord.profileType} · {DISC_PROFILES[leaderRecord.profileType].archetype}
                    {leaderRecord.roleDepartment ? ` · ${leaderRecord.roleDepartment}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onViewDetail(leaderRecord.id)}
                  title="Buka Personal Report Kasi"
                  className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div>
              <label
                htmlFor="formation-title-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Judul Formasi / Nama Unit (untuk PDF &amp; Cloud)
              </label>
              <input
                id="formation-title-input"
                type="text"
                value={formationTitle}
                onChange={(e) => setFormationTitle(e.target.value)}
                placeholder="Contoh: Tim Audit Operasional Q3"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Multi-Select Dropdown / Tag Selector + "+ Tambah Anggota" */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="member-add-select"
                className="text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Anggota Tim (1 hingga N Anggota · Bebas Tanpa Batas Statis)
              </label>
              <div className="flex items-center gap-3 text-xs">
                {availableMemberCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAddAllRemaining}
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    + Tambah Semua ({availableMemberCandidates.length})
                  </button>
                )}
                {selectedMembers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMemberIds((prev) => prev.slice(0, 1));
                      setActiveWorksheetId(null);
                    }}
                    className="font-medium text-slate-500 hover:text-rose-600 hover:underline"
                  >
                    Sisakan 1 Anggota
                  </button>
                )}
              </div>
            </div>

            {/* Add Member Bar */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Cari nama/unit anggota..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none sm:w-48 shrink-0"
              />
              <select
                id="member-add-select"
                value={pendingMemberId}
                onChange={(e) => setPendingMemberId(e.target.value)}
                disabled={availableMemberCandidates.length === 0}
                className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
              >
                {availableMemberCandidates.length === 0 ? (
                  <option value="">Seluruh peserta sudah masuk dalam formasi tim</option>
                ) : (
                  availableMemberCandidates.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.participantName} ({r.profileType})
                      {r.roleDepartment ? ` — ${r.roleDepartment}` : ''}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() => handleAddMember()}
                disabled={!pendingMemberId || availableMemberCandidates.length === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Anggota</span>
              </button>
            </div>

            {/* Selected Members Tag List */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
              {selectedMembers.length === 0 ? (
                <p className="text-xs text-amber-700">
                  Belum ada anggota terpilih. Pilih nama di atas lalu klik{' '}
                  <strong>&ldquo;+ Tambah Anggota&rdquo;</strong> untuk memulai perbandingan tim.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedMembers.map((member, idx) => {
                    const color = getMemberColor(idx);
                    const tag = `A${idx + 1}`;
                    return (
                      <div
                        key={member.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs"
                      >
                        <span
                          className="inline-flex h-5 min-w-[26px] items-center justify-center rounded px-1.5 font-mono text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: color }}
                        >
                          {tag}
                        </span>
                        <button
                          type="button"
                          onClick={() => onViewDetail(member.id)}
                          className="text-left text-xs font-semibold text-slate-800 hover:text-indigo-700 hover:underline"
                          title="Klik untuk membuka Personal Report"
                        >
                          {member.participantName}
                        </button>
                        <span className="font-mono text-[11px] font-bold text-slate-500">
                          ({member.profileType})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.id)}
                          aria-label={`Hapus ${member.participantName} dari formasi`}
                          className="rounded p-0.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Print-Only Header Summary Banner */}
      {report && (
        <div className="hidden print:block rounded-xl border border-slate-300 bg-slate-50 p-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                DISC Comparison Report · Dynamic Team Compatibility Report
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {formationTitle || report.formationLabel}
              </h2>
            </div>
            <div className="text-right font-mono text-xs font-bold text-slate-900">
              <p>{report.formationLabel}</p>
              <p className="text-slate-600">
                Skor Kompatibilitas: {report.compatibilityScore}% ({report.compatibilityLevel})
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Dynamic Report Body (renders when 1 Leader + >= 1 Member selected) */}
      {!report ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <UserPlus className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Tambahkan minimal 1 Anggota Tim untuk menampilkan perbandingan DISC
          </p>
        </div>
      ) : (
        <>
          {/* SECTION 2: Visualisasi Peta DiSC Kelompok (Multi-Dot DiSC Map) */}
          <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  2 · Visualisasi Peta DiSC Kelompok (Multi-Dot DiSC Map)
                </p>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  Peta 4 Kuadran DiSC &amp; 8 Prioritas Kerja Formasi Tim
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-slate-900 shrink-0">
                {report.formationLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:items-start">
              {/* Left: Multi-Dot Circumplex Wheel */}
              <div className="flex flex-col items-center lg:col-span-5">
                <DiscCircumplexChart
                  mode="comparison"
                  comparisonEntries={report.allEntries}
                  onSelectParticipant={onViewDetail}
                  sizeClassName="w-full max-w-[395px]"
                />
                <p className="mt-3 max-w-[360px] text-center text-[11px] leading-relaxed text-slate-500">
                  Titik hitam besar = <strong>Kasi / Leader</strong>; titik berwarna (
                  <span className="font-mono font-semibold">A1..A{report.members.length}</span>) ={' '}
                  <strong>Anggota Tim</strong>. Klik titik untuk membuka Personal Report.
                </p>
              </div>

              {/* Right: Legend + Team Spread + Blindspot Alerts */}
              <div className="space-y-5 lg:col-span-7">
                {/* Participant Legend */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Legenda Responden &amp; Gaya Dominan
                  </h3>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {report.allEntries.map((entry) => (
                      <button
                        key={entry.record.id}
                        type="button"
                        onClick={() => onViewDetail(entry.record.id)}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors hover:border-slate-400 ${
                          entry.isLeader
                            ? 'border-slate-900 bg-slate-900/5'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="inline-flex h-6 min-w-[30px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-extrabold text-white shrink-0"
                            style={{ backgroundColor: entry.colorHex }}
                          >
                            {entry.roleTag}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {entry.record.participantName}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {entry.point.primaryPriority.label} ·{' '}
                              {entry.point.primaryPriority.indonesianLabel}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono text-xs font-extrabold text-slate-900">
                            {entry.record.profileType}
                          </span>
                          <p className="text-[10px] text-slate-400">
                            Kuadran {entry.point.quadrant === 'I' ? 'i' : entry.point.quadrant}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Team Spread Indicator */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Indikator Sebaran Tim (Team Spread)
                    </h3>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                      {report.quadrantSpread
                        .map((q) => `${q.percent}% ${q.shortLabel}`)
                        .join(' · ')}
                    </span>
                  </div>

                  {/* Multi-Segment Spread Bar */}
                  <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    {report.quadrantSpread.map(
                      (q) =>
                        q.percent > 0 && (
                          <div
                            key={q.quadrant}
                            style={{ width: `${q.percent}%`, backgroundColor: q.colorHex }}
                            title={`${q.label}: ${q.count} orang (${q.percent}%)`}
                          />
                        )
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {report.quadrantSpread.map((q) => (
                      <div
                        key={q.quadrant}
                        className={`rounded-lg border px-2.5 py-2 ${
                          q.count === 0
                            ? 'border-amber-200 bg-amber-50/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-sm border border-slate-900/20"
                              style={{ backgroundColor: q.colorHex }}
                            />
                            {q.shortLabel}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                            {q.percent}%
                          </span>
                        </div>
                        <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
                          {q.tags.length > 0 ? q.tags.join(', ') : 'Kosong (0)'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Blindspot Alert Box */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Peringatan Otomatis (Blindspot Alert)
                  </h3>
                  {report.blindspotAlerts.length === 0 ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 text-xs text-emerald-900">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="font-bold">Seluruh 4 Kuadran DiSC Terwakili Seimbang</p>
                        <p className="mt-0.5 text-emerald-800">
                          Tidak ada kuadran kosong dalam formasi ini. Tim memiliki kombinasi lengkap
                          antara akselerasi (D), persuasi (i), stabilitas (S), dan ketelitian (C).
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {report.blindspotAlerts.map((alert) => (
                        <div
                          key={alert.id}
                          className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs ${
                            alert.severity === 'high'
                              ? 'border-amber-300 bg-amber-50/90 text-amber-950'
                              : 'border-sky-200 bg-sky-50/70 text-sky-950'
                          }`}
                        >
                          {alert.severity === 'high' ? (
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                          )}
                          <div>
                            <p className="font-bold">{alert.title}</p>
                            <p className="mt-0.5 leading-relaxed opacity-90">{alert.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: Analisis 6 Kontinum Perilaku Multi-Anggota (Group Continua) */}
          <section className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                3 · Analisis 6 Kontinum Perilaku Multi-Anggota (Group Continua)
              </p>
              <h2 className="mt-0.5 text-base font-bold text-slate-900">
                Posisi Seluruh Anggota pada 6 Spektrum Gaya Kerja &amp; Strategi Manajemen Kasi
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Setiap garis menampilkan posisi [Kasi] dan seluruh anggota ([A1]..[A
                {report.members.length}]) secara simultan beserta analisis dinamika kepemimpinan,
                antar-anggota, dan 3 langkah taktis.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {report.continua.map((continuum, cIdx) => {
                const maxLane = Math.max(...continuum.pins.map((p) => p.lane), 0);
                const trackHeightPx = 42 + maxLane * 28;

                return (
                  <div
                    key={continuum.key}
                    className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                  >
                    {/* Continuum Header */}
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-bold text-slate-400">
                          0{cIdx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{continuum.title}</h3>
                      </div>
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums ${
                          continuum.spreadWidth >= 42
                            ? 'text-amber-700'
                            : continuum.spreadWidth >= 24
                            ? 'text-indigo-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        Rentang Tim: {continuum.spreadWidth} poin
                      </span>
                    </div>

                    {/* Spectrum Pole Labels + Interactive Multi-Pin Scale */}
                    <div className="mt-4">
                      <div className="flex items-end justify-between gap-4 text-xs">
                        <div>
                          <p className="font-bold text-slate-900">{continuum.leftPole}</p>
                          <p className="text-[11px] text-slate-500">{continuum.leftPoleIndo}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900">{continuum.rightPole}</p>
                          <p className="text-[11px] text-slate-500">{continuum.rightPoleIndo}</p>
                        </div>
                      </div>

                      {/* Horizontal Continuum Track with Staggered Pins */}
                      <div
                        className="relative mt-2 w-full select-none"
                        style={{ height: `${trackHeightPx}px` }}
                      >
                        {/* Track Base Line */}
                        <div className="absolute inset-x-0 top-3.5 h-2 rounded-full bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 border border-slate-200" />
                        {/* Midpoint Vertical Tick (50) */}
                        <div className="absolute left-1/2 top-1.5 h-6 w-px -translate-x-1/2 bg-slate-400/70" />
                        {/* Quarter Ticks (25 & 75) */}
                        <div className="absolute left-1/4 top-2.5 h-4 w-px -translate-x-1/2 bg-slate-300/80" />
                        <div className="absolute left-3/4 top-2.5 h-4 w-px -translate-x-1/2 bg-slate-300/80" />

                        {/* Member & Leader Pins */}
                        {continuum.pins.map((pin) => {
                          const topOffset = pin.lane * 28;
                          return (
                            <div
                              key={pin.recordId}
                              style={{
                                left: `${pin.displayPercent}%`,
                                top: `${topOffset}px`,
                              }}
                              className="group absolute -translate-x-1/2"
                            >
                              {/* Vertical stem down/up to main track for lower lanes */}
                              {pin.lane > 0 && (
                                <div
                                  className="pointer-events-none absolute left-1/2 w-px -translate-x-1/2 bg-slate-300"
                                  style={{
                                    top: `${-topOffset + 16}px`,
                                    height: `${topOffset - 14}px`,
                                  }}
                                />
                              )}
                              <button
                                type="button"
                                onClick={() => onViewDetail(pin.recordId)}
                                title={`[${pin.roleTag}] ${pin.name} (${pin.profileCode}) — Skor: ${pin.score}/100`}
                                style={{ backgroundColor: pin.colorHex }}
                                className={`relative inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white transition-transform hover:z-20 hover:scale-110 ${
                                  pin.isLeader ? 'z-10 px-2.5 py-1 text-[11px]' : ''
                                }`}
                              >
                                <span>{pin.roleTag}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3-Part Automatic Analysis Under Continuum */}
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 lg:grid-cols-3">
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          1. Dinamika Kasi vs. Anggota
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                          {continuum.leaderVsMembersAnalysis}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          2. Dinamika Antar-Anggota (Peer-to-Peer)
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                          {continuum.peerToPeerAnalysis}
                        </p>
                      </div>

                      <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/40 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
                          3. Strategi Manajemen Kasi (3 Langkah Taktis)
                        </p>
                        <ol className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
                          {continuum.managementStrategies.map((step, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-2">
                              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-indigo-700 font-mono text-[10px] font-bold text-white">
                                {sIdx + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SECTION 4: Matriks Kecocokan & Pembagian Peran Tim (Team Role Matrix) */}
          <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-6 py-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                4 · Matriks Kecocokan &amp; Pembagian Peran Tim (Team Role Matrix)
              </p>
              <h2 className="mt-0.5 text-base font-bold text-slate-900">
                Skor Kompatibilitas Keseluruhan &amp; Rekomendasi Pembagian Tugas
              </h2>
            </div>

            <div className="p-6 space-y-6">
              {/* Overall Compatibility Score Banner */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-4 border-b border-slate-200 pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Skor Kompatibilitas Keseluruhan
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2.5">
                    <span className="font-mono text-4xl font-extrabold tabular-nums text-slate-900">
                      {report.compatibilityScore}%
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        report.compatibilityScore >= 82
                          ? 'text-emerald-700'
                          : report.compatibilityScore >= 70
                          ? 'text-indigo-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {report.compatibilityLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{report.formationLabel}</p>
                </div>

                <div className="lg:col-span-8 space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Cakupan Kuadran
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                        {report.compatibilityBreakdown.coverageScore}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Sinergi vs Gesekan
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                        {report.compatibilityBreakdown.synergyScore}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Keselarasan Kasi–Tim
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                        {report.compatibilityBreakdown.alignmentScore}%
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {report.compatibilityBreakdown.summary}
                  </p>
                </div>
              </div>

              {/* Role Assignment Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Peran Kunci Tim</th>
                      <th className="px-4 py-3">Pemegang Peran Ideal (Utama)</th>
                      <th className="px-4 py-3">Pendamping / Backup</th>
                      <th className="px-4 py-3">Dasar Rekomendasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.roleMatrix.map((role) => (
                      <tr key={role.key} className="align-top hover:bg-slate-50/50">
                        <td className="px-4 py-3.5 min-w-[210px]">
                          <p className="font-bold text-slate-900">{role.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{role.subtitle}</p>
                        </td>
                        <td className="px-4 py-3.5 min-w-[190px]">
                          <button
                            type="button"
                            onClick={() => onViewDetail(role.primaryAssignee.recordId)}
                            className="flex items-center gap-2 text-left hover:underline"
                          >
                            <span
                              className="inline-flex h-5 min-w-[28px] items-center justify-center rounded px-1.5 font-mono text-[10px] font-extrabold text-white shrink-0"
                              style={{ backgroundColor: role.primaryAssignee.colorHex }}
                            >
                              {role.primaryAssignee.roleTag}
                            </span>
                            <div>
                              <p className="font-bold text-slate-900">
                                {role.primaryAssignee.name}
                              </p>
                              <p className="font-mono text-[10px] text-slate-500">
                                Profil {role.primaryAssignee.profileCode} · Kecocokan{' '}
                                <strong className="text-emerald-700">
                                  {role.primaryAssignee.fitScore}%
                                </strong>
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-3.5 min-w-[175px]">
                          {role.secondaryAssignee ? (
                            <button
                              type="button"
                              onClick={() => onViewDetail(role.secondaryAssignee!.recordId)}
                              className="flex items-center gap-2 text-left hover:underline"
                            >
                              <span
                                className="inline-flex h-5 min-w-[28px] items-center justify-center rounded px-1.5 font-mono text-[10px] font-extrabold text-white shrink-0"
                                style={{ backgroundColor: role.secondaryAssignee.colorHex }}
                              >
                                {role.secondaryAssignee.roleTag}
                              </span>
                              <div>
                                <p className="font-semibold text-slate-800">
                                  {role.secondaryAssignee.name}
                                </p>
                                <p className="font-mono text-[10px] text-slate-500">
                                  {role.secondaryAssignee.profileCode} ·{' '}
                                  {role.secondaryAssignee.fitScore}%
                                </p>
                              </div>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-600 min-w-[240px]">
                          {role.rationale}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SECTION 4B: Lembar Kerja Refleksi Tim (Team Alignment Worksheet 1–6) */}
          <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-indigo-700" />
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    Lembar Kerja Refleksi Tim (Team Alignment Worksheet)
                  </p>
                </div>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  Peringkat 1–6 Prioritas Penyelarasan &amp; Catatan Kesepakatan Kerja
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Urutkan prioritas 1 (paling mendesak) hingga 6, tentukan penanggung jawab, dan
                  catat kesepakatan kerja tim untuk disimpan ke Cloud, Google Sheets, atau PDF.
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetWorksheetToSuggested}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Rekomendasi</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveToCloud}
                  disabled={isSavingCloud}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>
                    {isSavingCloud
                      ? 'Menyimpan...'
                      : activeWorksheetId
                      ? 'Perbarui di Cloud'
                      : 'Simpan ke Database'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSendToSheets}
                  disabled={isSendingSheets}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>{isSendingSheets ? 'Mengirim...' : 'Kirim ke Sheets'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Ekspor PDF</span>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="w-24 px-3 py-3 text-center">Peringkat</th>
                      <th className="px-3 py-3">Fokus Prioritas Penyelarasan</th>
                      <th className="w-44 px-3 py-3">PIC / Penanggung Jawab</th>
                      <th className="px-3 py-3">Catatan Kesepakatan Kerja Tim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {worksheetRows.map((row, idx) => (
                      <tr key={`${row.continuumKey}-${idx}`} className="align-top">
                        <td className="px-3 py-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-bold text-white">
                              {idx + 1}
                            </span>
                            <div className="no-print flex flex-col">
                              <button
                                type="button"
                                onClick={() => handleMoveWorksheetRow(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Naikkan peringkat"
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveWorksheetRow(idx, 1)}
                                disabled={idx === worksheetRows.length - 1}
                                aria-label="Turunkan peringkat"
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-25"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 min-w-[220px]">
                          <input
                            type="text"
                            value={row.focusArea}
                            onChange={(e) =>
                              handleUpdateWorksheetRow(idx, { focusArea: e.target.value })
                            }
                            className="no-print w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                          <p className="hidden print:block font-semibold text-slate-900">
                            {row.focusArea}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={row.ownerTag}
                            onChange={(e) =>
                              handleUpdateWorksheetRow(idx, { ownerTag: e.target.value })
                            }
                            className="no-print w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                          >
                            {!ownerOptions.includes(row.ownerTag) && (
                              <option value={row.ownerTag}>{row.ownerTag}</option>
                            )}
                            {ownerOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <p className="hidden print:block font-medium text-slate-800">
                            {row.ownerTag}
                          </p>
                        </td>
                        <td className="px-3 py-3 min-w-[260px]">
                          <textarea
                            rows={2}
                            value={row.agreementNote}
                            onChange={(e) =>
                              handleUpdateWorksheetRow(idx, { agreementNote: e.target.value })
                            }
                            placeholder="Tulis kesepakatan konkret tim (aturan rapat, SLA, pembagian review, dll.)..."
                            className="no-print w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                          />
                          <p className="hidden print:block text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                            {row.agreementNote || '—'}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* General Team Commitment Notes */}
              <div>
                <label
                  htmlFor="team-general-notes"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  Catatan Kesepakatan Umum / Komitmen Tindak Lanjut Tim
                </label>
                <textarea
                  id="team-general-notes"
                  rows={3}
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                  placeholder="Contoh: Jadwal evaluasi kesepakatan tim setiap akhir bulan, mekanisme eskalasi keputusan, atau pembagian peran proyek prioritas..."
                  className="no-print mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
                {generalNotes.trim() && (
                  <p className="hidden print:block mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                    {generalNotes}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Saved Team Alignment Worksheets History (Admin-only Cloud Archive) */}
          <section className="no-print rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-slate-700" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Arsip Lembar Kerja Penyelarasan Tim Tersimpan ({savedWorksheets.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tersimpan permanen di Database Cloud (khusus Administrator). Klik &ldquo;Muat&rdquo;
                    untuk membuka kembali atau mencetak ulang formasi.
                  </p>
                </div>
              </div>
            </div>

            {savedWorksheets.length === 0 ? (
              <div className="px-6 py-8 text-center text-xs text-slate-500">
                Belum ada Lembar Kerja Penyelarasan Tim yang disimpan. Klik{' '}
                <strong>&ldquo;Simpan ke Database&rdquo;</strong> di atas untuk menyimpan formasi
                saat ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {savedWorksheets.map((item) => {
                  const isCurrent = activeWorksheetId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        isCurrent ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                          <span className="font-mono text-xs font-bold text-emerald-700">
                            {item.compatibilityScore}%
                          </span>
                          {isCurrent && (
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                              Sedang Dibuka
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Kasi: <strong className="text-slate-700">{item.leaderName}</strong> ·{' '}
                          {item.memberNames.length} Anggota ({item.memberNames.join(', ')})
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                          Diperbarui: {formatTimestamp(item.updatedAtIso)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadSavedWorksheet(item)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Muat Formasi
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus ${item.title}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Print-Only Bottom Creator Footer */}
          <div className="hidden print:flex items-center justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-500">
            <span>
              DISC Comparison Report · Dynamic Team Compatibility Report ·{' '}
              <strong className="text-slate-700">Pembuat: Renny Antikawati</strong>
            </span>
            <span>{report.formationLabel}</span>
          </div>
        </>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Lembar Kerja Penyelarasan Tim?"
        message={
          deleteTarget
            ? `Lembar kerja "${deleteTarget.title}" akan dihapus permanen dari Database Cloud.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        onConfirm={handleConfirmDeleteSaved}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
