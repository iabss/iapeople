import { ArrowRight, Briefcase, Calendar, Check, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  DIMENSION_META,
  DIMENSION_ORDER,
  DISC_EXAMPLE_ITEMS,
} from '../data/discData';
import type { GenderOption, ParticipantDraft } from '../types/disc';

interface IdentityTabProps {
  draft: ParticipantDraft;
  onChangeDraft: (next: ParticipantDraft) => void;
  onStartTest: () => void;
  completedBlockCount: number;
  isAdmin: boolean;
}

export function IdentityTab({
  draft,
  onChangeDraft,
  onStartTest,
  completedBlockCount,
  isAdmin,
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

  const setGender = (gender: GenderOption) => {
    onChangeDraft({ ...draft, gender });
  };

  return (
    <div className="space-y-8">
      {/* Section Heading (Admin Only) */}
      {isAdmin && (
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-medium text-slate-500">
            Tahap 1 dari 3 · MMI FORM A (Person Analysis Response)
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Asesmen Profil Perilaku Kerja DISC
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Instrumen <strong>MMI Form A</strong> terdiri dari 24 kelompok pernyataan (masing-masing 4
            pernyataan) dengan metode pilihan paksa <strong>Most (M)</strong> dan{' '}
            <strong>Least (L)</strong> untuk memetakan profil perilaku Mask (Public Self), Core
            (Private Self), dan Mirror (Perceived Self).
          </p>
        </div>
      )}

      {/* Main 2-Column Split: Form + MMI Form A Guide */}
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
                Data ini akan tercantum pada lembar hasil, 3 grafik DISC, dan arsip rekapitulasi.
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

              {/* Jenis Kelamin (sesuai MMI Form A: PRIA / WANITA) */}
              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-800">
                  Jenis Kelamin <span className="font-normal text-slate-400">(opsional)</span>
                </span>
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Jenis kelamin">
                  {(['Pria', 'Wanita'] as const).map((option) => {
                    const active = draft.gender === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setGender(active ? '' : option)}
                        className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        {active && <Check className="h-4 w-4" />}
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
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
              {completedBlockCount > 0 ? (
                <>
                  Progres tersimpan di sesi ini:{' '}
                  <span className="font-mono font-semibold tabular-nums text-slate-800">
                    {completedBlockCount}/24
                  </span>{' '}
                  kotak lengkap
                </>
              ) : (
                'Estimasi waktu pengerjaan 7–10 menit (24 kotak M & L)'
              )}
            </p>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              <span>
                {completedBlockCount > 0 ? 'Lanjutkan Tes Sekarang' : 'Mulai Tes Sekarang'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Right: MMI Form A Instructions & Official CONTOH */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Perintah Pengisian (MMI FORM A)
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Pilihlah <strong>hanya satu (1) M (Most)</strong> dan{' '}
                <strong>hanya satu (1) L (Least)</strong> di dalam setiap kotak pernyataan:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                <p className="font-mono font-bold text-emerald-800">M · MOST</p>
                <p className="mt-1 leading-relaxed text-emerald-900">
                  Pernyataan yang <strong>PALING</strong> menggambarkan diri Anda.
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3">
                <p className="font-mono font-bold text-rose-800">L · LEAST</p>
                <p className="mt-1 leading-relaxed text-rose-900">
                  Pernyataan yang <strong>PALING TIDAK</strong> menggambarkan diri Anda.
                </p>
              </div>
            </div>

            {/* Official CONTOH Box matching MMI Form A PDF */}
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="grid grid-cols-[44px_1fr_44px] items-center border-b border-slate-200 bg-slate-900 text-center text-xs font-semibold text-white">
                <div className="py-2 font-mono">M</div>
                <div className="border-x border-slate-700 py-2 tracking-wide">CONTOH</div>
                <div className="py-2 font-mono">L</div>
              </div>
              <div className="divide-y divide-slate-100 bg-white text-xs">
                {DISC_EXAMPLE_ITEMS.map((item) => (
                  <div
                    key={item.text}
                    className="grid grid-cols-[44px_1fr_44px] items-center"
                  >
                    <div className="flex items-center justify-center py-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold ${
                          item.isMost
                            ? 'bg-emerald-600 text-white'
                            : 'border border-slate-200 bg-slate-50 text-transparent'
                        }`}
                      >
                        {item.isMost ? '✓' : '·'}
                      </span>
                    </div>
                    <div className="border-x border-slate-100 px-3 py-2 font-medium text-slate-800">
                      {item.text}
                    </div>
                    <div className="flex items-center justify-center py-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold ${
                          item.isLeast
                            ? 'bg-rose-600 text-white'
                            : 'border border-slate-200 bg-slate-50 text-transparent'
                        }`}
                      >
                        {item.isLeast ? '✓' : '·'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2">
                <span className="font-mono font-semibold text-slate-400">01.</span>
                <span>
                  Tidak ada jawaban benar atau salah—pilih sesuai perilaku nyata Anda sehari-hari.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="font-mono font-semibold text-slate-400">02.</span>
                <span>
                  Dalam 1 kotak, pilihan <strong>M</strong> dan <strong>L</strong> tidak boleh
                  berada pada pernyataan yang sama.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="font-mono font-semibold text-slate-400">03.</span>
                <span>
                  Seluruh 24 kotak wajib diisi lengkap agar 3 grafik DISC (Mask, Core, Mirror)
                  terhitung akurat.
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
