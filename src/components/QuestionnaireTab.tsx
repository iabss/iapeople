import { AlertCircle, Check, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { DISC_BLOCKS } from '../data/discData';
import type { DiscAnswerMap, ParticipantDraft } from '../types/disc';
import { countCompletedBlocks, formatIndonesianDate } from '../utils/discEngine';

interface QuestionnaireTabProps {
  draft: ParticipantDraft;
  answers: DiscAnswerMap;
  isAdmin: boolean;
  onSelectChoice: (blockId: number, kind: 'most' | 'least', optionIndex: number) => void;
  onQuickSimulate: () => void;
  onClearAnswers: () => void;
  onGoToIdentity: () => void;
  onSubmitAssessment: () => void;
}

type QuestionFilter = 'all' | 'incomplete';

export function QuestionnaireTab({
  draft,
  answers,
  isAdmin,
  onSelectChoice,
  onQuickSimulate,
  onClearAnswers,
  onGoToIdentity,
  onSubmitAssessment,
}: QuestionnaireTabProps) {
  const [filter, setFilter] = useState<QuestionFilter>('all');
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const blockRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const totalBlocks = DISC_BLOCKS.length;
  const completedCount = useMemo(() => countCompletedBlocks(answers), [answers]);
  const incompleteCount = totalBlocks - completedCount;
  const progressPercent = Math.round((completedCount / totalBlocks) * 100);

  const isBlockComplete = (blockId: number) => {
    const ans = answers[blockId];
    return Boolean(ans && ans.most !== null && ans.least !== null && ans.most !== ans.least);
  };

  const visibleBlocks = useMemo(() => {
    if (filter === 'incomplete') {
      return DISC_BLOCKS.filter((b) => !isBlockComplete(b.id));
    }
    return DISC_BLOCKS;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, filter]);

  const handleFinishClick = () => {
    const firstMissing = DISC_BLOCKS.find((b) => !isBlockComplete(b.id));
    if (firstMissing) {
      if (filter !== 'all' && filter !== 'incomplete') {
        setFilter('all');
      }
      setHighlightedId(firstMissing.id);
      requestAnimationFrame(() => {
        const el = blockRefs.current[firstMissing.id];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      setTimeout(() => setHighlightedId(null), 2800);
      return;
    }

    onSubmitAssessment();
  };

  return (
    <div className="space-y-6">
      {/* Identity Reminder if user skipped Tab 1 */}
      {!draft.participantName.trim() && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Nama peserta belum diisi. Anda tetap dapat mengisi kuesioner, namun nama lengkap
              wajib diisi sebelum menyimpan hasil.
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToIdentity}
            className="rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-50 whitespace-nowrap shrink-0"
          >
            Lengkapi Identitas
          </button>
        </div>
      )}

      {/* Top Progress & Controls Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>Peserta: {draft.participantName.trim() || 'Belum diisi'}</span>
              {draft.gender && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{draft.gender}</span>
                </>
              )}
              {draft.roleDepartment.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{draft.roleDepartment.trim()}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatIndonesianDate(draft.assessmentDate)}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Lembar Jawaban DISC — MMI FORM A (24 Kotak)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Filter */}
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua Kotak ({totalBlocks})
              </button>
              <button
                type="button"
                onClick={() => setFilter('incomplete')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === 'incomplete'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Belum Lengkap ({incompleteCount})
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={onQuickSimulate}
                title="Fitur khusus Administrator (tersembunyi untuk pengguna lain)"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                <span>Isi Simulasi Cepat</span>
              </button>
            )}

            {Object.keys(answers).length > 0 && (
              <button
                type="button"
                onClick={onClearAnswers}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Jawaban</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">
              Progres Pengisian:{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {completedCount} / {totalBlocks}
              </span>{' '}
              kotak lengkap (masing-masing 1 M dan 1 L)
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {progressPercent}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full origin-left rounded-full bg-slate-900 transition-transform duration-200"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        </div>

        {/* Compact Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-emerald-600 font-mono text-[11px] font-bold text-white">
              M
            </span>
            <span>
              <strong>Most:</strong> Paling menggambarkan diri saya (pilih 1 per kotak)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-rose-600 font-mono text-[11px] font-bold text-white">
              L
            </span>
            <span>
              <strong>Least:</strong> Paling TIDAK menggambarkan diri saya (pilih 1 per kotak)
            </span>
          </span>
        </div>
      </div>

      {/* 24 MMI FORM A Question Blocks Grid */}
      {visibleBlocks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Seluruh 24 kotak pernyataan telah terisi lengkap
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Anda dapat meninjau ulang pilihan M &amp; L atau langsung menghitung 3 grafik profil DISC
            dan menyimpannya ke dashboard.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Tinjau Semua Kotak
            </button>
            <button
              type="button"
              onClick={handleFinishClick}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Selesai &amp; Simpan ke Dashboard
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {visibleBlocks.map((block) => {
            const ans = answers[block.id] ?? { most: null, least: null };
            const complete = ans.most !== null && ans.least !== null && ans.most !== ans.least;
            const isHighlighted = highlightedId === block.id;

            return (
              <div
                key={block.id}
                ref={(el) => {
                  blockRefs.current[block.id] = el;
                }}
                className={`overflow-hidden rounded-xl border bg-white transition-colors duration-200 ${
                  isHighlighted
                    ? 'border-rose-400 ring-2 ring-rose-500/20'
                    : complete
                    ? 'border-slate-200'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Block Header matching M | Kotak N | L */}
                <div
                  className={`grid grid-cols-[56px_1fr_56px] items-center border-b text-xs font-semibold ${
                    isHighlighted
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : complete
                      ? 'border-slate-100 bg-slate-50/80 text-slate-700'
                      : 'border-slate-100 bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className="py-2.5 text-center font-mono text-emerald-700">M</div>
                  <div className="flex items-center justify-between border-x border-slate-200/70 px-3.5 py-2.5">
                    <span className="font-mono font-bold text-slate-900">
                      Nomor {String(block.id).padStart(2, '0')}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        isHighlighted
                          ? 'text-rose-700'
                          : complete
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {isHighlighted
                        ? ans.most === null && ans.least === null
                          ? 'Pilih 1 M dan 1 L'
                          : ans.most === null
                          ? 'Belum pilih M'
                          : 'Belum pilih L'
                        : complete
                        ? 'Lengkap'
                        : 'Pilih 1 M & 1 L'}
                    </span>
                  </div>
                  <div className="py-2.5 text-center font-mono text-rose-700">L</div>
                </div>

                {/* 4 Statements in the Block */}
                <div className="divide-y divide-slate-100">
                  {block.options.map((option) => {
                    const isMost = ans.most === option.index;
                    const isLeast = ans.least === option.index;

                    return (
                      <div
                        key={option.index}
                        className={`grid grid-cols-[56px_1fr_56px] items-center transition-colors ${
                          isMost
                            ? 'bg-emerald-50/45'
                            : isLeast
                            ? 'bg-rose-50/45'
                            : 'hover:bg-slate-50/60'
                        }`}
                      >
                        {/* M (Most) Button */}
                        <div className="flex items-center justify-center py-2.5">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isMost}
                            aria-label={`Nomor ${block.id} Most: ${option.text}`}
                            title="Pilih sebagai M (Paling Menggambarkan)"
                            onClick={() => onSelectChoice(block.id, 'most', option.index)}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                              isMost
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-emerald-400 hover:text-emerald-700'
                            }`}
                          >
                            {isMost ? <Check className="h-4 w-4 stroke-[2.5]" /> : 'M'}
                          </button>
                        </div>

                        {/* Statement Text */}
                        <div className="border-x border-slate-100 px-3.5 py-3 text-sm leading-snug text-slate-800">
                          {option.text}
                        </div>

                        {/* L (Least) Button */}
                        <div className="flex items-center justify-center py-2.5">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isLeast}
                            aria-label={`Nomor ${block.id} Least: ${option.text}`}
                            title="Pilih sebagai L (Paling Tidak Menggambarkan)"
                            onClick={() => onSelectChoice(block.id, 'least', option.index)}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
                              isLeast
                                ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-rose-400 hover:text-rose-700'
                            }`}
                          >
                            {isLeast ? <Check className="h-4 w-4 stroke-[2.5]" /> : 'L'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Submit Action Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {incompleteCount === 0
              ? 'Seluruh 24 kotak MMI Form A siap diproses'
              : `Masih ada ${incompleteCount} kotak yang belum lengkap`}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {incompleteCount === 0
              ? 'Klik tombol di samping untuk menghitung skor M, L, Change serta 3 Grafik DISC dan menyimpannya.'
              : 'Jika Anda klik simpan sekarang, halaman akan otomatis menggulir ke kotak pertama yang belum lengkap.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleFinishClick}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Selesai &amp; Simpan ke Dashboard</span>
        </button>
      </div>
    </div>
  );
}
