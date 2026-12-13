import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { getPasswordStrength } from '../../utils/formatters';

interface PasswordChecklistProps {
  password: string;
}

const PasswordStrengthChecklist: React.FC<PasswordChecklistProps> = ({ password }) => {
  const { checks, score } = getPasswordStrength(password);
  const barColor =
    score <= 2 ? 'bg-[#EC4899]' : score <= 4 ? 'bg-amber-400' : 'bg-[#22C55E]';

  const items = [
    { ok: checks.minLength, label: 'Minimal 12 karakter' },
    { ok: checks.hasUpper, label: 'Huruf besar (A-Z)' },
    { ok: checks.hasLower, label: 'Huruf kecil (a-z)' },
    { ok: checks.hasNumber, label: 'Angka (0-9)' },
    { ok: checks.hasSymbol, label: 'Simbol (!@#$%)' },
  ];

  return (
    <div className="rounded-lg bg-[#101014] border border-white/[0.08] p-3 space-y-2.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#A1A1AA]">Kekuatan Kata Sandi</span>
        <span className="font-mono-num font-semibold text-white">{score}/5</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full transition-all duration-200 ${barColor}`}
          style={{ width: `${(score / 5) * 100}%` }}
        />
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        {items.map((item) => (
          <div
            key={item.label}
            className={`flex items-center gap-1.5 text-[11px] ${
              item.ok ? 'text-[#22C55E]' : 'text-[#A1A1AA]'
            }`}
          >
            {item.ok ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            ) : (
              <XCircle className="h-3 w-3 shrink-0 opacity-60" />
            )}
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ===================== REGISTRASI GURU & SISWA ===================== */
interface RegisterFormProps {
  onSuccessToLogin: (email: string) => void;
  onBackToLogin: () => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onSuccessToLogin, onBackToLogin }) => {
  const { registerAccount } = useEduPlan();

  const [requestedRole, setRequestedRole] = useState<'GURU' | 'SISWA'>('SISWA');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{
    email: string;
    role: 'GURU' | 'SISWA';
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = registerAccount({
      email,
      requestedRole,
      password,
      confirmPassword,
    });
    if (!res.ok || !res.user) {
      setError(res.error || 'Pendaftaran gagal. Periksa kembali email dan password Anda.');
      return;
    }
    setCreatedInfo({
      email: res.user.email,
      role: requestedRole,
    });
  };

  if (createdInfo) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Akun Berhasil Dibuat
          </h2>
          <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
            Pengajuan akun Anda telah dicatat oleh sistem tanpa perlu verifikasi email.
          </p>
        </div>

        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-5">
          <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#22C55E]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Pendaftaran Berhasil</span>
            </div>
            <p className="text-white/90 leading-relaxed">
              Akun Anda berstatus <strong>PENDING</strong> dan menunggu persetujuan Admin sebelum dapat digunakan untuk login ke dashboard.
            </p>
          </div>

          <div className="rounded-lg bg-[#101014] border border-white/[0.08] p-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#A1A1AA]">Email Terdaftar</span>
              <span className="text-white font-medium break-all">{createdInfo.email}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#A1A1AA]">Jenis Akun Diajukan</span>
              <span
                className={`font-semibold ${
                  createdInfo.role === 'GURU' ? 'text-[#EC4899]' : 'text-[#3B82F6]'
                }`}
              >
                {createdInfo.role}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#A1A1AA]">Status Akun</span>
              <span className="text-[#EC4899] font-semibold">PENDING (Menunggu Admin)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSuccessToLogin(createdInfo.email)}
            className="w-full rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 transition-colors cursor-pointer"
          >
            Kembali ke Halaman Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white mb-3 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Halaman Login</span>
        </button>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          Buat Akun EduPlan MPI
        </h2>
        <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
          Pilih jenis akun yang diajukan lalu masukkan email dan password aktif Anda.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2.5 text-xs text-[#EC4899]"
          >
            {error}
          </div>
        )}

        {/* Pilihan Jenis Akun (Pengajuan Role) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#A1A1AA]">
            Pilih Jenis Akun yang Diajukan
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#101014] border border-white/10">
            <button
              type="button"
              onClick={() => setRequestedRole('SISWA')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                requestedRole === 'SISWA'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Siswa
            </button>
            <button
              type="button"
              onClick={() => setRequestedRole('GURU')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                requestedRole === 'GURU'
                  ? 'bg-[#EC4899] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Guru
            </button>
          </div>
          <p className="text-[11px] text-[#A1A1AA]">
            Pilihan ini hanya untuk pengajuan jenis akun. Hak akses dashboard aktif setelah disetujui Admin.
          </p>
        </div>

        {/* 1. Email */}
        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="block text-xs font-medium text-[#A1A1AA]">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-[#A1A1AA]/50 focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        {/* 2. Password */}
        <div className="space-y-1.5">
          <label htmlFor="reg-password" className="block text-xs font-medium text-[#A1A1AA]">
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 12 karakter"
              className="w-full rounded-lg bg-[#101014] border border-white/10 pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-[#A1A1AA]/50 focus:border-[#3B82F6] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {password.length > 0 && <PasswordStrengthChecklist password={password} />}

        {/* 3. Konfirmasi Password */}
        <div className="space-y-1.5">
          <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#A1A1AA]">
            Konfirmasi Password
          </label>
          <div className="relative">
            <input
              id="reg-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password yang sama"
              className="w-full rounded-lg bg-[#101014] border border-white/10 pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-[#A1A1AA]/50 focus:border-[#3B82F6] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((p) => !p)}
              aria-label={showConfirm ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {confirmPassword && confirmPassword !== password && (
            <p className="text-[11px] text-[#EC4899]">Konfirmasi password belum cocok.</p>
          )}
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 transition-colors cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>Buat Akun</span>
        </button>

        <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs">
          <span className="text-[#A1A1AA]">Sudah Punya Akun?</span>
          <button
            type="button"
            onClick={onBackToLogin}
            className="font-semibold text-[#3B82F6] hover:underline cursor-pointer"
          >
            Login
          </button>
        </div>
      </form>
    </div>
  );
};

/* ===================== VERIFIKASI EMAIL ===================== */
interface VerifyEmailViewProps {
  email: string;
  initialToken?: string;
  justRegistered?: boolean;
  onBackToLogin: () => void;
}

export const VerifyEmailView: React.FC<VerifyEmailViewProps> = ({
  email,
  initialToken,
  justRegistered,
  onBackToLogin,
}) => {
  const { db, resendVerificationEmail, verifyEmailWithToken, showToast } = useEduPlan();
  const [activeToken, setActiveToken] = useState(initialToken || '');
  const [error, setError] = useState<string | null>(null);

  const userRecord = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  const isVerified = Boolean(userRecord?.emailVerified);
  const currentToken = userRecord?.verificationToken || activeToken;

  const handleResend = () => {
    setError(null);
    const res = resendVerificationEmail(email);
    if (!res.ok) {
      setError(res.error || 'Gagal mengirim ulang verifikasi.');
      return;
    }
    if (res.token) setActiveToken(res.token);
  };

  const handleCheckStatus = () => {
    setError(null);
    if (isVerified) {
      showToast('Email sudah terverifikasi! Menunggu persetujuan Admin jika belum aktif.', 'success');
    } else {
      setError('Email belum terverifikasi. Silakan buka tautan verifikasi email Anda terlebih dahulu.');
    }
  };

  const handleClickVerificationLink = () => {
    setError(null);
    const res = verifyEmailWithToken(email, currentToken);
    if (!res.ok) {
      setError(res.error || 'Gagal memverifikasi email.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          Verifikasi Email Pengguna
        </h2>
        <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
          Akun baru harus memverifikasi alamat email dan disetujui Admin sebelum dapat masuk ke dashboard.
        </p>
      </div>

      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-5">
        {justRegistered && !isVerified && (
          <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 px-3.5 py-2.5 text-xs text-[#22C55E]">
            Pendaftaran berhasil! Akun berstatus <strong>PENDING</strong>. Silakan verifikasi email Anda untuk melanjutkan proses persetujuan Admin.
          </div>
        )}

        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              isVerified
                ? 'bg-[#22C55E]/10 border-[#22C55E]/30 text-[#22C55E]'
                : 'bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#3B82F6]'
            }`}
          >
            <MailCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">
              {isVerified ? 'Email Berhasil Diverifikasi' : 'Menunggu Verifikasi Email'}
            </p>
            <p className="text-xs text-[#A1A1AA] mt-1 break-all">
              Alamat Email: <span className="text-white font-medium">{email}</span>
            </p>
            {userRecord && (
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Jenis Akun Diajukan:{' '}
                <span className="font-semibold text-[#3B82F6]">
                  {userRecord.requestedRole || userRecord.role}
                </span>
              </p>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2.5 text-xs text-[#EC4899]">
            {error}
          </div>
        )}

        <div className="rounded-lg bg-[#101014] border border-white/[0.08] p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[#A1A1AA]">Status Email</span>
            <span className={isVerified ? 'text-[#22C55E] font-semibold' : 'text-amber-400 font-semibold'}>
              {isVerified ? 'Terverifikasi' : 'Belum Diverifikasi'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#A1A1AA]">Status Persetujuan Admin</span>
            <span
              className={
                userRecord?.approvalStatus === 'APPROVED'
                  ? 'text-[#22C55E] font-semibold'
                  : 'text-[#EC4899] font-semibold'
              }
            >
              {userRecord?.approvalStatus || 'PENDING'}
            </span>
          </div>
        </div>

        {!isVerified ? (
          <>
            <div className="rounded-lg bg-[#3B82F6]/10 border border-[#3B82F6]/25 p-4 space-y-3">
              <p className="text-xs font-semibold text-white">
                Konfirmasi Verifikasi Email
              </p>
              <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                Tekan tombol di bawah untuk memverifikasi alamat email Anda sebelum peninjauan oleh Admin.
              </p>
              <button
                type="button"
                onClick={handleClickVerificationLink}
                className="w-full rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6]/90 transition-colors cursor-pointer"
              >
                Verifikasi Email Sekarang
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleResend}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#101014] px-3.5 py-2 text-xs font-medium text-white hover:border-[#3B82F6]/50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Kirim Ulang Verifikasi</span>
              </button>
              <button
                type="button"
                onClick={handleCheckStatus}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#101014] px-3.5 py-2 text-xs font-medium text-white hover:border-[#22C55E]/50 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Periksa Status</span>
              </button>
            </div>
          </>
        ) : (
          <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/25 p-4 text-xs text-white/90 leading-relaxed">
            Email Anda sudah aktif terverifikasi. Akun saat ini berstatus{' '}
            <strong className="text-white">{userRecord?.approvalStatus}</strong>.{' '}
            {userRecord?.approvalStatus === 'PENDING'
              ? 'Silakan tunggu Administrator menyetujui akun Anda melalui menu Verifikasi Akun sebelum login ke dashboard.'
              : 'Anda sekarang dapat masuk ke dashboard melalui halaman login.'}
          </div>
        )}

        <button
          type="button"
          onClick={onBackToLogin}
          className="w-full rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-white/[0.03] transition-colors cursor-pointer"
        >
          Kembali ke Halaman Login
        </button>
      </div>
    </div>
  );
};

/* ===================== LUPA PASSWORD ===================== */
interface ForgotPasswordViewProps {
  onBackToLogin: () => void;
}

export const ForgotPasswordView: React.FC<ForgotPasswordViewProps> = ({ onBackToLogin }) => {
  const { requestPasswordReset, confirmPasswordReset } = useEduPlan();
  const [step, setStep] = useState<'REQUEST' | 'RESET'>('REQUEST');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = requestPasswordReset(email);
    if (!res.ok || !res.resetToken) {
      setError(res.error || 'Gagal memproses permintaan atur ulang kata sandi.');
      return;
    }
    setResetToken(res.resetToken);
    setStep('RESET');
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = confirmPasswordReset(email, resetToken, newPassword, confirmPassword);
    if (!res.ok) {
      setError(res.error || 'Gagal menyimpan kata sandi baru.');
      return;
    }
    onBackToLogin();
  };

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white mb-3 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Halaman Login</span>
        </button>
        <h2 className="font-display text-2xl font-bold text-white tracking-tight">
          Atur Ulang Kata Sandi
        </h2>
        <p className="mt-1.5 text-xs text-[#A1A1AA] leading-relaxed">
          Masukkan email terdaftar untuk menerima tautan pemulihan dan membuat kata sandi baru minimal 12 karakter.
        </p>
      </div>

      {step === 'REQUEST' ? (
        <form
          onSubmit={handleRequest}
          className="space-y-4 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6"
        >
          {error && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2.5 text-xs text-[#EC4899]">
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-xs font-medium text-[#A1A1AA]">
              Email Terdaftar
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@eduplan.sch.id"
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            <span>Kirim Tautan Atur Ulang</span>
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleConfirm}
          className="space-y-4 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6"
        >
          {error && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2.5 text-xs text-[#EC4899]">
              {error}
            </div>
          )}
          <div className="rounded-lg bg-[#3B82F6]/10 border border-[#3B82F6]/25 p-3.5 text-xs text-white/90">
            Tautan pemulihan aktif untuk <strong>{email}</strong>. Silakan buat kata sandi baru Anda di bawah ini.
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Kata Sandi Baru</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 12 karakter kombinasi kuat"
                className="w-full rounded-lg bg-[#101014] border border-white/10 pl-3.5 pr-10 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <PasswordStrengthChecklist password={newPassword} />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#22C55E] px-4 py-2.5 text-sm font-semibold text-[#0B0B0F] hover:bg-[#22C55E]/90 cursor-pointer"
          >
            Simpan Kata Sandi Baru
          </button>
        </form>
      )}
    </div>
  );
};
