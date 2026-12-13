import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { UserRole } from '../../types/eduplan';
import { BrandLogo } from '../common/BrandLogo';
import { ForgotPasswordView, RegisterForm } from './AuthSubViews';

type AuthScreen = 'LOGIN' | 'REGISTER' | 'FORGOT_PASSWORD';

export const LoginPage: React.FC = () => {
  const { login, loginDemo, db } = useEduPlan();
  const [screen, setScreen] = useState<AuthScreen>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = login(identifier, password);
    if (!res.ok) {
      setErrorMsg(res.error || 'Gagal masuk ke sistem.');
    }
  };

  const handleQuickDemo = (role: UserRole) => {
    setErrorMsg(null);
    loginDemo(role);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white flex flex-col lg:flex-row">
      {/* Left Architectural Visual Panel (Desktop) */}
      <div className="relative hidden lg:flex lg:w-[50%] flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#101014] p-12">
        {!imgFailed && (
          <img
            src="/src/assets/images/login_backdrop_dark_1797163700032.jpg"
            alt="Ruang pembelajaran digital EduPlan MPI"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/75 to-[#0B0B0F]/45"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo />
          <span className="text-xs font-medium text-[#A1A1AA] font-mono-num">
            TA {db.settings.academicYear} · Semester {db.settings.semester}
          </span>
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <p className="text-xs font-semibold tracking-wider text-[#3B82F6]">
            Education Planning Management Information
          </p>
          <h1 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white text-balance">
            Perencanaan Akademik &amp; Pembelajaran Digital dalam Satu Kendali
          </h1>
          <p className="text-sm xl:text-base text-[#A1A1AA] leading-relaxed">
            Dilengkapi pendaftaran Guru &amp; Siswa berbasis email, persetujuan Admin, kontrol akses berbasis peran (RBAC), serta proteksi percobaan login.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
            <div>
              <p className="font-display text-2xl font-bold text-white font-mono-num">
                {db.classes.length}
              </p>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Kelas Aktif</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-white font-mono-num">
                {db.users.filter((u) => u.role === 'GURU' && u.approvalStatus === 'APPROVED').length}
              </p>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Guru Terverifikasi</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-white font-mono-num">
                {db.users.filter((u) => u.role === 'SISWA' && u.approvalStatus === 'APPROVED').length}
              </p>
              <p className="text-xs text-[#A1A1AA] mt-0.5">Siswa Terverifikasi</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#A1A1AA]">
          {db.settings.schoolName} · Sistem Akademik Terpadu
        </div>
      </div>

      {/* Right Auth Container */}
      <div className="flex flex-1 flex-col justify-center px-6 py-8 sm:px-12 lg:px-14 bg-[#0B0B0F] overflow-y-auto">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-between">
            <BrandLogo />
            <span className="text-xs text-[#A1A1AA] font-mono-num">
              {db.settings.academicYear}
            </span>
          </div>

          {screen === 'REGISTER' && (
            <RegisterForm
              onBackToLogin={() => setScreen('LOGIN')}
              onSuccessToLogin={(regEmail) => {
                setIdentifier(regEmail);
                setErrorMsg(null);
                setScreen('LOGIN');
              }}
            />
          )}

          {screen === 'FORGOT_PASSWORD' && (
            <ForgotPasswordView onBackToLogin={() => setScreen('LOGIN')} />
          )}

          {screen === 'LOGIN' && (
            <>
              <div>
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  Login EduPlan MPI
                </h2>
                <p className="mt-1.5 text-sm text-[#A1A1AA]">
                  Satu halaman login untuk Admin, Guru, dan Siswa. Sistem mengenali role akun Anda secara otomatis.
                </p>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-4 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6"
              >
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-4 py-3 text-xs text-[#EC4899]"
                  >
                    <p>{errorMsg}</p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="login-identifier" className="block text-xs font-medium text-[#A1A1AA]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="email"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-lg bg-[#101014] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#A1A1AA]/50 focus:border-[#3B82F6] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs font-medium text-[#A1A1AA]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setScreen('FORGOT_PASSWORD')}
                      className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
                    >
                      Lupa Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="w-full rounded-lg bg-[#101014] border border-white/10 pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-[#A1A1AA]/50 focus:border-[#3B82F6] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white transition-colors p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] transition-colors cursor-pointer"
                >
                  <span>Login</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="text-[#A1A1AA]">Belum memiliki akun?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setScreen('REGISTER');
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[#EC4899] hover:underline cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Daftar Akun</span>
                  </button>
                </div>
              </form>

              {/* Non-sensitive Demo Quick Login */}
              <div className="rounded-xl bg-[#121218] border border-white/[0.08] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">Akses Uji Coba Cepat (Demo)</p>
                  <span className="text-[11px] text-[#A1A1AA]">Tanpa kredensial sensitif</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('ADMIN')}
                    className="flex items-center justify-center sm:justify-start gap-2.5 rounded-lg bg-[#1C1C24] border border-white/10 px-3 py-2.5 text-left hover:border-[#3B82F6]/60 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#3B82F6] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">Demo Admin</p>
                      <p className="text-[11px] text-[#A1A1AA] truncate">Pengelola</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDemo('GURU')}
                    className="flex items-center justify-center sm:justify-start gap-2.5 rounded-lg bg-[#1C1C24] border border-white/10 px-3 py-2.5 text-left hover:border-[#EC4899]/60 transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4 text-[#EC4899] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">Demo Guru</p>
                      <p className="text-[11px] text-[#A1A1AA] truncate">Pengajar</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDemo('SISWA')}
                    className="flex items-center justify-center sm:justify-start gap-2.5 rounded-lg bg-[#1C1C24] border border-white/10 px-3 py-2.5 text-left hover:border-[#22C55E]/60 transition-colors cursor-pointer"
                  >
                    <GraduationCap className="h-4 w-4 text-[#22C55E] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">Demo Siswa</p>
                      <p className="text-[11px] text-[#A1A1AA] truncate">Pelajar</p>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
