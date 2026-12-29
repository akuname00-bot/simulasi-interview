// File: src/app/admin/jobs/page.js
'use client';

import { useState, useEffect, useMemo } from 'react';
import { getAllJobPositions, createJobPosition, updateJobPosition, deleteJobPosition } from '@/actions/adminActions';
import { Plus, Edit2, Trash2, X, Loader2, Save, Briefcase, Search, Tag } from 'lucide-react';

function splitKeywords(keywordsStr = '') {
  return String(keywordsStr || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [formData, setFormData] = useState({ id: null, title: '', description: '', keywords: '' });

  const loadJobs = async () => {
    setLoading(true);
    const res = await getAllJobPositions();
    if (res.ok) setJobs(res.jobs || []);
    setLoading(false);
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (job) =>
        job.title?.toLowerCase().includes(q) ||
        job.description?.toLowerCase().includes(q) ||
        job.keywords?.toLowerCase().includes(q)
    );
  }, [jobs, searchQuery]);

  const openModal = (job = null) => {
    setFormError('');
    if (job) {
      setFormData({
        id: job.id,
        title: job.title,
        description: job.description,
        keywords: job.keywords || '',
      });
    } else {
      setFormData({ id: null, title: '', description: '', keywords: '' });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const res = formData.id
      ? await updateJobPosition(formData)
      : await createJobPosition(formData);

    setSubmitting(false);
    if (res.error) {
      setFormError(res.error);
      return;
    }

    setShowModal(false);
    loadJobs();
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleteError('');
    setDeleting(true);

    const res = await deleteJobPosition(deleteTarget.id);
    setDeleting(false);

    if (res.error) {
      setDeleteError(res.error);
      return;
    }

    setDeleteTarget(null);
    loadJobs();
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 block mb-1">
            Kelola Posisi
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
            Manajemen Jobdesk
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Kelola daftar posisi pekerjaan, deskripsi kualifikasi, dan kata kunci deteksi NLP.
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="w-full sm:w-auto justify-center px-6 py-3 bg-[#141416] hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold rounded-full flex items-center gap-2 transition shadow-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" /> Tambah Posisi Baru
        </button>
      </header>

      {/* Bar Pencarian */}
      <div className="relative">
        <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama posisi, deskripsi, atau kata kunci NLP..."
          className="w-full bg-white border border-black/5 rounded-full pl-11 pr-4 py-3 text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-blue-500 transition shadow-[0_4px_20px_rgba(0,0,0,0.03)] placeholder:text-neutral-400"
        />
      </div>

      {/* Daftar Posisi */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-neutral-400" />
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="bg-white border border-black/5 rounded-3xl p-10 sm:p-14 text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[#f5f5f7] text-neutral-400 flex items-center justify-center mx-auto">
            <Briefcase className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-neutral-600">
            {jobs.length === 0 ? 'Belum ada posisi pekerjaan.' : 'Tidak ada posisi yang sesuai pencarian.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredJobs.map((job) => {
            const isDefaultJob = job.title?.toLowerCase().includes('general');
            const keywordList = splitKeywords(job.keywords);
            return (
              <div
                key={job.id}
                className="bg-white border border-black/5 rounded-3xl p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] hover:border-blue-200 transition flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-6"
              >
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-neutral-900 break-words">
                      {job.title}
                    </h3>
                    <span className="px-3 py-1 bg-[#f5f5f7] rounded-full text-[11px] font-semibold text-neutral-600 whitespace-nowrap">
                      {job._count?.questions || 0} Pertanyaan
                    </span>
                    {isDefaultJob && (
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-[11px] font-semibold whitespace-nowrap">
                        Posisi Default
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed line-clamp-2 break-words">
                    {job.description}
                  </p>

                  {/* Chips Keywords NLP */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400 mr-1">
                      <Tag className="w-3 h-3" /> Keywords:
                    </span>
                    {keywordList.length > 0 ? (
                      keywordList.map((kw, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-medium break-words"
                        >
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-neutral-400 italic">Belum ada keywords</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end sm:justify-start gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-neutral-100 shrink-0">
                  <button
                    onClick={() => openModal(job)}
                    className="p-2.5 bg-[#f5f5f7] text-neutral-700 hover:bg-[#141416] hover:text-white rounded-full transition"
                    title="Edit Posisi"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {!isDefaultJob && (
                    <button
                      onClick={() => { setDeleteError(''); setDeleteTarget(job); }}
                      className="p-2.5 bg-[#f5f5f7] text-rose-600 hover:bg-rose-600 hover:text-white rounded-full transition"
                      title="Hapus Posisi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL TAMBAH / EDIT POSISI */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-2xl relative shadow-2xl my-auto max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-neutral-100">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900">
                {formData.id ? 'Edit Posisi Pekerjaan' : 'Tambah Posisi Baru'}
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

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Nama Posisi Pekerjaan
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-3 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="Contoh: Software Developer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Kata Kunci Deteksi NLP (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-3 text-sm text-neutral-900 focus:outline-none transition"
                  placeholder="Contoh: JavaScript, SQL, REST API, Git, Debugging"
                />
                <p className="text-[11px] text-neutral-400 mt-1.5">
                  Digunakan modul NLP untuk mendeteksi posisi otomatis dari perkenalan diri dan mengukur kepadatan kata kunci.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Deskripsi Singkat / Kualifikasi
                </label>
                <textarea
                  required
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-3 text-sm text-neutral-900 focus:outline-none transition leading-relaxed"
                  placeholder="Jelaskan secara singkat fokus dan kualifikasi posisi ini..."
                />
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
                  Simpan Posisi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS POSISI */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm shadow-2xl text-center space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">Hapus Posisi?</h2>
              <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                Posisi <strong className="text-neutral-900">{deleteTarget.title}</strong> beserta seluruh bank pertanyaannya akan dihapus permanen.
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