import React, { useMemo } from 'react';
import { Calendar, ClipboardList, FileCheck2, GraduationCap, School } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { getTodayDayName, isOverdue, relativeTimeID } from '../../utils/formatters';
import { EmptyState, SectionHeader, StatCard } from '../common/UIPrimitives';

interface GuruDashboardProps {
  onNavigate: (tab: string) => void;
}

export const GuruDashboard: React.FC<GuruDashboardProps> = ({ onNavigate }) => {
  const { currentUser, db } = useEduPlan();

  const taughtClassIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    const ids = new Set<string>();
    db.teachingAssignments
      .filter((t) => t.teacherId === currentUser.id)
      .forEach((t) => ids.add(t.classId));
    db.schedules
      .filter((s) => s.teacherId === currentUser.id)
      .forEach((s) => ids.add(s.classId));
    return ids;
  }, [db.teachingAssignments, db.schedules, currentUser]);

  const myStudents = useMemo(
    () => db.users.filter((u) => u.role === 'SISWA' && u.classId && taughtClassIds.has(u.classId)),
    [db.users, taughtClassIds]
  );

  const myAssignments = useMemo(
    () => db.assignments.filter((a) => a.teacherId === currentUser?.id),
    [db.assignments, currentUser]
  );

  const activeAssignments = myAssignments.filter((a) => !isOverdue(a.dueDate));
  const myAssignmentIds = new Set(myAssignments.map((a) => a.id));
  const mySubmissions = db.submissions.filter((s) => myAssignmentIds.has(s.assignmentId));

  const todayName = getTodayDayName();
  const todaySchedules = db.schedules
    .filter((s) => s.teacherId === currentUser?.id && s.day === todayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const recentActivities = db.notifications
    .filter((n) => n.targetRoles.includes('GURU') || n.actorId === currentUser?.id)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={`Selamat Datang, ${currentUser?.name}`}
        description="Kelola jadwal mengajar, materi pembelajaran, tugas siswa, absensi, dan penilaian kelas Anda."
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Siswa yang Diajar"
          value={myStudents.length}
          subtext={`Di ${taughtClassIds.size} kelas aktif`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="blue"
          onClick={() => onNavigate('siswa')}
        />
        <StatCard
          label="Jumlah Kelas"
          value={taughtClassIds.size}
          subtext="Rombongan belajar diampu"
          icon={<School className="h-5 w-5" />}
          accent="neutral"
          onClick={() => onNavigate('jadwal')}
        />
        <StatCard
          label="Tugas Aktif"
          value={activeAssignments.length}
          subtext={`Total ${myAssignments.length} tugas dibuat`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="pink"
          onClick={() => onNavigate('tugas')}
        />
        <StatCard
          label="Tugas Terkumpul"
          value={mySubmissions.length}
          subtext={`${mySubmissions.filter((s) => s.status === 'MENUNGGU').length} menunggu dinilai`}
          icon={<FileCheck2 className="h-5 w-5" />}
          accent="green"
          onClick={() => onNavigate('penilaian')}
        />
      </div>

      {/* Jadwal Mengajar Hari Ini & Aktivitas Terbaru */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-[#3B82F6]" />
              <h2 className="font-display text-base font-semibold text-white">
                Jadwal Mengajar Hari Ini ({todayName})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
            >
              Jadwal Lengkap
            </button>
          </div>

          {todaySchedules.length === 0 ? (
            <EmptyState
              title={`Tidak ada jadwal mengajar pada hari ${todayName}`}
              description="Gunakan waktu hari ini untuk menyiapkan materi atau memeriksa tugas siswa."
            />
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {todaySchedules.map((sch) => {
                const cls = db.classes.find((c) => c.id === sch.classId);
                const sub = db.subjects.find((s) => s.id === sch.subjectId);
                return (
                  <div
                    key={sch.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {sub?.name || '-'} · <span className="text-[#3B82F6]">{cls?.name || '-'}</span>
                      </p>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">Ruang {sch.room}</p>
                    </div>
                    <div className="font-mono-num text-xs font-semibold text-white bg-[#101014] border border-white/10 px-3 py-1.5 rounded-lg self-start sm:self-center">
                      {sch.startTime} - {sch.endTime}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">
            Aktivitas Pembelajaran Terbaru
          </h2>
          <div className="divide-y divide-white/[0.06]">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-[#A1A1AA] py-4">Belum ada aktivitas terbaru.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white truncate">{act.title}</p>
                    <span className="text-[11px] text-[#A1A1AA] font-mono-num shrink-0">
                      {relativeTimeID(act.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A1A1AA] leading-relaxed">{act.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
