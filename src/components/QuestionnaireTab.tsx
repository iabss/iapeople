import { CheckCircle2, RotateCcw, Sparkles, AlertCircle } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { DISC_QUESTIONS, LIKERT_SCALE } from '../data/discData';
import type { ParticipantDraft } from '../types/disc';
import { formatIndonesianDate } from '../utils/discEngine';

interface QuestionnaireTabProps {
  draft: ParticipantDraft;
  answers: Record<number, number>;
  onSelectAnswer: (questionId: number, value: number) => void;
  onQuickSimulate: () => void;
  onClearAnswers: () => void;
  onGoToIdentity: () => void;
  onSubmitAssessment: () => void;
}

type QuestionFilter = 'all' | 'unanswered';

export function QuestionnaireTab({
  draft,
  answers,
  onSelectAnswer,
  onQuickSimulate,
  onClearAnswers,
  onGoToIdentity,
  onSubmitAssessment,
}: QuestionnaireTabProps) {
  const [filter, setFilter] = useState<QuestionFilter>('all');
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const questionRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const totalQuestions = DISC_QUESTIONS.length;
  const answeredCount = useMemo(
    () => DISC_QUESTIONS.filter((q) => typeof answers[q.id] === 'number').length,
    [answers]
  );
  const unansweredCount = totalQuestions - answeredCount;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const visibleQuestions = useMemo(() => {
    if (filter === 'unanswered') {
      return DISC_QUESTIONS.filter((q) => typeof answers[q.id] !== 'number');
    }
    return DISC_QUESTIONS;
  }, [answers, filter]);

  const handleFinishClick = () => {
    const firstMissing = DISC_QUESTIONS.find((q) => typeof answers[q.id] !== 'number');
    if (firstMissing) {
      // Jika sedang di filter yang tidak menampilkan soal, pastikan tampil
      if (filter !== 'all' && filter !== 'unanswered') {
        setFilter('all');
      }
      setHighlightedId(firstMissing.id);
      requestAnimationFrame(() => {
        const el = questionRefs.current[firstMissing.id];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      setTimeout(() => setHighlightedId(null), 2600);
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
              Kuesioner Perilaku DISC (32 Pernyataan)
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
                Semua Soal ({totalQuestions})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unanswered')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === 'unanswered'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Belum Terisi ({unansweredCount})
              </button>
            </div>

            <button
              type="button"
              onClick={onQuickSimulate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Isi Simulasi Cepat</span>
            </button>

            {answeredCount > 0 && (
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
                {answeredCount} / {totalQuestions}
              </span>{' '}
              pernyataan terjawab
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
              className="h-full rounded-full bg-slate-900 transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        </div>

        {/* Compact Scale Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          {LIKERT_SCALE.map((scale) => (
            <span key={scale.value}>
              <strong className="font-mono font-semibold text-slate-800">{scale.value}</strong> ={' '}
              {scale.label}
            </span>
          ))}
        </div>
      </div>

      {/* Question List */}
      {visibleQuestions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Seluruh 32 pernyataan telah terjawab
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Anda dapat meninjau ulang jawaban pada tab Semua Soal atau langsung menyimpan hasil ke
            dashboard analisis.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Tinjau Semua Soal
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
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {visibleQuestions.map((question) => {
            const selected = answers[question.id];
            const isHighlighted = highlightedId === question.id;

            return (
              <div
                key={question.id}
                ref={(el) => {
                  questionRefs.current[question.id] = el;
                }}
                className={`flex flex-col gap-4 p-5 transition-colors duration-200 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 ${
                  isHighlighted ? 'bg-rose-50/75' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start gap-3.5 lg:max-w-2xl">
                  <span
                    className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                      isHighlighted
                        ? 'text-rose-600'
                        : selected
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {String(question.id).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="text-sm font-medium leading-relaxed text-slate-800 sm:text-[15px]">
                      {question.statement}
                    </p>
                    {isHighlighted && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        Mohon pilih salah satu angka (1–4) untuk pernyataan ini.
                      </p>
                    )}
                  </div>
                </div>

                {/* Likert 1-4 Buttons */}
                <div
                  role="radiogroup"
                  aria-label={`Skala pernyataan nomor ${question.id}`}
                  className="grid shrink-0 grid-cols-4 gap-2 sm:w-auto sm:min-w-[260px]"
                >
                  {LIKERT_SCALE.map((option) => {
                    const isSelected = selected === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        title={`${option.value} — ${option.label}`}
                        onClick={() => onSelectAnswer(question.id, option.value)}
                        className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-3 py-2 font-mono text-sm font-semibold tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        <span>{option.value}</span>
                      </button>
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
            {unansweredCount === 0
              ? 'Kuesioner siap diproses'
              : `Masih ada ${unansweredCount} pernyataan yang belum terjawab`}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {unansweredCount === 0
              ? 'Klik tombol di samping untuk menghitung profil DISC dan menyimpannya ke database permanen.'
              : 'Jika Anda klik simpan sekarang, halaman akan otomatis menggulir ke pernyataan kosong pertama.'}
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
