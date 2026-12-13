import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { getInitials } from '../../utils/formatters';
import { SectionHeader } from '../common/UIPrimitives';

export const ProfileView: React.FC = () => {
  const { currentUser, db, updateOwnProfile } = useEduPlan();
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!currentUser) return null;

  const myClass = db.classes.find((c) => c.id === currentUser.classId);
  const mySubjects =
    currentUser.role === 'GURU'
      ? Array.from(
          new Set(
            db.teachingAssignments
              .filter((t) => t.teacherId === currentUser.id)
              .map((t) => db.subjects.find((s) => s.id === t.subjectId)?.name)
              .filter(Boolean)
          )
        )
      : Array.from(
          new Set(
            db.teachingAssignments
              .filter((t) => t.classId === currentUser.classId)
              .map((t) => db.subjects.find((s) => s.id === t.subjectId)?.name)
              .filter(Boolean)
          )
        );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError('Nama lengkap dan email wajib diisi.');
      return;
    }
    const res = updateOwnProfile({
      name,
      email,
      phone,
      bio,
      currentPassword: currentPassword || undefined,
      newPassword: newPassword || undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Gagal menyimpan profil.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Profil Pribadi"
        description="Informasi akun, afiliasi kelas atau mata pelajaran, dan pembaruan kata sandi."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Identity Summary Card */}
        <div className="lg:col-span-4 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-5 h-fit">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#3B82F6]/20 border border-[#3B82F6]/30 font-display text-lg font-bold text-[#3B82F6]">
              {getInitials(currentUser.name)}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white truncate">
                {currentUser.name}
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                {currentUser.role === 'GURU' ? 'Guru Pengajar' : 'Siswa Aktif'} · @{currentUser.username}
              </p>
            </div>
          </div>

          <div className="border-t border-white/[0.08] pt-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#A1A1AA]">
                {currentUser.role === 'GURU' ? 'NIP' : 'NIS'}
              </span>
              <span className="font-mono-num text-white font-medium">
                {currentUser.identifier || '-'}
              </span>
            </div>
            {myClass && (
              <div className="flex justify-between gap-2">
                <span className="text-[#A1A1AA]">
                  {currentUser.role === 'GURU' ? 'Wali Kelas' : 'Kelas'}
                </span>
                <span className="text-[#3B82F6] font-semibold">{myClass.name}</span>
              </div>
            )}
            <div>
              <span className="text-[#A1A1AA] block mb-1">
                {currentUser.role === 'GURU' ? 'Mata Pelajaran Diampu' : 'Mata Pelajaran Kelas'}
              </span>
              <p className="text-white leading-relaxed">
                {mySubjects.length > 0 ? mySubjects.join(' · ') : '-'}
              </p>
            </div>
          </div>
        </div>

        {/* Editable Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-white">Perbarui Biodata &amp; Keamanan</h3>

          {error && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2.5 text-xs text-[#EC4899]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs text-[#A1A1AA]">Nama Lengkap</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Nomor Telepon</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs text-[#A1A1AA]">Bio Singkat</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Kata Sandi Saat Ini (Opsional)</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Kata Sandi Baru</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 12 karakter (huruf, angka, simbol)"
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Simpan Profil</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
