import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { ConfirmDialog, SectionHeader } from '../common/UIPrimitives';

export const AdminSettingsView: React.FC = () => {
  const { db, currentUser, updateSettings, updateOwnProfile, resetDemoDatabase } = useEduPlan();

  const [schoolName, setSchoolName] = useState(db.settings.schoolName);
  const [schoolMotto, setSchoolMotto] = useState(db.settings.schoolMotto);
  const [academicYear, setAcademicYear] = useState(db.settings.academicYear);
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(db.settings.semester);
  const [defaultKkm, setDefaultKkm] = useState(db.settings.defaultKkm);
  const [allowLate, setAllowLate] = useState(db.settings.allowLateSubmission);

  // Admin Profile state
  const [adminName, setAdminName] = useState(currentUser?.name || '');
  const [adminEmail, setAdminEmail] = useState(currentUser?.email || '');
  const [adminPhone, setAdminPhone] = useState(currentUser?.phone || '');
  const [adminBio, setAdminBio] = useState(currentUser?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim() || !academicYear.trim()) return;
    updateSettings({
      schoolName: schoolName.trim(),
      schoolMotto: schoolMotto.trim(),
      academicYear: academicYear.trim(),
      semester,
      defaultKkm: Number(defaultKkm),
      allowLateSubmission: allowLate,
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr(null);
    if (!adminName.trim() || !adminEmail.trim()) {
      setProfileErr('Nama dan email administrator wajib diisi.');
      return;
    }
    const res = updateOwnProfile({
      name: adminName,
      email: adminEmail,
      phone: adminPhone,
      bio: adminBio,
      currentPassword: currentPassword || undefined,
      newPassword: newPassword || undefined,
    });
    if (!res.ok) {
      setProfileErr(res.error || 'Gagal memperbarui profil.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Pengaturan Sistem & Profil Admin"
        description="Konfigurasi identitas institusi, parameter akademik, serta kelola profil Administrator."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Pengaturan Aplikasi */}
        <form
          onSubmit={handleSaveSettings}
          className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-white">
            Pengaturan Aplikasi Akademik
          </h2>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Nama Sekolah / Institusi</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Moto Pendidikan</label>
            <input
              type="text"
              value={schoolMotto}
              onChange={(e) => setSchoolMotto(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Tahun Ajaran</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">KKM Default</label>
              <input
                type="number"
                min={50}
                max={100}
                value={defaultKkm}
                onChange={(e) => setDefaultKkm(Number(e.target.value))}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2.5">
            <span className="text-xs text-white">Izinkan siswa mengumpulkan tugas melewati tenggat</span>
            <input
              type="checkbox"
              checked={allowLate}
              onChange={(e) => setAllowLate(e.target.checked)}
              className="h-4 w-4 accent-[#3B82F6] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pt-2 gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#EC4899]/40 px-3.5 py-2 text-xs font-medium text-[#EC4899] hover:bg-[#EC4899]/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Data Demo</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Simpan Pengaturan</span>
            </button>
          </div>
        </form>

        {/* Profil Admin */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-white">Profil Administrator</h2>

          {profileErr && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3 py-2 text-xs text-[#EC4899]">
              {profileErr}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs text-[#A1A1AA]">Nama Lengkap</label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Email</label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Nomor Telepon</label>
              <input
                type="text"
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs text-[#A1A1AA]">Jabatan / Bio</label>
              <input
                type="text"
                value={adminBio}
                onChange={(e) => setAdminBio(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Kata Sandi Saat Ini (Jika Ubah)</label>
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
              <span>Simpan Profil Admin</span>
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Data Demo EduPlan MPI"
        message="Tindakan ini akan mengembalikan seluruh data guru, siswa, materi, tugas, nilai, dan absensi ke data contoh awal. Lanjutkan?"
        confirmLabel="Ya, Reset Data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoDatabase();
          setConfirmReset(false);
        }}
      />
    </div>
  );
};
