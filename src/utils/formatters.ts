import { DayOfWeek } from '../types/eduplan';

export function hashPassword(raw: string): string {
  // Multi-round salted digest for local auth verification (never stores plaintext)
  let hash = 2166136261;
  const salted = `eduplan_mpi_2026::${raw}`;
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < salted.length; i++) {
      hash ^= salted.charCodeAt(i) + round;
      hash = Math.imul(hash, 16777619);
    }
  }
  return `ep_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export interface PasswordStrengthResult {
  score: number; // 0 to 5
  valid: boolean;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
  error?: string;
}

export function getPasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 12,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const varietyCount = [
    checks.hasUpper,
    checks.hasLower,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;
  const valid = checks.minLength && varietyCount >= 2;

  let error: string | undefined;
  if (!checks.minLength) {
    error = 'Kata sandi minimal 12 karakter.';
  } else if (varietyCount < 2) {
    error =
      'Kata sandi harus mengombinasikan minimal 2 jenis karakter (huruf besar, huruf kecil, angka, atau simbol).';
  }

  return { score, valid, checks, error };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function formatDateID(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTimeID(iso: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function getInitials(name: string): string {
  const clean = name.replace(/^(Dr\.|Ir\.|Prof\.)\s+/i, '').split(',')[0].trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getTodayDayName(): DayOfWeek {
  const day = new Date().getDay();
  const map: Record<number, DayOfWeek> = {
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
  };
  return map[day] || 'Senin';
}

export function isOverdue(dueIso: string): boolean {
  const d = new Date(dueIso);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function relativeTimeID(iso: string): string {
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return '';
  const diffMin = Math.round((Date.now() - target) / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return formatDateID(iso);
}
