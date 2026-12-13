import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedDatabase } from '../data/seedData';
import {
  ActivityNotification,
  AppSettings,
  Assignment,
  AttendanceRecord,
  EduPlanDatabase,
  LearningMaterial,
  ScheduleItem,
  SchoolClass,
  SecurityEventLog,
  Subject,
  Submission,
  TeachingAssignment,
  UserAccount,
  UserRole,
} from '../types/eduplan';
import { getPasswordStrength, hashPassword, isValidEmail } from '../utils/formatters';

const STORAGE_KEY = 'eduplan_mpi_db_v1';
const SESSION_KEY = 'eduplan_mpi_session_uid_v1';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface LoginResult {
  ok: boolean;
  error?: string;
  code?: 'UNVERIFIED_EMAIL' | 'PENDING_APPROVAL' | 'RATE_LIMITED' | 'REJECTED' | 'DISABLED';
  pendingEmail?: string;
  lockRemainingSec?: number;
}

export interface RegisterPayload {
  email: string;
  requestedRole: 'GURU' | 'SISWA';
  password: string;
  confirmPassword: string;
}

interface EduPlanContextValue {
  db: EduPlanDatabase;
  currentUser: UserAccount | null;
  toast: ToastMessage | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  clearToast: () => void;
  login: (identifier: string, password: string) => LoginResult;
  loginDemo: (role: UserRole) => void;
  logout: () => void;

  // Self-registration, email verification, password reset & Admin approval
  registerAccount: (payload: RegisterPayload) => { ok: boolean; user?: UserAccount; error?: string };
  resendVerificationEmail: (email: string) => { ok: boolean; token?: string; error?: string };
  verifyEmailWithToken: (email: string, token: string) => { ok: boolean; error?: string };
  requestPasswordReset: (email: string) => { ok: boolean; resetToken?: string; error?: string };
  confirmPasswordReset: (
    email: string,
    token: string,
    newPassword: string,
    confirmPassword: string
  ) => { ok: boolean; error?: string };
  approveUserAccount: (userId: string) => void;
  rejectUserAccount: (userId: string, reason: string) => void;
  toggleUserActiveStatus: (userId: string) => void;

  // Users
  createUser: (
    data: Omit<UserAccount, 'id' | 'createdAt' | 'passwordHash' | 'emailVerified' | 'approvalStatus'> & {
      password: string;
      emailVerified?: boolean;
      approvalStatus?: UserAccount['approvalStatus'];
    }
  ) => { ok: boolean; error?: string };
  updateUser: (
    id: string,
    data: Partial<Omit<UserAccount, 'id' | 'createdAt' | 'role'>> & { newPassword?: string }
  ) => { ok: boolean; error?: string };
  deleteUser: (id: string) => void;
  updateOwnProfile: (data: {
    name: string;
    email: string;
    phone?: string;
    bio?: string;
    newPassword?: string;
    currentPassword?: string;
  }) => { ok: boolean; error?: string };

  // Classes
  createClass: (data: Omit<SchoolClass, 'id'>) => void;
  updateClass: (id: string, data: Partial<SchoolClass>) => void;
  deleteClass: (id: string) => void;

  // Subjects & Teaching Assignments
  createSubject: (data: Omit<Subject, 'id'>) => void;
  updateSubject: (id: string, data: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  createTeachingAssignment: (data: Omit<TeachingAssignment, 'id'>) => { ok: boolean; error?: string };
  deleteTeachingAssignment: (id: string) => void;

  // Schedules
  createSchedule: (data: Omit<ScheduleItem, 'id'>) => void;
  updateSchedule: (id: string, data: Partial<ScheduleItem>) => void;
  deleteSchedule: (id: string) => void;

  // Materials
  createMaterial: (data: Omit<LearningMaterial, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateMaterial: (id: string, data: Partial<LearningMaterial>) => void;
  deleteMaterial: (id: string) => void;

  // Assignments
  createAssignment: (data: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateAssignment: (id: string, data: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;

  // Submissions & Grading
  submitAssignmentAnswer: (data: {
    assignmentId: string;
    studentId: string;
    classId: string;
    textAnswer: string;
    attachment?: Submission['attachment'];
  }) => void;
  gradeSubmission: (submissionId: string, score: number, teacherComment: string) => void;
  toggleSubmissionLock: (submissionId: string) => void;

  // Attendance
  saveAttendanceBatch: (records: Omit<AttendanceRecord, 'id' | 'updatedAt'>[]) => void;

  // Notifications & Settings
  markAllNotificationsRead: () => void;
  updateSettings: (data: Partial<AppSettings>) => void;
  resetDemoDatabase: () => void;
}

const EduPlanContext = createContext<EduPlanContextValue | null>(null);

function loadInitialDB(): EduPlanDatabase {
  const seed = createSeedDatabase();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as EduPlanDatabase;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.classes)) {
        const users = parsed.users.map((u) => {
          const updatedName =
            u.id === 'usr-admin-01' && u.name === 'Dr. Hendra Wijaya, M.Pd.'
              ? "Syeila Fasha Maulidiah Aulia Nida'an Khofia"
              : u.name;
          return {
            ...u,
            name: updatedName,
            emailVerified: u.emailVerified ?? true,
            approvalStatus: u.approvalStatus ?? (u.isActive ? 'APPROVED' : 'DISABLED'),
          };
        });

        const existingIds = new Set(users.map((u) => u.id));
        const missingPending = seed.users.filter(
          (u) => u.approvalStatus === 'PENDING' && !existingIds.has(u.id)
        );

        return {
          ...parsed,
          users: [...users, ...missingPending],
          securityLogs: Array.isArray(parsed.securityLogs) ? parsed.securityLogs : seed.securityLogs,
          loginThrottle: parsed.loginThrottle || {},
        };
      }
    }
  } catch {
    // Fallback to seed
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  } catch {
    // Ignore storage error
  }
  return seed;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeToken(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
  return `${prefix}_${rand}`;
}

export const EduPlanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<EduPlanDatabase>(loadInitialDB);
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota issue
    }
  }, [db]);

  useEffect(() => {
    try {
      if (sessionUserId) {
        localStorage.setItem(SESSION_KEY, sessionUserId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }, [sessionUserId]);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    return (
      db.users.find(
        (u) =>
          u.id === sessionUserId &&
          u.isActive &&
          u.approvalStatus === 'APPROVED'
      ) || null
    );
  }, [db.users, sessionUserId]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = makeId('toast');
    setToast({ id, type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const clearToast = () => setToast(null);

  const pushNotification = (
    draft: Omit<ActivityNotification, 'id' | 'createdAt' | 'readByIds'>
  ): ActivityNotification => ({
    ...draft,
    id: makeId('notif'),
    createdAt: new Date().toISOString(),
    readByIds: [],
  });

  const makeSecurityLog = (
    eventType: SecurityEventLog['eventType'],
    email: string,
    detail: string
  ): SecurityEventLog => ({
    id: makeId('sec'),
    eventType,
    email,
    detail,
    createdAt: new Date().toISOString(),
  });

  const login = (identifier: string, password: string): LoginResult => {
    const query = identifier.trim().toLowerCase();
    if (!query || !password) {
      return { ok: false, error: 'Email/username dan kata sandi wajib diisi.' };
    }

    const now = Date.now();
    const throttle = db.loginThrottle[query];
    if (throttle?.lockedUntil && throttle.lockedUntil > now) {
      const remaining = Math.ceil((throttle.lockedUntil - now) / 1000);
      return {
        ok: false,
        code: 'RATE_LIMITED',
        lockRemainingSec: remaining,
        error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${remaining} detik.`,
      };
    }

    const found = db.users.find(
      (u) => u.email.toLowerCase() === query || u.username.toLowerCase() === query
    );

    const recordFailure = (reason: string) => {
      const prevCount =
        throttle && (!throttle.lockedUntil || throttle.lockedUntil <= now)
          ? throttle.failedCount
          : 0;
      const nextCount = prevCount + 1;
      const isNowLocked = nextCount >= MAX_LOGIN_ATTEMPTS;
      const lockedUntil = isNowLocked ? now + LOCKOUT_MS : undefined;

      const logEntry = makeSecurityLog(
        isNowLocked ? 'RATE_LIMITED' : 'LOGIN_FAILED',
        query,
        isNowLocked
          ? `Akun dikunci sementara 60 detik setelah ${nextCount} percobaan gagal.`
          : reason
      );

      const adminAlert = isNowLocked
        ? pushNotification({
            title: 'Peringatan Keamanan Login',
            message: `Aktivitas percobaan login berulang terdeteksi pada "${query}" (${nextCount}x gagal).`,
            actorId: 'system',
            actorName: 'Sistem Keamanan',
            actorRole: 'ADMIN',
            targetRoles: ['ADMIN'],
            category: 'sistem',
          })
        : null;

      setDb((prev) => ({
        ...prev,
        loginThrottle: {
          ...prev.loginThrottle,
          [query]: { failedCount: nextCount, lockedUntil, lastAttemptAt: now },
        },
        securityLogs: [logEntry, ...prev.securityLogs].slice(0, 100),
        notifications: adminAlert
          ? [adminAlert, ...prev.notifications].slice(0, 60)
          : prev.notifications,
      }));

      return { nextCount, isNowLocked };
    };

    if (!found) {
      const { nextCount, isNowLocked } = recordFailure('Email atau username tidak terdaftar.');
      if (isNowLocked) {
        return {
          ok: false,
          code: 'RATE_LIMITED',
          lockRemainingSec: 60,
          error: 'Terlalu banyak percobaan login gagal. Akses dikunci sementara selama 60 detik.',
        };
      }
      return {
        ok: false,
        error: `Email atau kata sandi tidak sesuai. Sisa percobaan: ${MAX_LOGIN_ATTEMPTS - nextCount}.`,
      };
    }

    if (found.passwordHash !== hashPassword(password)) {
      const { nextCount, isNowLocked } = recordFailure('Kata sandi salah.');
      if (isNowLocked) {
        return {
          ok: false,
          code: 'RATE_LIMITED',
          lockRemainingSec: 60,
          error: 'Terlalu banyak percobaan gagal. Akun dikunci sementara selama 60 detik.',
        };
      }
      return {
        ok: false,
        error: `Kata sandi tidak sesuai. Sisa percobaan: ${MAX_LOGIN_ATTEMPTS - nextCount}.`,
      };
    }

    if (found.approvalStatus === 'PENDING') {
      return {
        ok: false,
        code: 'PENDING_APPROVAL',
        error: 'Akun Anda masih berstatus PENDING dan menunggu persetujuan Admin.',
      };
    }

    if (found.approvalStatus === 'REJECTED') {
      return {
        ok: false,
        code: 'REJECTED',
        error: found.rejectionReason
          ? `Pendaftaran akun ditolak oleh Admin: ${found.rejectionReason}`
          : 'Pendaftaran akun Anda ditolak oleh Admin.',
      };
    }

    if (found.approvalStatus === 'DISABLED' || !found.isActive) {
      return {
        ok: false,
        code: 'DISABLED',
        error: 'Akun ini sedang dinonaktifkan oleh Administrator.',
      };
    }

    // Clear throttle on successful login
    setDb((prev) => {
      const nextThrottle = { ...prev.loginThrottle };
      delete nextThrottle[query];
      return { ...prev, loginThrottle: nextThrottle };
    });

    setSessionUserId(found.id);
    showToast(`Selamat datang kembali, ${found.name}`);
    return { ok: true };
  };

  const loginDemo = (role: UserRole) => {
    const demoUser = db.users.find(
      (u) =>
        u.role === role &&
        u.isActive &&
        u.approvalStatus === 'APPROVED'
    );
    if (!demoUser) {
      showToast('Akun demo untuk peran tersebut tidak tersedia.', 'error');
      return;
    }
    setSessionUserId(demoUser.id);
    showToast(`Masuk sebagai ${demoUser.name} (${role})`);
  };

  const logout = () => {
    setSessionUserId(null);
    showToast('Anda telah keluar dari sesi EduPlan MPI.', 'info');
  };

  const registerAccount: EduPlanContextValue['registerAccount'] = (payload) => {
    // Strictly forbid self-registration as ADMIN
    if (payload.requestedRole !== 'GURU' && payload.requestedRole !== 'SISWA') {
      return { ok: false, error: 'Jenis akun hanya diperbolehkan Guru atau Siswa.' };
    }

    const email = payload.email.trim().toLowerCase();

    if (!isValidEmail(email)) {
      return { ok: false, error: 'Format alamat email tidak valid.' };
    }

    const strength = getPasswordStrength(payload.password);
    if (!strength.valid) {
      return { ok: false, error: strength.error || 'Kata sandi minimal 12 karakter.' };
    }
    if (payload.password !== payload.confirmPassword) {
      return { ok: false, error: 'Konfirmasi kata sandi tidak sama dengan kata sandi.' };
    }

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, error: 'Email tersebut sudah terdaftar. Silakan gunakan email lain atau login.' };
    }

    const localPart = email.split('@')[0] || 'pengguna';
    const baseUsername = localPart.replace(/[^a-z0-9._-]/g, '') || 'user';
    const username = db.users.some((u) => u.username === baseUsername)
      ? `${baseUsername}.${Math.random().toString(36).slice(2, 5)}`
      : baseUsername;

    const derivedName =
      localPart
        .replace(/[._-]+/g, ' ')
        .trim()
        .replace(/\b\w/g, (ch) => ch.toUpperCase()) || email;

    const now = new Date().toISOString();

    const newUser: UserAccount = {
      id: makeId(payload.requestedRole === 'GURU' ? 'usr-guru' : 'usr-siswa'),
      name: derivedName,
      username,
      email,
      passwordHash: hashPassword(payload.password),
      role: payload.requestedRole,
      requestedRole: payload.requestedRole,
      identifier: '',
      emailVerified: true,
      approvalStatus: 'PENDING',
      isActive: false,
      createdAt: now,
    };

    const notif = pushNotification({
      title: 'Pengajuan Akun Baru (PENDING)',
      message: `${email} mengajukan jenis akun ${payload.requestedRole} dan menunggu persetujuan Admin.`,
      actorId: newUser.id,
      actorName: email,
      actorRole: payload.requestedRole,
      targetRoles: ['ADMIN'],
      category: 'sistem',
    });

    const secLog = makeSecurityLog(
      'REGISTER',
      email,
      `Registrasi akun dengan pengajuan peran ${payload.requestedRole} dibuat dengan status PENDING.`
    );

    setDb((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      notifications: [notif, ...prev.notifications].slice(0, 60),
      securityLogs: [secLog, ...prev.securityLogs].slice(0, 100),
    }));

    showToast('Akun berhasil dibuat! Menunggu persetujuan Admin sebelum dapat login.');
    return { ok: true, user: newUser };
  };

  const resendVerificationEmail: EduPlanContextValue['resendVerificationEmail'] = (email) => {
    const emailNorm = email.trim().toLowerCase();
    const target = db.users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!target) {
      return { ok: false, error: 'Email tidak ditemukan dalam sistem.' };
    }
    if (target.emailVerified) {
      return { ok: false, error: 'Email akun ini sudah terverifikasi.' };
    }
    const token = makeToken('verif');
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === target.id ? { ...u, verificationToken: token, verificationSentAt: now } : u
      ),
    }));
    showToast(`Tautan verifikasi baru telah dikirim ke ${target.email}.`, 'info');
    return { ok: true, token };
  };

  const verifyEmailWithToken: EduPlanContextValue['verifyEmailWithToken'] = (email, token) => {
    const emailNorm = email.trim().toLowerCase();
    const target = db.users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!target) {
      return { ok: false, error: 'Akun tidak ditemukan.' };
    }
    if (target.emailVerified) {
      return { ok: true };
    }
    if (!token || target.verificationToken !== token) {
      return { ok: false, error: 'Token verifikasi tidak valid atau sudah kedaluwarsa.' };
    }

    const secLog = makeSecurityLog(
      'VERIFY_EMAIL',
      emailNorm,
      'Email pengguna berhasil diverifikasi. Menunggu persetujuan Admin.'
    );
    const notif = pushNotification({
      title: 'Email Pendaftar Terverifikasi',
      message: `${target.name} (${target.role}) telah memverifikasi email dan siap ditinjau di Verifikasi Akun.`,
      actorId: target.id,
      actorName: target.name,
      actorRole: target.role,
      targetRoles: ['ADMIN'],
      category: 'sistem',
    });

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === target.id
          ? { ...u, emailVerified: true, verificationToken: undefined }
          : u
      ),
      securityLogs: [secLog, ...prev.securityLogs].slice(0, 100),
      notifications: [notif, ...prev.notifications].slice(0, 60),
    }));
    showToast('Email berhasil diverifikasi! Akun kini menunggu persetujuan Admin.');
    return { ok: true };
  };

  const requestPasswordReset: EduPlanContextValue['requestPasswordReset'] = (email) => {
    const emailNorm = email.trim().toLowerCase();
    if (!isValidEmail(emailNorm)) {
      return { ok: false, error: 'Masukkan alamat email yang valid.' };
    }
    const target = db.users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!target) {
      return { ok: false, error: 'Email tidak terdaftar pada sistem EduPlan MPI.' };
    }
    const resetToken = makeToken('rst');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === target.id
          ? { ...u, resetToken, resetTokenExpiresAt: expiresAt }
          : u
      ),
    }));

    showToast(`Tautan pengaturan ulang kata sandi disiapkan untuk ${target.email}.`, 'info');
    return { ok: true, resetToken };
  };

  const confirmPasswordReset: EduPlanContextValue['confirmPasswordReset'] = (
    email,
    token,
    newPassword,
    confirmPassword
  ) => {
    const emailNorm = email.trim().toLowerCase();
    const target = db.users.find((u) => u.email.toLowerCase() === emailNorm);
    if (!target || !target.resetToken || target.resetToken !== token) {
      return { ok: false, error: 'Tautan pengaturan ulang kata sandi tidak valid.' };
    }
    if (
      target.resetTokenExpiresAt &&
      new Date(target.resetTokenExpiresAt).getTime() < Date.now()
    ) {
      return { ok: false, error: 'Tautan atur ulang telah kedaluwarsa. Minta tautan baru.' };
    }
    const strength = getPasswordStrength(newPassword);
    if (!strength.valid) {
      return { ok: false, error: strength.error || 'Kata sandi baru belum memenuhi syarat.' };
    }
    if (newPassword !== confirmPassword) {
      return { ok: false, error: 'Konfirmasi kata sandi tidak cocok.' };
    }

    const secLog = makeSecurityLog(
      'PASSWORD_RESET',
      emailNorm,
      'Pengguna mengatur ulang kata sandi melalui tautan pemulihan.'
    );

    setDb((prev) => {
      const nextThrottle = { ...prev.loginThrottle };
      delete nextThrottle[emailNorm];
      return {
        ...prev,
        users: prev.users.map((u) =>
          u.id === target.id
            ? {
                ...u,
                passwordHash: hashPassword(newPassword),
                resetToken: undefined,
                resetTokenExpiresAt: undefined,
              }
            : u
        ),
        loginThrottle: nextThrottle,
        securityLogs: [secLog, ...prev.securityLogs].slice(0, 100),
      };
    });

    showToast('Kata sandi baru berhasil disimpan. Silakan login kembali.');
    return { ok: true };
  };

  const approveUserAccount = (userId: string) => {
    if (currentUser?.role !== 'ADMIN') {
      showToast('Hanya Admin yang berwenang menyetujui pendaftaran akun.', 'error');
      return;
    }
    const target = db.users.find((u) => u.id === userId);
    if (!target) return;

    const grantedRole: UserRole =
      target.requestedRole === 'GURU' || target.requestedRole === 'SISWA'
        ? target.requestedRole
        : target.role;

    const now = new Date().toISOString();
    const secLog = makeSecurityLog(
      'APPROVAL_CHANGE',
      target.email,
      `Akun ${grantedRole} disetujui oleh Admin (${currentUser.name}).`
    );
    const notif = pushNotification({
      title: 'Akun Disetujui Admin',
      message: `Selamat, akun ${target.email} telah disetujui sebagai ${grantedRole} dan sekarang aktif digunakan.`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      actorRole: 'ADMIN',
      targetRoles: [grantedRole],
      targetUserId: target.id,
      category: 'sistem',
    });

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              role: grantedRole,
              approvalStatus: 'APPROVED',
              isActive: true,
              rejectionReason: undefined,
              approvedBy: currentUser.id,
              approvedAt: now,
            }
          : u
      ),
      securityLogs: [secLog, ...prev.securityLogs].slice(0, 100),
      notifications: [notif, ...prev.notifications].slice(0, 60),
    }));
    showToast(`Akun ${target.email} (${grantedRole}) telah disetujui dan diaktifkan.`);
  };

  const rejectUserAccount = (userId: string, reason: string) => {
    if (currentUser?.role !== 'ADMIN') {
      showToast('Hanya Admin yang berwenang menolak pendaftaran akun.', 'error');
      return;
    }
    const target = db.users.find((u) => u.id === userId);
    if (!target) return;

    const secLog = makeSecurityLog(
      'APPROVAL_CHANGE',
      target.email,
      `Pendaftaran ditolak oleh Admin: ${reason.trim() || 'Tidak memenuhi verifikasi data'}`
    );

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              approvalStatus: 'REJECTED',
              isActive: false,
              rejectionReason: reason.trim() || 'Data identitas tidak sesuai ketentuan sekolah.',
            }
          : u
      ),
      securityLogs: [secLog, ...prev.securityLogs].slice(0, 100),
    }));
    showToast(`Pendaftaran ${target.name} ditolak.`, 'info');
  };

  const toggleUserActiveStatus = (userId: string) => {
    if (currentUser?.role !== 'ADMIN') {
      showToast('Hanya Admin yang dapat mengubah status aktif akun.', 'error');
      return;
    }
    const target = db.users.find((u) => u.id === userId);
    if (!target || target.id === currentUser.id) return;

    const nextActive = !target.isActive;
    const nextApproval = nextActive ? 'APPROVED' : 'DISABLED';

    const secLog = makeSecurityLog(
      'APPROVAL_CHANGE',
      target.email,
      `Admin ${nextActive ? 'mengaktifkan kembali' : 'menonaktifkan'} akun.`
    );

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? { ...u, isActive: nextActive, approvalStatus: nextApproval }
          : u
      ),
      securityLogs: [secLog, ...prev.securityLogs].slice(0, 100),
    }));
    showToast(
      `Akun ${target.name} telah ${nextActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
      'info'
    );
  };

  const createUser: EduPlanContextValue['createUser'] = (data) => {
    if (currentUser?.role !== 'ADMIN') {
      return { ok: false, error: 'Hanya Admin yang dapat membuat akun dari panel manajemen.' };
    }
    const emailNorm = data.email.trim().toLowerCase();
    const userNorm = data.username.trim().toLowerCase();
    if (
      db.users.some(
        (u) => u.email.toLowerCase() === emailNorm || u.username.toLowerCase() === userNorm
      )
    ) {
      return { ok: false, error: 'Email atau username sudah digunakan oleh akun lain.' };
    }
    const newUser: UserAccount = {
      id: makeId(
        data.role === 'GURU' ? 'usr-guru' : data.role === 'SISWA' ? 'usr-siswa' : 'usr-adm'
      ),
      name: data.name.trim(),
      username: userNorm,
      email: emailNorm,
      passwordHash: hashPassword(data.password),
      role: data.role,
      identifier: data.identifier.trim(),
      classId: data.classId,
      subjectInterests: data.subjectInterests?.trim(),
      phone: data.phone?.trim(),
      bio: data.bio?.trim(),
      emailVerified: data.emailVerified ?? true,
      approvalStatus: data.approvalStatus ?? (data.isActive ? 'APPROVED' : 'DISABLED'),
      isActive: data.isActive,
      createdAt: new Date().toISOString(),
    };

    const notif = pushNotification({
      title: `Akun ${data.role === 'GURU' ? 'Guru' : 'Siswa'} Ditambahkan`,
      message: `${currentUser.name} menambahkan akun ${newUser.name}.`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      actorRole: currentUser.role,
      targetRoles: ['ADMIN'],
      category: 'sistem',
    });

    setDb((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      notifications: [notif, ...prev.notifications].slice(0, 60),
    }));
    showToast(`Akun ${newUser.name} berhasil ditambahkan.`);
    return { ok: true };
  };

  const updateUser: EduPlanContextValue['updateUser'] = (id, data) => {
    const emailNorm = data.email?.trim().toLowerCase();
    const userNorm = data.username?.trim().toLowerCase();
    if (
      db.users.some(
        (u) =>
          u.id !== id &&
          ((emailNorm && u.email.toLowerCase() === emailNorm) ||
            (userNorm && u.username.toLowerCase() === userNorm))
      )
    ) {
      return { ok: false, error: 'Email atau username sudah dipakai oleh pengguna lain.' };
    }

    // Prevent non-admin from escalating privileges or modifying approval status
    const safeUpdates =
      currentUser?.role === 'ADMIN'
        ? data
        : {
            name: data.name,
            email: data.email,
            phone: data.phone,
            bio: data.bio,
            newPassword: data.newPassword,
          };

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id !== id) return u;
        const { newPassword, ...rest } = safeUpdates;
        return {
          ...u,
          ...rest,
          email: emailNorm || u.email,
          username: userNorm || u.username,
          passwordHash:
            newPassword && getPasswordStrength(newPassword.trim()).valid
              ? hashPassword(newPassword.trim())
              : u.passwordHash,
        };
      }),
    }));
    showToast('Data pengguna berhasil diperbarui.');
    return { ok: true };
  };

  const deleteUser = (id: string) => {
    if (currentUser?.role !== 'ADMIN') {
      showToast('Akses ditolak.', 'error');
      return;
    }
    if (id === currentUser?.id) {
      showToast('Tidak dapat menghapus akun yang sedang aktif.', 'error');
      return;
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== id),
      teachingAssignments: prev.teachingAssignments.filter((t) => t.teacherId !== id),
      schedules: prev.schedules.filter((s) => s.teacherId !== id),
      submissions: prev.submissions.filter((s) => s.studentId !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
    }));
    showToast('Akun pengguna berhasil dihapus.');
  };

  const updateOwnProfile: EduPlanContextValue['updateOwnProfile'] = (data) => {
    if (!currentUser) return { ok: false, error: 'Sesi tidak ditemukan.' };
    if (data.newPassword) {
      if (!data.currentPassword || hashPassword(data.currentPassword) !== currentUser.passwordHash) {
        return { ok: false, error: 'Kata sandi saat ini tidak sesuai.' };
      }
      const strength = getPasswordStrength(data.newPassword);
      if (!strength.valid) {
        return {
          ok: false,
          error: strength.error || 'Kata sandi baru minimal 12 karakter yang kuat.',
        };
      }
    }
    return updateUser(currentUser.id, {
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone?.trim(),
      bio: data.bio?.trim(),
      newPassword: data.newPassword,
    });
  };

  const createClass = (data: Omit<SchoolClass, 'id'>) => {
    const created: SchoolClass = { ...data, id: makeId('cls') };
    setDb((prev) => ({ ...prev, classes: [...prev.classes, created] }));
    showToast(`Kelas ${created.name} berhasil ditambahkan.`);
  };

  const updateClass = (id: string, data: Partial<SchoolClass>) => {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === id ? { ...c, ...data } : c)),
    }));
    showToast('Data kelas berhasil diperbarui.');
  };

  const deleteClass = (id: string) => {
    setDb((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== id),
      teachingAssignments: prev.teachingAssignments.filter((t) => t.classId !== id),
      schedules: prev.schedules.filter((s) => s.classId !== id),
    }));
    showToast('Kelas berhasil dihapus.');
  };

  const createSubject = (data: Omit<Subject, 'id'>) => {
    const created: Subject = { ...data, id: makeId('sub') };
    setDb((prev) => ({ ...prev, subjects: [...prev.subjects, created] }));
    showToast(`Mata pelajaran ${created.name} berhasil ditambahkan.`);
  };

  const updateSubject = (id: string, data: Partial<Subject>) => {
    setDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...data } : s)),
    }));
    showToast('Mata pelajaran berhasil diperbarui.');
  };

  const deleteSubject = (id: string) => {
    setDb((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id),
      teachingAssignments: prev.teachingAssignments.filter((t) => t.subjectId !== id),
      schedules: prev.schedules.filter((s) => s.subjectId !== id),
    }));
    showToast('Mata pelajaran berhasil dihapus.');
  };

  const createTeachingAssignment: EduPlanContextValue['createTeachingAssignment'] = (data) => {
    const exists = db.teachingAssignments.some(
      (t) =>
        t.teacherId === data.teacherId &&
        t.subjectId === data.subjectId &&
        t.classId === data.classId
    );
    if (exists) {
      return {
        ok: false,
        error: 'Pembagian guru, mata pelajaran, dan kelas tersebut sudah terdaftar.',
      };
    }
    const created: TeachingAssignment = { ...data, id: makeId('ta') };
    setDb((prev) => ({ ...prev, teachingAssignments: [...prev.teachingAssignments, created] }));
    showToast('Pembagian pengajar berhasil disimpan.');
    return { ok: true };
  };

  const deleteTeachingAssignment = (id: string) => {
    setDb((prev) => ({
      ...prev,
      teachingAssignments: prev.teachingAssignments.filter((t) => t.id !== id),
    }));
    showToast('Pembagian pengajar dihapus.');
  };

  const createSchedule = (data: Omit<ScheduleItem, 'id'>) => {
    const created: ScheduleItem = { ...data, id: makeId('sch') };
    setDb((prev) => ({ ...prev, schedules: [...prev.schedules, created] }));
    showToast('Jadwal pelajaran berhasil ditambahkan.');
  };

  const updateSchedule = (id: string, data: Partial<ScheduleItem>) => {
    setDb((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === id ? { ...s, ...data } : s)),
    }));
    showToast('Jadwal pelajaran berhasil diperbarui.');
  };

  const deleteSchedule = (id: string) => {
    setDb((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== id),
    }));
    showToast('Jadwal pelajaran dihapus.');
  };

  const createMaterial = (data: Omit<LearningMaterial, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: LearningMaterial = {
      ...data,
      id: makeId('mat'),
      createdAt: now,
      updatedAt: now,
    };
    const clsName = db.classes.find((c) => c.id === data.classId)?.name || '';
    const teacherName = db.users.find((u) => u.id === data.teacherId)?.name || 'Guru';
    const notif = pushNotification({
      title: 'Materi Pembelajaran Baru',
      message: `${teacherName} mengunggah "${data.title}" untuk kelas ${clsName}.`,
      actorId: data.teacherId,
      actorName: teacherName,
      actorRole: 'GURU',
      targetRoles: ['ADMIN', 'SISWA'],
      targetClassId: data.classId,
      category: 'materi',
    });

    setDb((prev) => ({
      ...prev,
      materials: [created, ...prev.materials],
      notifications: [notif, ...prev.notifications].slice(0, 60),
    }));
    showToast('Materi pembelajaran berhasil dipublikasikan.');
  };

  const updateMaterial = (id: string, data: Partial<LearningMaterial>) => {
    setDb((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === id ? { ...m, ...data, updatedAt: new Date().toISOString() } : m
      ),
    }));
    showToast('Materi pembelajaran berhasil diperbarui.');
  };

  const deleteMaterial = (id: string) => {
    setDb((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== id),
    }));
    showToast('Materi pembelajaran dihapus.');
  };

  const createAssignment = (data: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: Assignment = {
      ...data,
      id: makeId('asg'),
      createdAt: now,
      updatedAt: now,
    };
    const clsName = db.classes.find((c) => c.id === data.classId)?.name || '';
    const teacherName = db.users.find((u) => u.id === data.teacherId)?.name || 'Guru';
    const notif = pushNotification({
      title: 'Tugas Baru Tersedia',
      message: `${teacherName} membuat tugas "${data.title}" untuk kelas ${clsName}.`,
      actorId: data.teacherId,
      actorName: teacherName,
      actorRole: 'GURU',
      targetRoles: ['ADMIN', 'SISWA'],
      targetClassId: data.classId,
      category: 'tugas',
    });

    setDb((prev) => ({
      ...prev,
      assignments: [created, ...prev.assignments],
      notifications: [notif, ...prev.notifications].slice(0, 60),
    }));
    showToast('Tugas baru berhasil dibuat dan dikirim ke siswa.');
  };

  const updateAssignment = (id: string, data: Partial<Assignment>) => {
    setDb((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a
      ),
    }));
    showToast('Tugas berhasil diperbarui.');
  };

  const deleteAssignment = (id: string) => {
    setDb((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
      submissions: prev.submissions.filter((s) => s.assignmentId !== id),
    }));
    showToast('Tugas dan data pengumpulannya telah dihapus.');
  };

  const submitAssignmentAnswer: EduPlanContextValue['submitAssignmentAnswer'] = ({
    assignmentId,
    studentId,
    classId,
    textAnswer,
    attachment,
  }) => {
    const now = new Date().toISOString();
    const existing = db.submissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    if (existing?.isLocked) {
      showToast('Nilai tugas sudah dikunci sehingga jawaban tidak dapat diubah.', 'error');
      return;
    }
    const studentName = db.users.find((u) => u.id === studentId)?.name || 'Siswa';
    const asg = db.assignments.find((a) => a.id === assignmentId);

    const notif = pushNotification({
      title: existing ? 'Pembaruan Pengumpulan Tugas' : 'Pengumpulan Tugas Baru',
      message: `${studentName} ${existing ? 'memperbarui' : 'mengumpulkan'} jawaban untuk "${asg?.title || 'Tugas'}".`,
      actorId: studentId,
      actorName: studentName,
      actorRole: 'SISWA',
      targetRoles: ['ADMIN', 'GURU'],
      targetClassId: classId,
      targetUserId: asg?.teacherId,
      category: 'pengumpulan',
    });

    setDb((prev) => {
      const nextSubmissions = existing
        ? prev.submissions.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  textAnswer,
                  attachment: attachment ?? s.attachment,
                  submittedAt: now,
                  status: 'MENUNGGU' as const,
                }
              : s
          )
        : [
            {
              id: makeId('subm'),
              assignmentId,
              studentId,
              classId,
              textAnswer,
              attachment,
              submittedAt: now,
              status: 'MENUNGGU' as const,
            },
            ...prev.submissions,
          ];

      return {
        ...prev,
        submissions: nextSubmissions,
        notifications: [notif, ...prev.notifications].slice(0, 60),
      };
    });

    showToast('Jawaban tugas berhasil dikumpulkan.');
  };

  const gradeSubmission = (submissionId: string, score: number, teacherComment: string) => {
    const now = new Date().toISOString();
    const targetSubm = db.submissions.find((s) => s.id === submissionId);
    if (!targetSubm) return;
    if (targetSubm.isLocked && currentUser?.role !== 'ADMIN') {
      showToast('Nilai ini telah dikunci. Hubungi Admin untuk membuka kunci nilai.', 'error');
      return;
    }

    const asg = db.assignments.find((a) => a.id === targetSubm.assignmentId);
    const teacherName = currentUser?.name || 'Guru';

    const notif = currentUser
      ? pushNotification({
          title: 'Tugas Telah Dinilai',
          message: `${teacherName} memberikan nilai ${score} untuk tugas "${asg?.title || 'Tugas'}".`,
          actorId: currentUser.id,
          actorName: teacherName,
          actorRole: currentUser.role,
          targetRoles: ['ADMIN', 'SISWA'],
          targetUserId: targetSubm.studentId,
          category: 'nilai',
        })
      : null;

    setDb((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              score,
              teacherComment: teacherComment.trim(),
              status: 'DINILAI',
              gradedAt: now,
              gradedBy: currentUser?.id,
            }
          : s
      ),
      notifications: notif ? [notif, ...prev.notifications].slice(0, 60) : prev.notifications,
    }));
    showToast('Nilai dan komentar guru berhasil disimpan.');
  };

  const toggleSubmissionLock = (submissionId: string) => {
    if (currentUser?.role !== 'ADMIN') {
      showToast('Hanya Admin yang dapat mengunci atau membuka kunci nilai.', 'error');
      return;
    }
    const target = db.submissions.find((s) => s.id === submissionId);
    if (!target) return;
    setDb((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId ? { ...s, isLocked: !s.isLocked } : s
      ),
    }));
    showToast(target.isLocked ? 'Kunci nilai dibuka.' : 'Nilai berhasil dikunci.');
  };

  const saveAttendanceBatch = (records: Omit<AttendanceRecord, 'id' | 'updatedAt'>[]) => {
    const now = new Date().toISOString();
    setDb((prev) => {
      const updated = [...prev.attendance];
      for (const rec of records) {
        const idx = updated.findIndex(
          (item) =>
            item.date === rec.date &&
            item.classId === rec.classId &&
            item.subjectId === rec.subjectId &&
            item.studentId === rec.studentId
        );
        if (idx >= 0) {
          updated[idx] = { ...updated[idx], ...rec, updatedAt: now };
        } else {
          updated.push({ ...rec, id: makeId('att'), updatedAt: now });
        }
      }
      return { ...prev, attendance: updated };
    });
    showToast('Data absensi kelas berhasil disimpan.');
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.readByIds.includes(currentUser.id)
          ? n
          : { ...n, readByIds: [...n.readByIds, currentUser.id] }
      ),
    }));
  };

  const updateSettings = (data: Partial<AppSettings>) => {
    setDb((prev) => ({ ...prev, settings: { ...prev.settings, ...data } }));
    showToast('Pengaturan sistem berhasil disimpan.');
  };

  const resetDemoDatabase = () => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    setSessionUserId('usr-admin-01');
    showToast('Data demo EduPlan MPI berhasil diatur ulang ke kondisi awal.', 'info');
  };

  return (
    <EduPlanContext.Provider
      value={{
        db,
        currentUser,
        toast,
        showToast,
        clearToast,
        login,
        loginDemo,
        logout,
        registerAccount,
        resendVerificationEmail,
        verifyEmailWithToken,
        requestPasswordReset,
        confirmPasswordReset,
        approveUserAccount,
        rejectUserAccount,
        toggleUserActiveStatus,
        createUser,
        updateUser,
        deleteUser,
        updateOwnProfile,
        createClass,
        updateClass,
        deleteClass,
        createSubject,
        updateSubject,
        deleteSubject,
        createTeachingAssignment,
        deleteTeachingAssignment,
        createSchedule,
        updateSchedule,
        deleteSchedule,
        createMaterial,
        updateMaterial,
        deleteMaterial,
        createAssignment,
        updateAssignment,
        deleteAssignment,
        submitAssignmentAnswer,
        gradeSubmission,
        toggleSubmissionLock,
        saveAttendanceBatch,
        markAllNotificationsRead,
        updateSettings,
        resetDemoDatabase,
      }}
    >
      {children}
    </EduPlanContext.Provider>
  );
};

export function useEduPlan(): EduPlanContextValue {
  const ctx = useContext(EduPlanContext);
  if (!ctx) throw new Error('useEduPlan must be used inside EduPlanProvider');
  return ctx;
}
