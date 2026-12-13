export type UserRole = 'ADMIN' | 'GURU' | 'SISWA';

export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';

export type SubmissionStatus = 'MENUNGGU' | 'DINILAI';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISABLED';

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  requestedRole?: 'GURU' | 'SISWA';
  identifier: string; // NIP for Guru, NIS for Siswa, ID Pegawai for Admin
  classId?: string; // Primary class for Siswa, or homeroom class
  subjectInterests?: string; // Bidang mengajar untuk pendaftar Guru
  bio?: string;
  phone?: string;
  emailVerified: boolean;
  approvalStatus: ApprovalStatus;
  verificationToken?: string;
  verificationSentAt?: string;
  resetToken?: string;
  resetTokenExpiresAt?: string;
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: string;
  isActive: boolean;
  createdAt: string;
}

export interface SchoolClass {
  id: string;
  name: string; // e.g., "X IPA 1"
  gradeLevel: string; // "10" | "11" | "12"
  major: string; // "IPA" | "IPS"
  homeroomTeacherId: string;
  academicYear: string;
  room: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  category: 'Wajib' | 'Peminatan' | 'Muatan Lokal';
  kkm: number;
  description: string;
}

export interface TeachingAssignment {
  id: string;
  teacherId: string;
  subjectId: string;
  classId: string;
}

export interface ScheduleItem {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  day: DayOfWeek;
  startTime: string; // "07:30"
  endTime: string; // "09:00"
  room: string;
}

export interface FileAttachmentMeta {
  fileId: string; // Key in IndexedDB or "seeded:<id>"
  fileName: string;
  fileSize: number;
  mimeType: string;
  seededContent?: string;
}

export interface LearningMaterial {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  classId: string;
  teacherId: string;
  externalUrl?: string;
  attachment?: FileAttachmentMeta;
  createdAt: string;
  updatedAt: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  classId: string;
  teacherId: string;
  dueDate: string; // ISO date-time string
  maxScore: number;
  attachment?: FileAttachmentMeta;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  classId: string;
  textAnswer: string;
  attachment?: FileAttachmentMeta;
  submittedAt: string;
  status: SubmissionStatus;
  score?: number;
  teacherComment?: string;
  gradedAt?: string;
  gradedBy?: string;
  isLocked?: boolean;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  classId: string;
  subjectId: string;
  teacherId: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
  updatedAt: string;
}

export interface ActivityNotification {
  id: string;
  title: string;
  message: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  targetRoles: UserRole[];
  targetClassId?: string;
  targetUserId?: string;
  category: 'materi' | 'tugas' | 'pengumpulan' | 'nilai' | 'absensi' | 'sistem';
  createdAt: string;
  readByIds: string[];
}

export interface SecurityEventLog {
  id: string;
  eventType: 'LOGIN_FAILED' | 'RATE_LIMITED' | 'REGISTER' | 'VERIFY_EMAIL' | 'APPROVAL_CHANGE' | 'PASSWORD_RESET';
  email: string;
  detail: string;
  createdAt: string;
}

export interface LoginThrottleEntry {
  failedCount: number;
  lockedUntil?: number;
  lastAttemptAt: number;
}

export interface AppSettings {
  schoolName: string;
  schoolMotto: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  defaultKkm: number;
  allowLateSubmission: boolean;
}

export interface EduPlanDatabase {
  users: UserAccount[];
  classes: SchoolClass[];
  subjects: Subject[];
  teachingAssignments: TeachingAssignment[];
  schedules: ScheduleItem[];
  materials: LearningMaterial[];
  assignments: Assignment[];
  submissions: Submission[];
  attendance: AttendanceRecord[];
  notifications: ActivityNotification[];
  securityLogs: SecurityEventLog[];
  loginThrottle: Record<string, LoginThrottleEntry>;
  settings: AppSettings;
}
