// File: src/app/admin/questions/page.js
'use client';

import { useState, useEffect } from 'react';
import { getAllJobPositions, getQuestionsByJob, createQuestion, updateQuestion, deleteQuestion } from '@/actions/adminActions';
import { Plus, Edit2, Trash2, X, Loader2, Save, ChevronDown, FileQuestion, AlertCircle } from 'lucide-react';

function parseHrdIndicator(fullIndicator = '') {
  const raw = String(fullIndicator || '');
  const stdMatch = raw.match(/\[STANDAR LULUS HRD\](.*?)(?=\[RED FLAG\]|\[PANDUAN PROBING\]|$)/s);
  const rfMatch = raw.match(/\[RED FLAG\](.*?)(?=\[PANDUAN PROBING\]|$)/s);
  const probMatch = raw.match(/\[PANDUAN PROBING\](.*?)$/s);

  if (!stdMatch && !rfMatch && !probMatch) {
    return { standar: raw.trim(), redFlag: '', probing: '', structured: false };
  }

  return {
    standar: stdMatch ? stdMatch[1].trim() : '',
    redFlag: rfMatch ? rfMatch[1].trim() : '',
    probing: probMatch ? probMatch[1].trim() : '',
    structured: true,
  };
}

export default function AdminQuestionsPage() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [questions, setQuestions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [formData, setFormData] = useState({
    id: null,
    questionText: '',
    orderNumber: 1,
  });

  const [indicatorStandar, setIndicatorStandar] = useState('');
  const [indicatorRedFlag, setIndicatorRedFlag] = useState('');
  const [indicatorProbing, setIndicatorProbing] = useState('');

  useEffect(() => {
    async function init() {
      const res = await getAllJobPositions();
      if (res.ok && res.jobs?.length > 0) {
        setJobs(res.jobs);
        setSelectedJobId(res.jobs[0].id.toString());
      }
      setLoading(false);
    }
    init();
  }, []);

  useEffect(() => {
    if (selectedJobId) loadQuestions(selectedJobId);
  }, [selectedJobId]);

  const loadQuestions = async (jobId) => {
    setLoading(true);
    const res = await getQuestionsByJob(jobId);
    if (res.ok) setQuestions(res.questions || []);
    setLoading(false);
  };

  const openModal = (q = null) => {
    setFormError('');
    if (q) {
      setFormData({
        id: q.id,
        questionText: q.questionText,
        orderNumber: q.orderNumber,
      });
      const parsed = parseHrdIndicator(q.hrdIndicator);
      setIndicatorStandar(parsed.standar);
      setIndicatorRedFlag(parsed.redFlag);
      setIndicatorProbing(parsed.probing);
    } else {
      setFormData({ id: null, questionText: '', orderNumber: questions.length + 1 });
      setIndicatorStandar('');
      setIndicatorRedFlag('');
      setIndicatorProbing('');
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const combinedIndicator =
      `[STANDAR LULUS HRD] ${indicatorStandar.trim()}\n` +
      `[RED FLAG] ${indicatorRedFlag.trim()}\n` +
      `[PANDUAN PROBING] ${indicatorProbing.trim()}`;

    const payload = {
      ...formData,
      orderNumber: Number(formData.orderNumber) || 1,
      hrdIndicator: combinedIndicator,
      jobPositionId: selectedJobId,
    };

    const res = formData.id ? await updateQuestion(payload) : await createQuestion(payload);

    setSubmitting(false);
    if (res.error) {
      setFormError(res.error);
      return;
    }

    setShowModal(false);
    loadQuestions(selectedJobId);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleteError('');
    setDeleting(true);

    const res = await deleteQuestion(deleteTarget.id);
    setDeleting(false);

    if (res.error) {
      setDeleteError(res.error);
      return;
    }

    setDeleteTarget(null);
    loadQuestions(selectedJobId);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header & Pilih Posisi */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 pb-5 border-b border-black/5">
        <div className="flex-1 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 block mb-1">
            Bank Soal STAR
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
            Matriks Pertanyaan
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Kelola daftar pertanyaan wawancara dan indikator penilaian HRD untuk setiap posisi.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5 pl-1">
            Pilih Posisi Kerja
          </label>
          <div className="relative">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              disabled={jobs.length === 0}
              className="w-full appearance-none bg-white border border-black/10 rounded-full pl-4 pr-10 py-2.5 text-xs sm:text-sm font-semibold text-neutral-900 focus:outline-none focus:border-blue-500 cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.03)] truncate disabled:opacity-50"
            >
              {jobs.length === 0 ? (
                <option value="">Belum ada posisi</option>
              ) : (
                jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))
              )}
            </select>
            <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
          </div>
        </div>
      </header>

      {/* Toolbar Daftar Soal */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base sm:text-lg font-bold text-neutral-900">Daftar Soal &amp; Indikator</h2>
          <span className="px-3 py-1 rounded-full bg-white border border-black/5 text-xs font-semibold text-neutral-600">
            {questions.length} Soal
          </span>
          {!loading && selectedJobId && questions.length < 5 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Disarankan minimal 5 soal
            </span>
          )}
        </div>

        <button
          onClick={() => openModal()}
          disabled={!selectedJobId}
          className="w-full sm:w-auto justify-center px-5 py-2.5 bg-[#141416] hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-xs sm:text-sm font-semibold rounded-full flex items-center gap-2 transition shadow-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" /> Tambah Soal
        </button>
      </div>

      {/* Daftar Pertanyaan */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-neutral-400" />
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white border border-black/5 rounded-3xl p-10 sm:p-14 text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[#f5f5f7] text-neutral-400 flex items-center justify-center mx-auto">
            <FileQuestion className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-neutral-600">
            Belum ada pertanyaan untuk posisi ini.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const parsed = parseHrdIndicator(q.hrdIndicator);
            return (
              <div
                key={q.id}
                className="bg-white border border-black/5 rounded-3xl p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] hover:border-blue-200 transition flex flex-col md:flex-row gap-4 sm:gap-6"
              >
                {/* Nomor Urut & Tombol Mobile */}
                <div className="flex-none flex items-center justify-between md:block">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-sm sm:text-base">
                    {String(q.orderNumber).padStart(2, '0')}
                  </div>
                  <div className="flex items-center gap-2 md:hidden">
                    <button
                      onClick={() => openModal(q)}
                      className="p-2.5 bg-[#f5f5f7] text-neutral-700 hover:bg-[#141416] hover:text-white rounded-full transition"
                      title="Edit Soal"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { setDeleteError(''); setDeleteTarget(q); }}
                      className="p-2.5 bg-[#f5f5f7] text-rose-600 hover:bg-rose-600 hover:text-white rounded-full transition"
                      title="Hapus Soal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Isi Pertanyaan & 3 Indikator HRD */}
                <div className="flex-1 min-w-0 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                      Pertanyaan Utama
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-neutral-900 leading-relaxed break-words">
                      {q.questionText}
                    </p>
                  </div>

                  {parsed.structured ? (
                    <div className="grid grid-cols-1 gap-2.5">
                      {parsed.standar && (
                        <div className="bg-[#f5f5f7] p-3.5 rounded-2xl">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block mb-1">
                            Standar Lulus HRD
                          </span>
                          <p className="text-xs text-neutral-700 leading-relaxed break-words">{parsed.standar}</p>
                        </div>
                      )}
                      {parsed.redFlag && (
                        <div className="bg-rose-50/60 p-3.5 rounded-2xl border border-rose-100">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block mb-1">
                            Kurang Baik
                          </span>
                          <p className="text-xs text-neutral-700 leading-relaxed break-words">{parsed.redFlag}</p>
                        </div>
                      )}
                      {parsed.probing && (
                        <div className="bg-blue-50/60 p-3.5 rounded-2xl border border-blue-100">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block mb-1">
                            Panduan Probing
                          </span>
                          <p className="text-xs text-neutral-700 leading-relaxed break-words">{parsed.probing}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#f5f5f7] p-3.5 sm:p-4 rounded-2xl">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
                        Indikator Kritis HRD
                      </span>
                      <p className="text-xs text-neutral-700 leading-relaxed whitespace-pre-line break-words">
                        {q.hrdIndicator}
                      </p>
                    </div>
                  )}
                </div>

                {/* Tombol Aksi Desktop */}
                <div className="hidden md:flex items-start gap-2 flex-none">
                  <button
                    onClick={() => openModal(q)}
                    className="p-2.5 bg-[#f5f5f7] text-neutral-700 hover:bg-[#141416] hover:text-white rounded-full transition"
                    title="Edit Soal"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setDeleteError(''); setDeleteTarget(q); }}
                    className="p-2.5 bg-[#f5f5f7] text-rose-600 hover:bg-rose-600 hover:text-white rounded-full transition"
                    title="Hapus Soal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL TAMBAH / EDIT PERTANYAAN */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-3xl relative shadow-2xl my-auto max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-neutral-100">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900">
                {formData.id ? 'Edit Pertanyaan' : 'Tambah Pertanyaan Baru'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-xs font-medium rounded-xl border border-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="w-28 sm:w-32">
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Urutan (No)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.orderNumber}
                  onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm font-bold text-neutral-900 focus:outline-none transition text-center"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Pertanyaan Utama (Dibacakan AI)
                </label>
                <textarea
                  required
                  rows="2"
                  value={formData.questionText}
                  onChange={(e) => setFormData({ ...formData, questionText: e.target.value })}
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-neutral-900 focus:outline-none transition leading-relaxed"
                  placeholder="Contoh: Ceritakan tantangan terbesar Anda saat menyelesaikan proyek penting..."
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Indikator Kritis HRD
                  </label>
                  <p className="text-[11px] text-neutral-400">
                    Panduan evaluasi ini digunakan oleh Sistem AI dan modul penilaian untuk menggali bukti jawaban serta mengevaluasi kompetensi kandidat.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="relative">
                    <span className="absolute top-3 left-3.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      STANDAR LULUS HRD
                    </span>
                    <textarea
                      required
                      rows="2"
                      value={indicatorStandar}
                      onChange={(e) => setIndicatorStandar(e.target.value)}
                      className="w-full bg-[#f5f5f7] border border-transparent focus:border-emerald-400 focus:bg-white rounded-2xl px-4 pt-9 pb-3 text-xs sm:text-sm text-neutral-900 focus:outline-none transition leading-relaxed"
                      placeholder="Jawaban wajib menyebutkan tindakan konkret dan hasil terukur..."
                    />
                  </div>

                  <div className="relative">
                    <span className="absolute top-3 left-3.5 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                      Kurang Baik
                    </span>
                    <textarea
                      required
                      rows="2"
                      value={indicatorRedFlag}
                      onChange={(e) => setIndicatorRedFlag(e.target.value)}
                      className="w-full bg-[#f5f5f7] border border-transparent focus:border-rose-400 focus:bg-white rounded-2xl px-4 pt-9 pb-3 text-xs sm:text-sm text-neutral-900 focus:outline-none transition leading-relaxed"
                      placeholder="Menyalahkan orang lain atau menjawab teoritis tanpa bukti pengalaman..."
                    />
                  </div>

                  <div className="relative">
                    <span className="absolute top-3 left-3.5 text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      PANDUAN PROBING
                    </span>
                    <textarea
                      required
                      rows="2"
                      value={indicatorProbing}
                      onChange={(e) => setIndicatorProbing(e.target.value)}
                      className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-400 focus:bg-white rounded-2xl px-4 pt-9 pb-3 text-xs sm:text-sm text-neutral-900 focus:outline-none transition leading-relaxed"
                      placeholder="Jika jawaban masih umum, tanyakan tindakan spesifik dan dampak akhirnya..."
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row justify-end gap-2.5 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#f5f5f7] hover:bg-neutral-200/70 text-neutral-700 text-sm font-semibold rounded-full transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto justify-center px-7 py-2.5 bg-[#141416] hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-sm font-semibold rounded-full flex items-center gap-2 transition shadow-md"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Simpan Soal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS PERTANYAAN */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm shadow-2xl text-center space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">Hapus Pertanyaan?</h2>
              <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                Pertanyaan urutan <strong className="text-neutral-900">#{deleteTarget.orderNumber}</strong> beserta indikator penilaiannya akan dihapus permanen.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs font-medium rounded-xl border border-rose-200">
                {deleteError}
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-2.5 bg-[#f5f5f7] text-neutral-700 text-sm font-semibold rounded-full hover:bg-neutral-200/70 transition"
              >
                Batal
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 py-2.5 bg-rose-600 text-white text-sm font-semibold rounded-full hover:bg-rose-700 disabled:opacity-50 transition shadow-sm flex items-center justify-center gap-2"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}