import React, { useEffect, useState } from 'react';
import { EduPlanProvider, useEduPlan } from './context/EduPlanContext';
import { LoginPage } from './components/auth/LoginPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ProfileView } from './components/common/ProfileView';

// Admin Views
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminAccountVerificationView } from './components/admin/AdminAccountVerificationView';
import { AdminUsersView } from './components/admin/AdminUsersView';
import {
  AdminClassesView,
  AdminScheduleView,
  AdminSubjectsView,
} from './components/admin/AdminAcademicView';
import {
  AdminGradesView,
  AdminReportsView,
  AdminSubmissionsView,
  AdminTasksView,
} from './components/admin/AdminMonitoringView';
import { AdminSettingsView } from './components/admin/AdminSettingsView';

// Guru Views
import { GuruDashboard } from './components/guru/GuruDashboard';
import { GuruScheduleView, GuruStudentsView } from './components/guru/GuruClassDataView';
import { GuruMaterialsView } from './components/guru/GuruMaterialsView';
import {
  GuruAssignmentsView,
  GuruSubmissionsMonitorView,
} from './components/guru/GuruAssignmentsView';
import {
  GuruAttendanceView,
  GuruGradingView,
  GuruReportView,
} from './components/guru/GuruGradingAttendanceView';

// Siswa Views
import { SiswaDashboard } from './components/siswa/SiswaDashboard';
import { SiswaMaterialsView, SiswaScheduleView } from './components/siswa/SiswaLearningView';
import {
  SiswaGradesView,
  SiswaSubmissionsHistoryView,
  SiswaTasksView,
} from './components/siswa/SiswaTasksView';

const AppContent: React.FC = () => {
  const { currentUser } = useEduPlan();
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  useEffect(() => {
    setActiveTab('dashboard');
  }, [currentUser?.id, currentUser?.role]);

  if (!currentUser) {
    return <LoginPage />;
  }

  const renderRoleView = () => {
    if (currentUser.role === 'ADMIN') {
      switch (activeTab) {
        case 'verifikasi-akun':
          return <AdminAccountVerificationView />;
        case 'guru':
          return <AdminUsersView mode="GURU" />;
        case 'siswa':
          return <AdminUsersView mode="SISWA" />;
        case 'kelas':
          return <AdminClassesView />;
        case 'mapel':
          return <AdminSubjectsView />;
        case 'jadwal':
          return <AdminScheduleView />;
        case 'tugas':
          return <AdminTasksView />;
        case 'pengumpulan':
          return <AdminSubmissionsView />;
        case 'nilai':
          return <AdminGradesView />;
        case 'laporan':
          return <AdminReportsView />;
        case 'pengaturan':
          return <AdminSettingsView />;
        case 'dashboard':
        default:
          return <AdminDashboard onNavigate={setActiveTab} />;
      }
    }

    if (currentUser.role === 'GURU') {
      switch (activeTab) {
        case 'siswa':
          return <GuruStudentsView />;
        case 'jadwal':
          return <GuruScheduleView />;
        case 'materi':
          return <GuruMaterialsView />;
        case 'tugas':
          return <GuruAssignmentsView />;
        case 'pengumpulan':
          return <GuruSubmissionsMonitorView />;
        case 'penilaian':
          return <GuruGradingView />;
        case 'absensi':
          return <GuruAttendanceView />;
        case 'laporan':
          return <GuruReportView />;
        case 'profil':
          return <ProfileView />;
        case 'dashboard':
        default:
          return <GuruDashboard onNavigate={setActiveTab} />;
      }
    }

    // SISWA
    switch (activeTab) {
      case 'jadwal':
        return <SiswaScheduleView />;
      case 'materi':
        return <SiswaMaterialsView />;
      case 'tugas':
        return <SiswaTasksView />;
      case 'pengumpulan':
        return <SiswaSubmissionsHistoryView />;
      case 'nilai':
        return <SiswaGradesView />;
      case 'profil':
        return <ProfileView />;
      case 'dashboard':
      default:
        return <SiswaDashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <DashboardLayout activeTab={activeTab} onChangeTab={setActiveTab}>
      {renderRoleView()}
    </DashboardLayout>
  );
};

export default function App() {
  return (
    <EduPlanProvider>
      <AppContent />
    </EduPlanProvider>
  );
}
