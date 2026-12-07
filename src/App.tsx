import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnalysisTab } from './components/AnalysisTab';
import { DatabaseTab } from './components/DatabaseTab';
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

const NAV_TABS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'identity', label: 'Petunjuk & Identitas' },
  { id: 'questionnaire', label: 'Kuesioner' },
  { id: 'analysis', label: 'Analisis Individu' },
  { id: 'database', label: 'Rekap & Database' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('identity');

  // Permanent storage records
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

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist records whenever changed
  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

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

    setRecords((prev) => [newRecord, ...prev]);
    setActiveRecordId(newRecord.id);

    // Reset draft for next participant
    setDraft({
      participantName: '',
      roleDepartment: '',
      assessmentDate: getTodayIsoDate(),
    });
    setAnswers({});

    const archetype = DISC_PROFILES[profileType].archetype;
    pushToast(
      'success',
      'Hasil asesmen berhasil disimpan',
      `${newRecord.participantName} tercatat dengan profil ${profileType} (${archetype}).`
    );

    switchTab('analysis');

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
  }, [answers, draft, pushToast, switchTab, webhookUrl]);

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
      setRecords((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (activeRecordId === id) {
          setActiveRecordId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
      pushToast(
        'success',
        'Laporan berhasil dihapus',
        target
          ? `Data peserta ${target.participantName} telah dihapus permanen.`
          : 'Data peserta telah dihapus permanen.'
      );
    },
    [activeRecordId, pushToast, records]
  );

  const handleDeleteBulk = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      setRecords((prev) => {
        const next = prev.filter((r) => !idSet.has(r.id));
        if (activeRecordId && idSet.has(activeRecordId)) {
          setActiveRecordId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
      pushToast(
        'success',
        `${ids.length} laporan dihapus permanen`,
        'Statistik dan daftar rekap telah diperbarui otomatis.'
      );
    },
    [activeRecordId, pushToast]
  );

  const handleResetAll = useCallback(() => {
    setRecords([]);
    setActiveRecordId(null);
    pushToast(
      'success',
      'Seluruh database direset',
      'Semua data laporan telah dihapus permanen dari penyimpanan lokal.'
    );
  }, [pushToast]);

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
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 md:flex"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'database' && records.length > 0 && (
                    <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-400">
                      ({records.length})
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white" />
                  )}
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
          <span>Data tersimpan secara lokal di browser Anda · Ekspor CSV UTF-8 tersedia kapan saja</span>
        </div>
      </footer>

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
