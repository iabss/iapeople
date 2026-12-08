import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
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

  // Clean UI disclosure states
  const [expandedContinua, setExpandedContinua] = useState<Record<string, boolean>>({});
  const [showArchiveDrawer, setShowArchiveDrawer] = useState(false);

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

  // Auto-initialize default selection (1 Leader + up to 3 Members)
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
      return records
        .filter((r) => r.id !== nextLeader)
        .slice(0, Math.min(3, records.length - 1))
        .map((r) => r.id);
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

  const report = useMemo(() => {
    if (!leaderRecord || selectedMembers.length === 0) return null;
    return evaluateTeamComparison(leaderRecord, selectedMembers);
  }, [leaderRecord, selectedMembers]);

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
      // Expand only the highest-spread continuum by default to keep the page crisp and scannable
      const widest = [...report.continua].sort((a, b) => b.spreadWidth - a.spreadWidth)[0];
      if (widest) {
        setExpandedContinua({ [widest.key]: true });
      }
    }
  }, [report, currentSignature, worksheetSignature, activeWorksheetId]);

  const ownerOptions = useMemo(() => {
    if (!report) return ['Seluruh Tim'];
    return [
      'Pimpinan & Seluruh Tim',
      'Seluruh Tim',
      `Pimpinan (${report.leader.record.participantName.split(/\s+/)[0]})`,
      ...report.members.map(
        (m) => `${m.roleTag} (${m.record.participantName.split(/\s+/)[0]})`
      ),
    ];
  }, [report]);

  const allContinuaExpanded =
    Boolean(report) && report!.continua.every((c) => Boolean(expandedContinua[c.key]));

  const toggleContinuum = (key: string) => {
    setExpandedContinua((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllContinua = () => {
    if (!report) return;
    if (allContinuaExpanded) {
      setExpandedContinua({});
    } else {
      const next: Record<string, boolean> = {};
      report.continua.forEach((c) => {
        next[c.key] = true;
      });
      setExpandedContinua(next);
    }
  };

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
      'Peringkat 1–6 diurutkan ulang berdasarkan kontinum dengan kesenjangan terbesar.'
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
        isUpdating ? 'Lembar Kerja diperbarui di Cloud' : 'Lembar Kerja tersimpan di Cloud',
        `"${saved.title}" (${report.formationLabel}) berhasil disimpan.`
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
        'Konfigurasikan URL Web App Google Apps Script di tab Rekap & Database (Integrasi & Admin).'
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
      onNotify(
        res.ok ? 'success' : 'error',
        res.ok ? 'Terkirim ke Google Sheets' : 'Gagal kirim',
        res.message
      );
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
    setShowArchiveDrawer(false);
    onNotify('success', 'Formasi dimuat', `"${item.title}" siap ditinjau atau diperbarui.`);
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

  if (records.length < 2) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <Users className="mx-auto h-9 w-9 text-slate-400" />
        <h2 className="mt-3 text-base font-bold text-slate-900">
          Minimal 2 Data Peserta Diperlukan
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500">
          Saat ini tersimpan {records.length} laporan peserta. Tambahkan minimal 1 Pimpinan dan 1
          Anggota Tim untuk mengaktifkan Dynamic Team Compatibility Report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 print:space-y-2.5">
      {/* Top Executive Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            DISC Comparison Report
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Dynamic Team Compatibility · Khusus Administrator
            {report && (
              <>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700">{report.formationLabel}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowArchiveDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showArchiveDrawer
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Arsip ({savedWorksheets.length})</span>
          </button>

          {report && (
            <>
              <button
                type="button"
                onClick={handleSaveToCloud}
                disabled={isSavingCloud}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {isSavingCloud
                    ? 'Menyimpan...'
                    : activeWorksheetId
                    ? 'Perbarui'
                    : 'Simpan Cloud'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Saved Archive Drawer */}
      {showArchiveDrawer && (
        <section className="no-print rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <p className="text-xs font-bold text-slate-900">
              Arsip Formasi &amp; Lembar Kerja Tersimpan ({savedWorksheets.length})
            </p>
            <button
              type="button"
              onClick={() => setShowArchiveDrawer(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>

          {savedWorksheets.length === 0 ? (
            <p className="px-5 py-6 text-center text-xs text-slate-500">
              Belum ada formasi tersimpan. Klik <strong>Simpan Cloud</strong> untuk menyimpan
              formasi saat ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {savedWorksheets.map((item) => {
                const isCurrent = activeWorksheetId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between ${
                      isCurrent ? 'bg-slate-50' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-bold text-slate-900">
                          {item.title}
                        </span>
                        <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                          {item.compatibilityScore}%
                        </span>
                        {isCurrent && (
                          <span className="text-[11px] font-semibold text-indigo-700">
                            · Aktif
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        Pimpinan: {item.leaderName} · {item.memberNames.length} Anggota (
                        {item.memberNames.join(', ')}) · {formatTimestamp(item.updatedAtIso)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadSavedWorksheet(item)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Hapus ${item.title}`}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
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
      )}

      {/* 1. SELEKSI TIM DINAMIS (1 PIMPINAN VS N ANGGOTA) */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Leader & Title */}
          <div className="space-y-3 lg:col-span-4">
            <div>
              <label htmlFor="leader-select" className="block text-xs font-semibold text-slate-700">
                Pimpinan (1 Orang)
              </label>
              <select
                id="leader-select"
                value={leaderId}
                onChange={(e) => handleChangeLeader(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.participantName} ({r.profileType})
                    {r.roleDepartment ? ` — ${r.roleDepartment}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="formation-title-input"
                className="block text-xs font-medium text-slate-500"
              >
                Judul Formasi / Unit
              </label>
              <input
                id="formation-title-input"
                type="text"
                value={formationTitle}
                onChange={(e) => setFormationTitle(e.target.value)}
                placeholder="Contoh: Tim Audit Operasional"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Multi-Select Members */}
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="member-add-select"
                className="text-xs font-semibold text-slate-700"
              >
                Anggota Tim ({selectedMembers.length} terpilih)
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
                    className="text-slate-500 hover:text-rose-600 hover:underline"
                  >
                    Sisakan 1
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Filter nama/unit..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:w-44 shrink-0"
              />
              <select
                id="member-add-select"
                value={pendingMemberId}
                onChange={(e) => setPendingMemberId(e.target.value)}
                disabled={availableMemberCandidates.length === 0}
                className="w-full flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
              >
                {availableMemberCandidates.length === 0 ? (
                  <option value="">Seluruh peserta sudah terpilih</option>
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
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Anggota</span>
              </button>
            </div>

            {/* Clean Selected Members List */}
            {selectedMembers.length === 0 ? (
              <p className="text-xs text-amber-700">
                Pilih minimal 1 anggota lalu klik <strong>Tambah Anggota</strong>.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {selectedMembers.map((member, idx) => {
                  const color = getMemberColor(idx);
                  const tag = `A${idx + 1}`;
                  return (
                    <span
                      key={member.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs"
                    >
                      <span
                        className="inline-flex h-4 min-w-[22px] items-center justify-center rounded px-1 font-mono text-[10px] font-bold text-white"
                        style={{ backgroundColor: color }}
                      >
                        {tag}
                      </span>
                      <button
                        type="button"
                        onClick={() => onViewDetail(member.id)}
                        className="font-medium text-slate-800 hover:text-indigo-700 hover:underline"
                      >
                        {member.participantName}
                      </button>
                      <span className="font-mono text-[11px] text-slate-400">
                        ({member.profileType})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.id)}
                        aria-label={`Hapus ${member.participantName}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Print-Only Header (HALAMAN 1) */}
      {report && (
        <div className="hidden print:flex items-baseline justify-between border-b border-slate-300 pb-2">
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
              DISC Comparison Report · Dynamic Team Compatibility
            </p>
            <h2 className="text-base font-bold text-slate-900">
              {formationTitle || report.formationLabel}
            </h2>
          </div>
          <p className="font-mono text-[11px] font-bold text-slate-900">
            {report.formationLabel} · Kompatibilitas {report.compatibilityScore}%
          </p>
        </div>
      )}

      {!report ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <UserPlus className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2.5 text-sm font-medium text-slate-700">
            Tambahkan minimal 1 Anggota Tim untuk menampilkan perbandingan DISC.
          </p>
        </div>
      ) : (
        <>
          {/* 2. KOMPATIBILITAS, PETA DISC KELOMPOK & BLINDSPOT ALERT (HALAMAN 1) */}
          <section className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white">
            {/* Compact 4-Metric Compatibility Strip */}
            <div className="grid grid-cols-2 divide-y divide-slate-100 border-b border-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-y-0 print:grid-cols-4 print:divide-x print:divide-y-0">
              <div className="px-5 py-4 print:px-3 print:py-2">
                <p className="text-xs text-slate-500 print:text-[9.5px]">Kompatibilitas Tim</p>
                <div className="mt-1 flex items-baseline gap-2 print:mt-0.5">
                  <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 print:text-base">
                    {report.compatibilityScore}%
                  </span>
                  <span
                    className={`truncate text-xs font-semibold print:text-[9.5px] ${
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
              </div>

              <div className="px-5 py-4 print:px-3 print:py-2">
                <p className="text-xs text-slate-500 print:text-[9.5px]">Cakupan Kuadran</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 print:mt-0.5 print:text-base">
                  {report.compatibilityBreakdown.coverageScore}%
                </p>
              </div>

              <div className="px-5 py-4 print:px-3 print:py-2">
                <p className="text-xs text-slate-500 print:text-[9.5px]">Sinergi vs Gesekan</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 print:mt-0.5 print:text-base">
                  {report.compatibilityBreakdown.synergyScore}%
                </p>
              </div>

              <div className="px-5 py-4 print:px-3 print:py-2">
                <p className="text-xs text-slate-500 print:text-[9.5px]">Keselarasan Pimpinan</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 print:mt-0.5 print:text-base">
                  {report.compatibilityBreakdown.alignmentScore}%
                </p>
              </div>
            </div>

            {/* Multi-Dot DiSC Map + Legend + Spread + Blindspot */}
            <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-12 lg:items-center print:grid-cols-12 print:items-start print:gap-4 print:p-3">
              <div className="flex flex-col items-center lg:col-span-5 print:col-span-4">
                <DiscCircumplexChart
                  mode="comparison"
                  comparisonEntries={report.allEntries}
                  onSelectParticipant={onViewDetail}
                  sizeClassName="w-full max-w-[330px] print:max-w-[205px]"
                />
                <p className="mt-2.5 text-center text-[11px] text-slate-500 print:mt-1 print:text-[9px]">
                  Titik hitam = <strong>Pimpinan</strong> · A1..A{report.members.length} ={' '}
                  <strong>Anggota</strong>.
                </p>
              </div>

              <div className="space-y-5 lg:col-span-7 print:col-span-8 print:space-y-2">
                {/* Compact Legend */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 print:text-[9.5px]">
                    Formasi Responden ({report.allEntries.length} orang)
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 print:mt-1 print:grid-cols-2 print:gap-x-3 print:gap-y-0.5">
                    {report.allEntries.map((entry) => (
                      <button
                        key={entry.record.id}
                        type="button"
                        onClick={() => onViewDetail(entry.record.id)}
                        className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 text-left transition-colors hover:text-indigo-700 print:py-0.5"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="inline-flex h-5 min-w-[28px] items-center justify-center rounded px-1 font-mono text-[10px] font-bold text-white shrink-0 print:h-4 print:min-w-[22px] print:text-[8.5px]"
                            style={{ backgroundColor: entry.colorHex }}
                          >
                            {entry.roleTag}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-900 print:whitespace-normal print:overflow-visible print:text-[10px]">
                            {entry.record.participantName}
                          </span>
                        </span>
                        <span className="font-mono text-xs text-slate-500 shrink-0 print:text-[9px]">
                          <strong className="text-slate-900">{entry.record.profileType}</strong> ·{' '}
                          {entry.point.primaryPriority.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Team Spread */}
                <div className="border-t border-slate-100 pt-4 print:pt-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs print:text-[10px]">
                    <span className="font-semibold text-slate-500">Sebaran Tim (Team Spread)</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-800">
                      {report.quadrantSpread
                        .map((q) => `${q.percent}% ${q.shortLabel}`)
                        .join(' · ')}
                    </span>
                  </div>
                  <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1.5 print:h-1.5">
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
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 print:mt-1.5 print:text-[10px] print:leading-snug">
                    {report.compatibilityBreakdown.summary}
                  </p>
                </div>

                {/* Blindspot Alerts */}
                <div className="border-t border-slate-100 pt-4 print:pt-2.5">
                  <p className="text-xs font-semibold text-slate-500 print:text-[10px]">
                    Blindspot Alert
                  </p>
                  {report.blindspotAlerts.length === 0 ? (
                    <div className="mt-2 flex items-start gap-2 text-xs text-emerald-800 print:mt-1 print:text-[10px]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 print:h-3.5 print:w-3.5" />
                      <p>
                        <strong>Seluruh 4 Kuadran Terwakili:</strong> Tidak ada kuadran kosong
                        dalam formasi ini.
                      </p>
                    </div>
                  ) : (
                    <ul className="mt-2 space-y-2 print:mt-1.5 print:space-y-1">
                      {report.blindspotAlerts.map((alert) => (
                        <li
                          key={alert.id}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 print:text-[10px] print:leading-snug"
                        >
                          {alert.severity === 'high' ? (
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 print:h-3.5 print:w-3.5" />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 print:h-3.5 print:w-3.5" />
                          )}
                          <span>
                            <strong className="text-slate-900">{alert.title}:</strong>{' '}
                            {alert.message}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 2B. KOMPARASI FAKTOR KEPEMIMPINAN: 1. MANUSIA · 2. TEKNIS · 3. PROSES */}
          <section className="print-overflow-visible overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="print-avoid-break-after flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2">
              <div>
                <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-[13px]">
                  Komparasi Faktor Kepemimpinan (1. Manusia · 2. Teknis · 3. Proses)
                </h2>
                <p className="text-xs text-slate-500 print:text-[9.5px]">
                  Perbandingan kapasitas kepemimpinan [Pimpinan] dan seluruh {report.members.length}{' '}
                  anggota pada tiga faktor utama kepemimpinan.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums print:text-[9.5px]">
                {report.allEntries.length} Peserta Dibandingkan
              </span>
            </div>

            {/* 3-Factor Team Summary Strip */}
            <div className="print-break-inside-avoid grid grid-cols-1 divide-y divide-slate-100 border-b border-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0 print:grid-cols-3 print:divide-x print:divide-y-0">
              {report.leadershipComparison.factorSummaries.map((factor) => {
                const isTeamStrongest =
                  factor.key === report.leadershipComparison.dominantTeamFactor;
                return (
                  <div
                    key={factor.key}
                    className={`p-5 print:p-2.5 ${isTeamStrongest ? 'bg-slate-50/70' : 'bg-white'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 print:text-[9px]">
                          {factor.order}. Faktor {factor.label} · {factor.basisDimensions}
                        </p>
                        <div className="mt-1 flex items-baseline gap-2 print:mt-0.5">
                          <span
                            className="font-mono text-2xl font-bold tabular-nums print:text-base"
                            style={{ color: factor.colorHex }}
                          >
                            {factor.teamAverage}%
                          </span>
                          <span className="text-[11px] text-slate-500 print:text-[9px]">
                            Rata-rata Tim
                          </span>
                        </div>
                      </div>
                      {isTeamStrongest && (
                        <span
                          className="font-mono text-[10px] font-bold uppercase tracking-wider print:text-[8.5px]"
                          style={{ color: factor.colorHex }}
                        >
                          Unggul
                        </span>
                      )}
                    </div>

                    {/* Team average progress bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 print:mt-1 print:h-1">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${factor.teamAverage}%`,
                          backgroundColor: factor.colorHex,
                        }}
                      />
                    </div>

                    {/* Leader vs Members & Top Holder */}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-[11px] print:mt-1.5 print:pt-1.5 print:text-[9px]">
                      <div>
                        <p className="text-slate-500">Pimpinan</p>
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {factor.leaderScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Rata-rata Anggota</p>
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {factor.membersAverage}%
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 text-[11px] text-slate-600 print:mt-1 print:text-[9px]">
                      <span className="font-semibold text-slate-800">Tertinggi:</span>{' '}
                      <span className="font-mono font-semibold text-slate-700">
                        [{factor.topHolder.roleTag}]
                      </span>{' '}
                      {factor.topHolder.name} (
                      <span className="font-mono font-semibold tabular-nums">
                        {factor.topHolder.score}%
                      </span>
                      )
                    </p>

                    {factor.gapAlert && (
                      <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-amber-800 print:mt-1 print:text-[8.5px] print:leading-tight">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 print:h-3 print:w-3" />
                        <span>{factor.gapAlert}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Full N-Member Leadership Comparison Table */}
            <div className="print-overflow-visible overflow-x-auto">
              <table className="print-table-fit w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 print:text-[8.5px]">
                    <th className="px-6 py-3 print:px-3 print:py-1.5">Anggota &amp; Profil</th>
                    <th className="px-4 py-3 print:px-2 print:py-1.5">1. Manusia (I+S)</th>
                    <th className="px-4 py-3 print:px-2 print:py-1.5">2. Teknis (C+D)</th>
                    <th className="px-4 py-3 print:px-2 print:py-1.5">3. Proses (S+C)</th>
                    <th className="px-6 py-3 print:px-3 print:py-1.5">Faktor Dominan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs print:text-[9.5px]">
                  {report.leadershipComparison.memberRows.map((row) => {
                    const dominantMeta = report.leadershipComparison.factorSummaries.find(
                      (f) => f.key === row.dominantFactorKey
                    );
                    return (
                      <tr
                        key={row.recordId}
                        className={`print-break-inside-avoid transition-colors hover:bg-slate-50/70 ${
                          row.isLeader ? 'bg-slate-50/50' : ''
                        }`}
                      >
                        <td className="px-6 py-3 print:px-3 print:py-1.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="inline-flex shrink-0 items-center justify-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white print:px-1 print:text-[8.5px]"
                              style={{ backgroundColor: row.colorHex }}
                            >
                              {row.roleTag}
                            </span>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onViewDetail(row.recordId)}
                                className="text-left font-semibold text-slate-900 hover:text-indigo-700 hover:underline print:no-underline"
                              >
                                {row.name}
                              </button>
                              <p className="font-mono text-[10.5px] text-slate-500 print:text-[9px]">
                                Tipe {row.profileCode}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* 1. Manusia */}
                        <td className="px-4 py-3 print:px-2 print:py-1.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-slate-100 print:w-12">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${row.manusia}%`,
                                  backgroundColor: '#059669',
                                }}
                              />
                            </div>
                            <span
                              className={`font-mono tabular-nums ${
                                row.dominantFactorKey === 'manusia'
                                  ? 'font-bold text-emerald-700'
                                  : 'font-medium text-slate-700'
                              }`}
                            >
                              {row.manusia}%
                            </span>
                          </div>
                        </td>

                        {/* 2. Teknis */}
                        <td className="px-4 py-3 print:px-2 print:py-1.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-slate-100 print:w-12">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${row.teknis}%`,
                                  backgroundColor: '#4F46E5',
                                }}
                              />
                            </div>
                            <span
                              className={`font-mono tabular-nums ${
                                row.dominantFactorKey === 'teknis'
                                  ? 'font-bold text-indigo-700'
                                  : 'font-medium text-slate-700'
                              }`}
                            >
                              {row.teknis}%
                            </span>
                          </div>
                        </td>

                        {/* 3. Proses */}
                        <td className="px-4 py-3 print:px-2 print:py-1.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-slate-100 print:w-12">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${row.proses}%`,
                                  backgroundColor: '#0284C7',
                                }}
                              />
                            </div>
                            <span
                              className={`font-mono tabular-nums ${
                                row.dominantFactorKey === 'proses'
                                  ? 'font-bold text-sky-700'
                                  : 'font-medium text-slate-700'
                              }`}
                            >
                              {row.proses}%
                            </span>
                          </div>
                        </td>

                        {/* Faktor Dominan */}
                        <td className="px-6 py-3 print:px-3 print:py-1.5">
                          <p
                            className="font-semibold"
                            style={{ color: dominantMeta?.colorHex ?? '#0F172A' }}
                          >
                            {dominantMeta?.order}. {row.dominantFactorLabel}
                          </p>
                          <p className="text-[11px] text-slate-500 print:text-[8.5px]">
                            {row.leadershipStyle}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 2-Column Dynamics Footer */}
            <div className="print-break-inside-avoid grid grid-cols-1 gap-4 border-t border-slate-100 px-6 py-4 text-xs leading-relaxed text-slate-700 sm:grid-cols-2 sm:gap-6 print:grid-cols-2 print:gap-4 print:px-4 print:py-2 print:text-[9.5px] print:leading-snug">
              <div>
                <p className="font-semibold text-slate-900">Dinamika Pimpinan vs. Anggota</p>
                <p className="mt-1 text-slate-600 print:mt-0.5">
                  {report.leadershipComparison.leaderVsTeamNote}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Keseimbangan Faktor Kepemimpinan Tim</p>
                <p className="mt-1 text-slate-600 print:mt-0.5">
                  {report.leadershipComparison.balanceRecommendation}
                </p>
              </div>
            </div>
          </section>

          {/* 3. ANALISIS 6 KONTINUM PERILAKU MULTIANGGOTA (HALAMAN 2–3) */}
          <section className="print-page-break-before rounded-xl border border-slate-200 bg-white">
            <div className="print-avoid-break-after flex flex-col gap-2 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2.5">
              <div>
                <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-sm">
                  6 Kontinum Perilaku Multianggota
                </h2>
                <p className="text-xs text-slate-500 print:text-[10px]">
                  Posisi [Pimpinan] dan seluruh anggota pada 6 spektrum kerja beserta dinamika &amp;
                  strategi taktis.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAllContinua}
                className="no-print text-xs font-semibold text-indigo-700 hover:underline self-start sm:self-auto shrink-0"
              >
                {allContinuaExpanded ? 'Ringkas Semua Analisis' : 'Buka Semua Analisis'}
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {report.continua.map((continuum, cIdx) => {
                const maxLane = Math.max(...continuum.pins.map((p) => p.lane), 0);
                const trackHeightPx = 38 + maxLane * 26;
                const isExpanded = Boolean(expandedContinua[continuum.key]);

                return (
                  <div
                    key={continuum.key}
                    className="print-break-inside-avoid px-6 py-5 print:px-4 print:py-3"
                  >
                    {/* Continuum Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs font-bold text-slate-400 print:text-[10px]">
                          0{cIdx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 print:text-xs">
                          {continuum.title}
                        </h3>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums print:text-[9.5px] ${
                            continuum.spreadWidth >= 42
                              ? 'text-amber-700'
                              : continuum.spreadWidth >= 24
                              ? 'text-indigo-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          · Rentang {continuum.spreadWidth} poin
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleContinuum(continuum.key)}
                        className="no-print inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900"
                      >
                        <span>{isExpanded ? 'Tutup Detail' : 'Analisis & Strategi'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Pole Labels + Multi-Pin Spectrum Track */}
                    <div className="mt-3 print:mt-2">
                      <div className="flex items-baseline justify-between gap-4 text-xs print:text-[10px]">
                        <span>
                          <strong className="text-slate-900">{continuum.leftPole}</strong>{' '}
                          <span className="text-slate-400">({continuum.leftPoleIndo})</span>
                        </span>
                        <span className="text-right">
                          <span className="text-slate-400">({continuum.rightPoleIndo})</span>{' '}
                          <strong className="text-slate-900">{continuum.rightPole}</strong>
                        </span>
                      </div>

                      <div
                        className="relative mt-2 w-full select-none print:mt-1.5"
                        style={{ height: `${trackHeightPx}px` }}
                      >
                        <div className="absolute inset-x-0 top-3 h-1.5 rounded-full bg-slate-200" />
                        <div className="absolute left-1/2 top-1.5 h-4 w-px -translate-x-1/2 bg-slate-400" />
                        <div className="absolute left-1/4 top-2 h-3 w-px -translate-x-1/2 bg-slate-300" />
                        <div className="absolute left-3/4 top-2 h-3 w-px -translate-x-1/2 bg-slate-300" />

                        {continuum.pins.map((pin) => {
                          const topOffset = pin.lane * 26;
                          return (
                            <div
                              key={pin.recordId}
                              style={{
                                left: `${pin.displayPercent}%`,
                                top: `${topOffset}px`,
                              }}
                              className="absolute -translate-x-1/2"
                            >
                              {pin.lane > 0 && (
                                <div
                                  className="pointer-events-none absolute left-1/2 w-px -translate-x-1/2 bg-slate-300"
                                  style={{
                                    top: `${-topOffset + 14}px`,
                                    height: `${topOffset - 12}px`,
                                  }}
                                />
                              )}
                              <button
                                type="button"
                                onClick={() => onViewDetail(pin.recordId)}
                                title={`[${pin.roleTag}] ${pin.name} (${pin.profileCode}) — Skor: ${pin.score}/100`}
                                style={{ backgroundColor: pin.colorHex }}
                                className={`relative inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white ring-2 ring-white transition-transform hover:z-20 hover:scale-110 ${
                                  pin.isLeader ? 'z-10 px-2 text-[11px]' : ''
                                }`}
                              >
                                {pin.roleTag}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Concise 1-line summary when collapsed */}
                    {!isExpanded && (
                      <p className="no-print mt-1 truncate text-xs text-slate-500">
                        {continuum.leaderVsMembersAnalysis}
                      </p>
                    )}

                    {/* Expanded 3-Column Analysis (always printed cleanly in PDF) */}
                    <div
                      className={`${
                        isExpanded ? 'grid' : 'hidden print:grid'
                      } mt-4 grid-cols-1 gap-5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-700 lg:grid-cols-3 print:mt-2.5 print:grid-cols-3 print:gap-3.5 print:pt-2.5 print:text-[10px] print:leading-snug`}
                    >
                      <div>
                        <p className="font-semibold text-slate-900">1. Pimpinan vs. Anggota</p>
                        <p className="mt-1 print:mt-0.5">{continuum.leaderVsMembersAnalysis}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">2. Antaranggota</p>
                        <p className="mt-1 print:mt-0.5">{continuum.peerToPeerAnalysis}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-indigo-900">
                          3. Strategi Manajemen Pimpinan
                        </p>
                        <ol className="mt-1 space-y-1 print:mt-0.5 print:space-y-0.5">
                          {continuum.managementStrategies.map((step, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-1.5">
                              <span className="font-mono font-bold text-indigo-700">
                                {sIdx + 1}.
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

          {/* 4. MATRIKS PEMBAGIAN PERAN TIM & PEMETAAN SELURUH ANGGOTA (HALAMAN 4) */}
          <section className="print-page-break-before print-overflow-visible overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="print-avoid-break-after flex flex-col gap-1 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between print:flex-row print:items-baseline print:justify-between print:px-4 print:py-2">
              <div>
                <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-[13px]">
                  Matriks Pembagian Peran Tim
                </h2>
                <p className="text-xs text-slate-500 print:text-[9.5px]">
                  Pemetaan otomatis pemegang peran utama, pendamping, dan kontributor pendukung
                  untuk seluruh {report.allEntries.length} anggota tim.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-700 print:text-[9.5px] shrink-0">
                {report.memberRoleAssignments.length}/{report.allEntries.length} Terpetakan
              </span>
            </div>

            {/* A. 4 Peran Kunci Tim (Utama · Pendamping · Pendukung Lainnya) */}
            <div className="print-overflow-visible overflow-x-auto">
              <table className="print-table-fit w-full border-collapse text-left text-xs print:text-[9.5px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 print:text-[8.5px]">
                    <th className="px-6 py-2.5 print:w-[22%] print:px-3 print:py-1.5">Peran Kunci</th>
                    <th className="px-4 py-2.5 print:w-[20%] print:px-2 print:py-1.5">
                      Pemegang Peran Utama
                    </th>
                    <th className="px-4 py-2.5 print:w-[25%] print:px-2 print:py-1.5">
                      Pendamping &amp; Pendukung
                    </th>
                    <th className="px-6 py-2.5 print:w-[33%] print:px-3 print:py-1.5">
                      Dasar Rekomendasi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.roleMatrix.map((role) => (
                    <tr key={role.key} className="align-top hover:bg-slate-50/50">
                      <td className="px-6 py-3.5 min-w-[200px] print:min-w-0 print:px-3 print:py-1.5">
                        <p className="font-bold text-slate-900 print:leading-tight">{role.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 print:text-[8.5px] print:leading-tight">
                          {role.subtitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 min-w-[180px] print:min-w-0 print:px-2 print:py-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetail(role.primaryAssignee.recordId)}
                          className="flex items-center gap-2 text-left hover:underline"
                        >
                          <span
                            className="inline-flex h-5 min-w-[26px] items-center justify-center rounded px-1 font-mono text-[10px] font-bold text-white shrink-0 print:h-4 print:min-w-[22px] print:text-[8.5px]"
                            style={{ backgroundColor: role.primaryAssignee.colorHex }}
                          >
                            {role.primaryAssignee.roleTag}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 print:leading-tight">{role.primaryAssignee.name}</p>
                            <p className="font-mono text-[10px] text-slate-500 tabular-nums print:text-[8.5px]">
                              {role.primaryAssignee.profileCode} ·{' '}
                              <strong className="text-emerald-700">
                                {role.primaryAssignee.fitScore}%
                              </strong>
                            </p>
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 min-w-[210px] print:min-w-0 print:px-2 print:py-1.5">
                        <div className="space-y-2 print:space-y-1">
                          {role.secondaryAssignee ? (
                            <button
                              type="button"
                              onClick={() => onViewDetail(role.secondaryAssignee!.recordId)}
                              className="flex items-center gap-2 text-left hover:underline"
                            >
                              <span
                                className="inline-flex h-5 min-w-[26px] items-center justify-center rounded px-1 font-mono text-[10px] font-bold text-white shrink-0 print:h-4 print:min-w-[22px] print:text-[8.5px]"
                                style={{ backgroundColor: role.secondaryAssignee.colorHex }}
                              >
                                {role.secondaryAssignee.roleTag}
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium text-slate-800 print:leading-tight">
                                  {role.secondaryAssignee.name}
                                </p>
                                <p className="font-mono text-[10px] text-slate-400 tabular-nums print:text-[8.5px]">
                                  Pendamping · {role.secondaryAssignee.profileCode} ·{' '}
                                  {role.secondaryAssignee.fitScore}%
                                </p>
                              </div>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}

                          {role.supportingAssignees.length > 0 && (
                            <div className="border-t border-slate-100 pt-1.5 print:pt-1">
                              <p className="text-[10px] font-semibold text-slate-400 print:text-[8px]">
                                Pendukung lainnya ({role.supportingAssignees.length}):
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1 print:mt-0.5">
                                {role.supportingAssignees.map((sup) => (
                                  <button
                                    key={sup.recordId}
                                    type="button"
                                    onClick={() => onViewDetail(sup.recordId)}
                                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50/70 px-1.5 py-0.5 text-[11px] text-slate-700 hover:border-slate-300 hover:text-indigo-700 print:px-1 print:py-0 print:text-[8.5px]"
                                  >
                                    <span
                                      className="inline-flex h-3.5 min-w-[18px] items-center justify-center rounded px-0.5 font-mono text-[9px] font-bold text-white print:text-[7.5px]"
                                      style={{ backgroundColor: sup.colorHex }}
                                    >
                                      {sup.roleTag}
                                    </span>
                                    <span className="font-medium">{sup.name}</span>
                                    <span className="font-mono text-[10px] text-slate-400 tabular-nums print:text-[8px]">
                                      {sup.fitScore}%
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 leading-relaxed min-w-[220px] print:min-w-0 print:px-3 print:py-1.5 print:leading-tight">
                        {role.rationale}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* B. Pemetaan Peran Seluruh Anggota Tim (100% Terpetakan — Semua N Orang) */}
            <div className="border-t border-slate-200">
              <div className="print-avoid-break-after flex items-baseline justify-between gap-2 bg-slate-50/60 px-6 py-3 print:px-4 print:py-1.5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 print:text-[10px]">
                    Pemetaan Peran Seluruh Anggota Tim ({report.memberRoleAssignments.length} Orang)
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500 print:text-[9px]">
                    Rincian peran utama, peran pendukung, dan kontribusi spesifik setiap orang dalam
                    formasi ini agar tidak ada anggota yang terlewat.
                  </p>
                </div>
              </div>

              <div className="print-overflow-visible overflow-x-auto">
                <table className="print-table-fit w-full border-collapse text-left text-xs print:text-[9px]">
                  <thead>
                    <tr className="border-y border-slate-200 bg-white text-[11px] font-semibold uppercase tracking-wider text-slate-500 print:text-[8px]">
                      <th className="px-6 py-2 print:w-[24%] print:px-3 print:py-1">
                        Anggota &amp; Profil
                      </th>
                      <th className="px-4 py-2 print:w-[21%] print:px-2 print:py-1">
                        Peran Utama
                      </th>
                      <th className="px-4 py-2 print:w-[19%] print:px-2 print:py-1">
                        Peran Pendukung
                      </th>
                      <th className="px-6 py-2 print:w-[36%] print:px-3 print:py-1">
                        Kontribusi Spesifik dalam Tim
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.memberRoleAssignments.map((member) => (
                      <tr key={member.recordId} className="align-top hover:bg-slate-50/50">
                        <td className="px-6 py-2.5 min-w-[200px] print:min-w-0 print:px-3 print:py-1">
                          <button
                            type="button"
                            onClick={() => onViewDetail(member.recordId)}
                            className="flex items-start gap-2 text-left hover:underline"
                          >
                            <span
                              className="mt-0.5 inline-flex h-5 min-w-[26px] items-center justify-center rounded px-1 font-mono text-[10px] font-bold text-white shrink-0 print:h-3.5 print:min-w-[20px] print:text-[8px]"
                              style={{ backgroundColor: member.colorHex }}
                            >
                              {member.roleTag}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 print:leading-tight">{member.name}</p>
                              <p className="font-mono text-[10px] text-slate-500 print:text-[8px]">
                                {member.profileCode} · {member.archetype}
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-2.5 min-w-[175px] print:min-w-0 print:px-2 print:py-1">
                          <p className="font-semibold text-slate-900 print:leading-tight">{member.primaryRoleTitle}</p>
                          <p className="mt-0.5 font-mono text-[10px] tabular-nums print:text-[8px]">
                            <span
                              className={
                                member.assignmentTier === 'Peran Utama'
                                  ? 'font-bold text-emerald-700'
                                  : member.assignmentTier === 'Pendamping'
                                  ? 'font-semibold text-indigo-700'
                                  : 'font-medium text-slate-600'
                              }
                            >
                              {member.assignmentTier}
                            </span>
                            <span className="mx-1 text-slate-300">·</span>
                            <span className="font-semibold text-slate-700">
                              {member.primaryFitScore}%
                            </span>
                          </p>
                        </td>
                        <td className="px-4 py-2.5 min-w-[160px] print:min-w-0 print:px-2 print:py-1">
                          <p className="font-medium text-slate-700 print:leading-tight">{member.secondaryRoleTitle}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-400 tabular-nums print:text-[8px]">
                            Kecocokan {member.secondaryFitScore}%
                          </p>
                        </td>
                        <td className="px-6 py-2.5 text-slate-600 leading-relaxed min-w-[230px] print:min-w-0 print:px-3 print:py-1 print:leading-tight">
                          {member.contributionNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* 5. LEMBAR KERJA REFLEKSI TIM (PERINGKAT 1–6) */}
          <section className="print-break-inside-avoid print-overflow-visible rounded-xl border border-slate-200 bg-white">
            <div className="print-avoid-break-after flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between print:px-4 print:py-2">
              <div>
                <h2 className="text-base font-bold tracking-tight text-slate-900 print:text-[13px]">
                  Lembar Kerja Refleksi Tim (Prioritas 1–6)
                </h2>
                <p className="text-xs text-slate-500 print:text-[9.5px]">
                  Urutkan prioritas penyelarasan tim dan catat kesepakatan kerja untuk disimpan ke
                  Cloud, Google Sheets, atau PDF.
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetWorksheetToSuggested}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleSendToSheets}
                  disabled={isSendingSheets}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>{isSendingSheets ? 'Mengirim...' : 'Kirim Sheets'}</span>
                </button>
              </div>
            </div>

            <div className="print-overflow-visible overflow-x-auto">
              <table className="print-table-fit w-full border-collapse text-left text-xs print:text-[9.5px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 print:text-[8.5px]">
                    <th className="w-20 px-4 py-2.5 text-center print:w-9 print:px-2 print:py-1">
                      No
                    </th>
                    <th className="px-3 py-2.5 print:w-[31%] print:px-2 print:py-1">
                      Fokus Prioritas Penyelarasan
                    </th>
                    <th className="w-44 px-3 py-2.5 print:w-[21%] print:px-2 print:py-1">PIC</th>
                    <th className="px-4 py-2.5 print:w-[42%] print:px-2.5 print:py-1">
                      Catatan Kesepakatan Kerja
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {worksheetRows.map((row, idx) => (
                    <tr key={`${row.continuumKey}-${idx}`} className="align-top">
                      <td className="px-4 py-2.5 text-center print:px-2 print:py-1">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono text-xs font-bold text-slate-900 tabular-nums print:text-[9.5px]">
                            {idx + 1}
                          </span>
                          <div className="no-print flex flex-col">
                            <button
                              type="button"
                              onClick={() => handleMoveWorksheetRow(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Naikkan peringkat"
                              className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-25"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveWorksheetRow(idx, 1)}
                              disabled={idx === worksheetRows.length - 1}
                              aria-label="Turunkan peringkat"
                              className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-25"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 min-w-[200px] print:min-w-0 print:px-2 print:py-1">
                        <input
                          type="text"
                          value={row.focusArea}
                          onChange={(e) =>
                            handleUpdateWorksheetRow(idx, { focusArea: e.target.value })
                          }
                          className="no-print w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <p className="hidden print:block font-semibold text-slate-900 print:leading-tight">
                          {row.focusArea}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 print:px-2 print:py-1">
                        <select
                          value={row.ownerTag}
                          onChange={(e) =>
                            handleUpdateWorksheetRow(idx, { ownerTag: e.target.value })
                          }
                          className="no-print w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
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
                        <p className="hidden print:block text-slate-800 print:leading-tight">
                          {row.ownerTag}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 min-w-[240px] print:min-w-0 print:px-2.5 print:py-1">
                        <textarea
                          rows={2}
                          value={row.agreementNote}
                          onChange={(e) =>
                            handleUpdateWorksheetRow(idx, { agreementNote: e.target.value })
                          }
                          placeholder="Tulis kesepakatan kerja tim..."
                          className="no-print w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                        />
                        <p className="hidden print:block text-[9.5px] text-slate-700 whitespace-pre-wrap print:leading-tight">
                          {row.agreementNote || '—'}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="print-break-inside-avoid border-t border-slate-100 px-6 py-4 print:px-4 print:py-2">
              <label
                htmlFor="team-general-notes"
                className="block text-xs font-semibold text-slate-500 print:text-[9.5px]"
              >
                Catatan Kesepakatan Umum Tim
              </label>
              <textarea
                id="team-general-notes"
                rows={2}
                value={generalNotes}
                onChange={(e) => setGeneralNotes(e.target.value)}
                placeholder="Jadwal evaluasi, mekanisme eskalasi, atau komitmen tindak lanjut..."
                className="no-print mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <p className="hidden print:block mt-0.5 text-[9.5px] text-slate-700 whitespace-pre-wrap print:leading-tight">
                {generalNotes.trim() || '—'}
              </p>
            </div>
          </section>

          {/* Print-Only Bottom Creator Footer */}
          <div className="hidden print:flex items-center justify-between border-t border-slate-200 pt-2 text-[9.5px] text-slate-500">
            <span>
              DISC Comparison Report ·{' '}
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
