import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  School,
  Settings,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useEduPlan } from '../../context/EduPlanContext';
import { UserRole } from '../../types/eduplan';
import { getInitials, relativeTimeID } from '../../utils/formatters';
import { BrandLogo } from '../common/BrandLogo';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'verifikasi-akun', label: 'Verifikasi Akun', icon: UserCheck },
  { id: 'guru', label: 'Manajemen Guru', icon: Users },
  { id: 'siswa', label: 'Manajemen Siswa', icon: GraduationCap },
  { id: 'kelas', label: 'Manajemen Kelas', icon: School },
  { id: 'mapel', label: 'Mata Pelajaran', icon: BookOpen },
  { id: 'jadwal', label: 'Jadwal Pelajaran', icon: Calendar },
  { id: 'tugas', label: 'Data Tugas', icon: ClipboardList },
  { id: 'pengumpulan', label: 'Data Pengumpulan', icon: FileCheck2 },
  { id: 'nilai', label: 'Rekap Nilai', icon: Award },
  { id: 'laporan', label: 'Laporan Akademik', icon: BarChart3 },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export const GURU_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'siswa', label: 'Data Siswa', icon: GraduationCap },
  { id: 'jadwal', label: 'Jadwal Mengajar', icon: Calendar },
  { id: 'materi', label: 'Materi Pembelajaran', icon: FolderOpen },
  { id: 'tugas', label: 'Manajemen Tugas', icon: ClipboardList },
  { id: 'pengumpulan', label: 'Pengumpulan Tugas', icon: FileCheck2 },
  { id: 'penilaian', label: 'Penilaian', icon: Award },
  { id: 'absensi', label: 'Absensi', icon: UserCheck },
  { id: 'laporan', label: 'Laporan Pembelajaran', icon: FileSpreadsheet },
  { id: 'profil', label: 'Profil', icon: UserCog },
];

export const SISWA_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jadwal', label: 'Jadwal Pelajaran', icon: Calendar },
  { id: 'materi', label: 'Materi Pembelajaran', icon: FolderOpen },
  { id: 'tugas', label: 'Daftar Tugas', icon: ClipboardList },
  { id: 'pengumpulan', label: 'Pengumpulan Tugas', icon: ClipboardCheck },
  { id: 'nilai', label: 'Nilai Saya', icon: Award },
  { id: 'profil', label: 'Profil', icon: UserCog },
];

export function getNavForRole(role: UserRole): NavItem[] {
  if (role === 'ADMIN') return ADMIN_NAV;
  if (role === 'GURU') return GURU_NAV;
  return SISWA_NAV;
}

interface DashboardLayoutProps {
  activeTab: string;
  onChangeTab: (tabId: string) => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeTab,
  onChangeTab,
  children,
}) => {
  const { currentUser, db, logout, toast, clearToast, markAllNotificationsRead } = useEduPlan();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = currentUser ? getNavForRole(currentUser.role) : [];
  const activeNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  const relevantNotifications = useMemo(() => {
    if (!currentUser) return [];
    return db.notifications
      .filter((n) => {
        if (!n.targetRoles.includes(currentUser.role)) return false;
        if (currentUser.role === 'SISWA') {
          if (n.targetUserId && n.targetUserId !== currentUser.id) return false;
          if (n.targetClassId && n.targetClassId !== currentUser.classId) return false;
        }
        if (currentUser.role === 'GURU') {
          if (n.targetUserId && n.targetUserId !== currentUser.id) return false;
        }
        return true;
      })
      .slice(0, 12);
  }, [db.notifications, currentUser]);

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return relevantNotifications.filter((n) => !n.readByIds.includes(currentUser.id)).length;
  }, [relevantNotifications, currentUser]);

  if (!currentUser) return null;

  const roleLabel =
    currentUser.role === 'ADMIN'
      ? 'Administrator'
      : currentUser.role === 'GURU'
      ? 'Guru Pengajar'
      : 'Siswa';

  const handleSelectNav = (tabId: string) => {
    onChangeTab(tabId);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#121218] border-r border-white/[0.08]">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/[0.08] shrink-0">
        <BrandLogo />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu"
          className="lg:hidden rounded-lg p-1.5 text-[#A1A1AA] hover:bg-white/5 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/[0.06]">
        <p className="text-[11px] font-medium text-[#A1A1AA] truncate">
          {db.settings.schoolName}
        </p>
        <p className="text-[11px] text-[#3B82F6] font-mono-num mt-0.5">
          TA {db.settings.academicYear} · {db.settings.semester}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navigasi utama">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const pendingAccounts =
            item.id === 'verifikasi-akun'
              ? db.users.filter((u) => u.approvalStatus === 'PENDING').length
              : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#3B82F6]/15 text-white border border-[#3B82F6]/30'
                  : 'text-[#A1A1AA] hover:bg-white/[0.04] hover:text-white border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#3B82F6]' : 'text-[#A1A1AA]'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {pendingAccounts > 0 && (
                <span className="font-mono-num text-[11px] font-bold text-[#EC4899] shrink-0">
                  {pendingAccounts}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#EC4899] hover:bg-[#EC4899]/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[270px] h-full">{renderSidebarContent()}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#101014]/95 backdrop-blur-sm border-b border-white/[0.08] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#1C1C24] text-white hover:border-[#3B82F6]/50"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#A1A1AA] whitespace-nowrap">
                {roleLabel}
              </span>
              <span className="hidden sm:inline text-[#A1A1AA]/50" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-white truncate">
                {activeNav?.label || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notification Popover Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next && unreadCount > 0) {
                    markAllNotificationsRead();
                  }
                }}
                aria-label="Notifikasi aktivitas"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#1C1C24] text-[#A1A1AA] hover:text-white hover:border-[#3B82F6]/40 transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EC4899] px-1 text-[10px] font-bold text-white font-mono-num">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-xl bg-[#1C1C24] border border-white/10 shadow-2xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
                      <span className="font-display text-sm font-semibold text-white">
                        Notifikasi Aktivitas
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs text-[#3B82F6] hover:underline"
                      >
                        Tandai dibaca
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                      {relevantNotifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-[#A1A1AA]">
                          Belum ada aktivitas terbaru.
                        </p>
                      ) : (
                        relevantNotifications.map((n) => (
                          <div key={n.id} className="px-4 py-3 hover:bg-white/[0.02]">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-white truncate">
                                {n.title}
                              </p>
                              <span className="text-[11px] text-[#A1A1AA] shrink-0 font-mono-num">
                                {relativeTimeID(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#A1A1AA] leading-relaxed">
                              {n.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Profile Chip */}
            <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#1C1C24] px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#3B82F6]/20 text-xs font-bold text-[#3B82F6] shrink-0">
                {getInitials(currentUser.name)}
              </div>
              <div className="hidden sm:block leading-tight max-w-[160px]">
                <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                <p className="text-[11px] text-[#A1A1AA] truncate">{roleLabel}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentUser.role}-${activeTab}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-white/10 bg-[#1C1C24] px-4 py-3 shadow-2xl max-w-sm"
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.type === 'error'
                ? 'text-[#EC4899]'
                : toast.type === 'info'
                ? 'text-[#3B82F6]'
                : 'text-[#22C55E]'
            }`}
          />
          <p className="text-xs font-medium text-white">{toast.message}</p>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Tutup notifikasi"
            className="text-[#A1A1AA] hover:text-white ml-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
