// File: src/app/admin/users/page.js
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
  deleteUserByAdmin,
} from '@/actions/adminUserActions';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Loader2,
  Save,
  Search,
  Users,
  ShieldCheck,
  User,
  Mail,
  Phone,
  Calendar,
  Eye,
  EyeOff,
  MessageSquare,
} from 'lucide-react';

function formatGenderLabel(gender) {
  if (!gender) return '-';
  if (gender === 'L') return 'Laki-laki';
  if (gender === 'P') return 'Perempuan';
  return gender;
}

function normalizeGenderValue(gender) {
  if (!gender) return '';
  if (gender === 'L' || gender === 'Laki-laki') return 'Laki-laki';
  if (gender === 'P' || gender === 'Perempuan') return 'Perempuan';
  return gender;
}

function formatDate(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [currentAdminId, setCurrentAdminId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [formData, setFormData] = useState({
    id: null,
    email: '',
    username: '',
    password: '',
    role: 'USER',
    gender: '',
    phoneNumber: '',
  });

  const loadUsers = async () => {
    setLoading(true);
    const res = await getAllUsers();
    if (res.ok) {
      setUsers(res.users || []);
      setCurrentAdminId(res.currentAdminId || null);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchQuery =
        !q ||
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phoneNumber?.toLowerCase().includes(q);
      return matchRole && matchQuery;
    });
  }, [users, searchQuery, roleFilter]);

  const totalAdmin = useMemo(() => users.filter((u) => u.role === 'ADMIN').length, [users]);
  const totalCandidate = useMemo(() => users.filter((u) => u.role === 'USER').length, [users]);

  const openModal = (user = null) => {
    setFormError('');
    setShowPassword(false);
    if (user) {
      setFormData({
        id: user.id,
        email: user.email || '',
        username: user.username || '',
        password: '',
        role: user.role || 'USER',
        gender: normalizeGenderValue(user.gender),
        phoneNumber: user.phoneNumber || '',
      });
    } else {
      setFormData({
        id: null,
        email: '',
        username: '',
        password: '',
        role: 'USER',
        gender: '',
        phoneNumber: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const res = formData.id
      ? await updateUserByAdmin(formData)
      : await createUserByAdmin(formData);

    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || 'Terjadi kesalahan saat menyimpan data pengguna.');
      return;
    }

    setShowModal(false);
    loadUsers();
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget || deleting) return;
    setDeleteError('');
    setDeleting(true);

    const res = await deleteUserByAdmin(deleteTarget.id);
    setDeleting(false);

    if (!res.ok) {
      setDeleteError(res.error || 'Gagal menghapus pengguna.');
      return;
    }

    setDeleteTarget(null);
    loadUsers();
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-blue-600 block mb-1">
            Kelola Akun
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
            Manajemen Pengguna
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Kelola data akun kandidat serta atur peran administrator sistem.
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="w-full sm:w-auto justify-center px-6 py-3 bg-[#141416] hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold rounded-full flex items-center gap-2 transition shadow-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" /> Tambah Pengguna
        </button>
      </header>

      {/* Kartu Ringkasan (Klik untuk filter cepat) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setRoleFilter('ALL')}
          className={`text-left bg-white border rounded-3xl p-5 flex items-center gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition ${
            roleFilter === 'ALL' ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-black/5 hover:border-blue-200'
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
              Total Pengguna
            </span>
            <p className="text-2xl font-bold text-neutral-900">{users.length}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter('USER')}
          className={`text-left bg-white border rounded-3xl p-5 flex items-center gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition ${
            roleFilter === 'USER' ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-black/5 hover:border-blue-200'
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-[#f5f5f7] text-neutral-700 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
              Kandidat (User)
            </span>
            <p className="text-2xl font-bold text-neutral-900">{totalCandidate}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter('ADMIN')}
          className={`text-left bg-white border rounded-3xl p-5 flex items-center gap-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition ${
            roleFilter === 'ADMIN' ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-black/5 hover:border-blue-200'
          }`}
        >
          <div className="w-11 h-11 rounded-2xl bg-[#141416] text-blue-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
              Administrator
            </span>
            <p className="text-2xl font-bold text-neutral-900">{totalAdmin}</p>
          </div>
        </button>
      </div>

      {/* Pencarian & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari username, email, atau nomor telepon..."
            className="w-full bg-white border border-black/5 rounded-full pl-11 pr-4 py-2.5 text-xs sm:text-sm text-neutral-900 focus:outline-none focus:border-blue-500 transition shadow-[0_4px_20px_rgba(0,0,0,0.03)] placeholder:text-neutral-400"
          />
        </div>

        <div className="flex items-center gap-1 bg-white border border-black/5 rounded-full p-1 shrink-0 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          {['ALL', 'USER', 'ADMIN'].map((roleOpt) => (
            <button
              key={roleOpt}
              onClick={() => setRoleFilter(roleOpt)}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                roleFilter === roleOpt
                  ? 'bg-[#141416] text-white shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-[#f5f5f7]'
              }`}
            >
              {roleOpt === 'ALL' ? 'Semua' : roleOpt === 'USER' ? 'Kandidat' : 'Admin'}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Pengguna */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-neutral-400" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white border border-black/5 rounded-3xl p-10 sm:p-14 text-center shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[#f5f5f7] text-neutral-400 flex items-center justify-center mx-auto">
            <Users className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-neutral-600">
            Tidak ada data pengguna yang sesuai.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredUsers.map((u) => {
            const isSelf = u.id === currentAdminId;
            return (
              <div
                key={u.id}
                className="bg-white border border-black/5 rounded-3xl p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)] hover:border-blue-200 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6"
              >
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-neutral-900 break-words">
                      {u.username}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        u.role === 'ADMIN'
                          ? 'bg-[#141416] text-white'
                          : 'bg-[#f5f5f7] text-neutral-600'
                      }`}
                    >
                      {u.role}
                    </span>
                    {isSelf && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700">
                        Akun Anda
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-500">
                    <span className="flex items-center gap-1.5 break-all">
                      <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      {u.email}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      {u.phoneNumber || '-'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      {formatGenderLabel(u.gender)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 rounded-full text-[11px] font-semibold text-blue-700">
                      <MessageSquare className="w-3 h-3" />
                      {u._count?.sessions || 0} Sesi Wawancara
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#f5f5f7] rounded-full text-[11px] font-medium text-neutral-500">
                      <Calendar className="w-3 h-3" />
                      Terdaftar {formatDate(u.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end sm:justify-start gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-neutral-100 shrink-0">
                  <button
                    onClick={() => openModal(u)}
                    className="p-2.5 bg-[#f5f5f7] text-neutral-700 hover:bg-[#141416] hover:text-white rounded-full transition"
                    title="Edit Pengguna"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {!isSelf && (
                    <button
                      onClick={() => { setDeleteError(''); setDeleteTarget(u); }}
                      className="p-2.5 bg-[#f5f5f7] text-rose-600 hover:bg-rose-600 hover:text-white rounded-full transition"
                      title="Hapus Pengguna"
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

      {/* MODAL TAMBAH / EDIT PENGGUNA */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-xl relative shadow-2xl my-auto max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-neutral-100">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-900">
                {formData.id ? 'Edit Data Pengguna' : 'Tambah Pengguna Baru'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-xs font-medium rounded-xl border border-rose-200 text-center">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Alamat Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="nama_anda@gmail.com"
                    className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="nama_anda"
                    className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {formData.id ? 'Password Baru (Opsional)' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required={!formData.id}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={formData.id ? 'Kosongkan jika tidak ingin mengubah' : 'Minimal 6 karakter'}
                    className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 pr-10 text-sm text-neutral-900 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-800 transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Peran (Role)</label>
                  <select
                    value={formData.role}
                    disabled={formData.id === currentAdminId}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm font-semibold text-neutral-900 focus:outline-none transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="USER">USER (Kandidat)</option>
                    <option value="ADMIN">ADMIN (HRD)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Jenis Kelamin</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  >
                    <option value="">Pilih</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">No. Telepon</label>
                  <input
                    type="text"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="081234567890"
                    className="w-full bg-[#f5f5f7] border border-transparent focus:border-blue-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm text-neutral-900 focus:outline-none transition"
                  />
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
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS PENGGUNA */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-black/10 rounded-3xl p-6 sm:p-8 w-full max-w-sm shadow-2xl text-center space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">Hapus Pengguna?</h2>
              <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed">
                Akun <strong className="text-neutral-900">{deleteTarget.username}</strong> beserta seluruh riwayat sesi wawancaranya akan dihapus permanen.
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
                onClick={confirmDeleteUser}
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