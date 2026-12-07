import { ArrowRight, Calendar, Briefcase, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { DIMENSION_META, DIMENSION_ORDER, LIKERT_SCALE } from '../data/discData';
import type { ParticipantDraft } from '../types/disc';

interface IdentityTabProps {
  draft: ParticipantDraft;
  onChangeDraft: (next: ParticipantDraft) => void;
  onStartTest: () => void;
  answeredCount: number;
}

export function IdentityTab({
  draft,
  onChangeDraft,
  onStartTest,
  answeredCount,
}: IdentityTabProps) {
  const [nameError, setNameError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.participantName.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onStartTest();
  };

  return (
    <div className="space-y-8">
      {/* Section Heading */}
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-medium text-slate-500">
          Tahap 1 dari 3 · Pengenalan Instrumen &amp; Identitas Peserta
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Asesmen Profil Perilaku Kerja DISC
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
          Instrumen ini memetakan kecenderungan perilaku kerja alami Anda pada empat dimensi utama
          (Dominance, Influence, Steadiness, dan Compliance) melalui 32 pernyataan terkalibrasi.
        </p>
      </div>

      {/* Main 2-Column Split: Form + Guide */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Participant Identity Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
        >
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Identitas Peserta</h2>
              <p className="mt-1 text-sm text-slate-500">
                Data ini akan tercantum pada laporan analisis individu dan arsip rekapitulasi.
              </p>
            </div>

            <div className="space-y-5">
              {/* Nama Lengkap */}
              <div>
                <label
                  htmlFor="participant-name"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Nama Lengkap <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="participant-name"
                    type="text"
                    required
                    value={draft.participantName}
                    onChange={(e) => {
                      onChangeDraft({ ...draft, participantName: e.target.value });
                      if (nameError && e.target.value.trim()) setNameError(false);
                    }}
                    placeholder="Contoh: Rina Kartika Sari"
                    className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                      nameError
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
                    }`}
                  />
                </div>
                {nameError && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">
                    Nama lengkap wajib diisi sebelum memulai kuesioner.
                  </p>
                )}
              </div>

              {/* Jabatan / Divisi / Instansi */}
              <div>
                <label
                  htmlFor="role-department"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Jabatan / Divisi / Instansi{' '}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <div className="relative">
                  <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="role-department"
                    type="text"
                    value={draft.roleDepartment}
                    onChange={(e) => onChangeDraft({ ...draft, roleDepartment: e.target.value })}
                    placeholder="Contoh: Supervisor Pemasaran · PT Nusantara Mandiri"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>

              {/* Tanggal Asesmen */}
              <div>
                <label
                  htmlFor="assessment-date"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Tanggal Asesmen
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="assessment-date"
                    type="date"
                    value={draft.assessmentDate}
                    onChange={(e) => onChangeDraft({ ...draft, assessmentDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 font-mono text-sm tabular-nums text-slate-900 transition-colors focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              {answeredCount > 0 ? (
                <>
                  Progres tersimpan di sesi ini:{' '}
                  <span className="font-mono font-semibold tabular-nums text-slate-800">
                    {answeredCount}/32
                  </span>{' '}
                  pernyataan
                </>
              ) : (
                'Estimasi waktu pengerjaan 5–8 menit (32 pernyataan)'
              )}
            </p>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              <span>{answeredCount > 0 ? 'Lanjutkan Tes Sekarang' : 'Mulai Tes Sekarang'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Right: Likert 1-4 Guide & Important Notes */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Panduan Skala Penilaian (1–4)</h2>
              <p className="mt-1 text-sm text-slate-500">
                Pilih satu angka yang paling mencerminkan diri Anda pada setiap pernyataan.
              </p>
            </div>

            <ol className="divide-y divide-slate-100">
              {LIKERT_SCALE.map((item) => (
                <li key={item.value} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {item.value}
                  </span>
                  <span className="text-sm font-medium text-slate-800">{item.label}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">Catatan Pengisian</h3>
            <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-slate-600">
              <li className="flex gap-2.5">
                <span className="font-mono text-xs font-semibold text-slate-400">01.</span>
                <span>Tidak ada jawaban benar atau salah—setiap profil memiliki kekuatan unik.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-xs font-semibold text-slate-400">02.</span>
                <span>
                  Jawab secara spontan sesuai perilaku nyata Anda sehari-hari di lingkungan kerja,
                  bukan kondisi ideal yang diharapkan.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-xs font-semibold text-slate-400">03.</span>
                <span>
                  Seluruh 32 pernyataan wajib diisi agar perhitungan skor dan pemetaan profil akurat.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4-Column DISC Framework Reference Strip */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {DIMENSION_ORDER.map((dim) => {
            const meta = DIMENSION_META[dim];
            return (
              <div key={dim} className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className={`font-mono text-xl font-bold ${meta.textClass}`}>
                      {meta.code}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{meta.name}</span>
                  </div>
                  <span className="text-xs text-slate-500">{meta.indonesianName}</span>
                </div>
                <div className="mt-2.5 h-1 w-10 rounded-full" style={{ backgroundColor: meta.hex }} />
                <p className="mt-3 text-xs leading-relaxed text-slate-600">{meta.shortDesc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
