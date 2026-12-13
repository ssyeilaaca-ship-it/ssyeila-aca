import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { UserAccount } from '../../types/eduplan';
import { getPasswordStrength, isValidEmail } from '../../utils/formatters';
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
  StatusLabel,
} from '../common/UIPrimitives';

interface AdminUsersViewProps {
  mode: 'GURU' | 'SISWA';
}

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({ mode }) => {
  const { db, createUser, updateUser, deleteUser } = useEduPlan();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [classId, setClassId] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const isTeacher = mode === 'GURU';
  const title = isTeacher ? 'Manajemen Akun Guru' : 'Manajemen Akun Siswa';
  const description = isTeacher
    ? 'Kelola data tenaga pengajar, NIP, email akun, dan status keaktifan mengajar.'
    : 'Kelola data siswa terdaftar, penempatan kelas, NIS, dan status keaktifan belajar.';

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.users
      .filter((u) => u.role === mode)
      .filter((u) => (classFilter === 'ALL' ? true : u.classId === classFilter))
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.identifier.toLowerCase().includes(q)
        );
      });
  }, [db.users, mode, classFilter, search]);

  const openCreateModal = () => {
    setEditingUser(null);
    setName('');
    setUsername('');
    setEmail('');
    setIdentifier('');
    setClassId(db.classes[0]?.id || '');
    setPhone('');
    setPassword('');
    setIsActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (user: UserAccount) => {
    setEditingUser(user);
    setName(user.name);
    setUsername(user.username);
    setEmail(user.email);
    setIdentifier(user.identifier);
    setClassId(user.classId || db.classes[0]?.id || '');
    setPhone(user.phone || '');
    setPassword('');
    setIsActive(user.isActive);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !username.trim() || !email.trim() || !identifier.trim()) {
      setFormError('Nama, username, email, dan nomor induk wajib diisi.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Format alamat email tidak valid.');
      return;
    }
    if (!editingUser) {
      const strength = getPasswordStrength(password.trim());
      if (!strength.valid) {
        setFormError(strength.error || 'Kata sandi akun baru minimal 12 karakter yang kuat.');
        return;
      }
    }
    if (editingUser && password.trim().length > 0) {
      const strength = getPasswordStrength(password.trim());
      if (!strength.valid) {
        setFormError(strength.error || 'Kata sandi baru minimal 12 karakter yang kuat.');
        return;
      }
    }
    if (!isTeacher && !classId) {
      setFormError('Pilih kelas untuk siswa.');
      return;
    }

    if (editingUser) {
      const res = updateUser(editingUser.id, {
        name,
        username,
        email,
        identifier,
        classId: isTeacher ? undefined : classId,
        phone,
        isActive,
        newPassword: password.trim() || undefined,
      });
      if (!res.ok) {
        setFormError(res.error || 'Gagal memperbarui akun.');
        return;
      }
    } else {
      const res = createUser({
        name,
        username,
        email,
        identifier,
        role: mode,
        classId: isTeacher ? undefined : classId,
        phone,
        password: password.trim(),
        isActive,
      });
      if (!res.ok) {
        setFormError(res.error || 'Gagal membuat akun.');
        return;
      }
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={title}
        description={description}
        action={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah {isTeacher ? 'Guru' : 'Siswa'}</span>
          </button>
        }
      />

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={`Cari nama, email, atau ${isTeacher ? 'NIP' : 'NIS'}...`}
          className="flex-1"
        />
        {!isTeacher && (
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter kelas"
            className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="ALL">Semua Kelas ({db.users.filter((u) => u.role === 'SISWA').length})</option>
            {db.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          title={`Data ${isTeacher ? 'guru' : 'siswa'} tidak ditemukan`}
          description="Coba ubah kata kunci pencarian atau tambahkan data baru."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white"
            >
              Tambah {isTeacher ? 'Guru' : 'Siswa'} Baru
            </button>
          }
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Nama Lengkap</th>
                  <th className="py-3.5 px-4">{isTeacher ? 'NIP' : 'NIS'}</th>
                  <th className="py-3.5 px-4">
                    {isTeacher ? 'Mata Pelajaran Diampu' : 'Kelas'}
                  </th>
                  <th className="py-3.5 px-4">Email &amp; Username</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredUsers.map((u) => {
                  const cls = db.classes.find((c) => c.id === u.classId);
                  const teacherSubjects = isTeacher
                    ? Array.from(
                        new Set(
                          db.teachingAssignments
                            .filter((t) => t.teacherId === u.id)
                            .map((t) => db.subjects.find((s) => s.id === t.subjectId)?.name)
                            .filter(Boolean)
                        )
                      )
                    : [];

                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-5 font-medium text-white">{u.name}</td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA] font-mono-num">
                        {u.identifier || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">
                        {isTeacher
                          ? teacherSubjects.length > 0
                            ? teacherSubjects.join(' · ')
                            : 'Belum ditugaskan'
                          : cls?.name || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">
                        <div>{u.email}</div>
                        <div className="text-[11px] text-[#A1A1AA]/70">@{u.username}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel
                          tone={u.isActive ? 'success' : 'danger'}
                          text={u.isActive ? 'Aktif' : 'Nonaktif'}
                        />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            aria-label={`Edit ${u.name}`}
                            className="rounded-lg border border-white/10 p-2 text-[#A1A1AA] hover:border-[#3B82F6]/50 hover:text-[#3B82F6] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            aria-label={`Hapus ${u.name}`}
                            className="rounded-lg border border-white/10 p-2 text-[#A1A1AA] hover:border-[#EC4899]/50 hover:text-[#EC4899] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingUser
            ? `Edit Data ${isTeacher ? 'Guru' : 'Siswa'}`
            : `Tambah Akun ${isTeacher ? 'Guru' : 'Siswa'}`
        }
        subtitle="Pastikan email dan nomor induk unik dalam sistem."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2.5 text-xs text-[#EC4899]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-[#A1A1AA]">Nama Lengkap</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isTeacher ? 'Contoh: Drs. Ahmad Suryadi' : 'Contoh: Nadia Putri'}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">
                {isTeacher ? 'NIP' : 'NIS'}
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={isTeacher ? '198701012015011001' : '20261099'}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white font-mono-num focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="nama.pengguna"
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="akun@eduplan.sch.id"
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">Nomor Telepon</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812-xxxx-xxxx"
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            {!isTeacher && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-medium text-[#A1A1AA]">Kelas</label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                >
                  {db.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.room})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-[#A1A1AA]">
                {editingUser ? 'Atur Ulang Kata Sandi (Opsional)' : 'Kata Sandi Awal'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  editingUser
                    ? 'Biarkan kosong jika tidak diubah'
                    : 'Minimal 12 karakter (huruf besar, kecil, angka, simbol)'
                }
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2.5">
              <span className="text-xs font-medium text-white">Status Akun Aktif</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#3B82F6] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-[#A1A1AA] hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 cursor-pointer"
            >
              {editingUser ? 'Simpan Perubahan' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Akun Pengguna"
        message={`Apakah Anda yakin ingin menghapus akun "${deleteTarget?.name}"? Tindakan ini akan menghapus keterkaitan data akun secara permanen.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteUser(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
