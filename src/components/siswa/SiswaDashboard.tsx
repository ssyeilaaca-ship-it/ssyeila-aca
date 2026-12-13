import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderOpen,
} from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { formatDateID, getTodayDayName, isOverdue } from '../../utils/formatters';
import { AttachmentButton, EmptyState, SectionHeader, StatCard } from '../common/UIPrimitives';

interface SiswaDashboardProps {
  onNavigate: (tab: string) => void;
}

export const SiswaDashboard: React.FC<SiswaDashboardProps> = ({ onNavigate }) => {
  const { currentUser, db } = useEduPlan();

  const myClass = db.classes.find((c) => c.id === currentUser?.classId);

  const mySubjectIds = useMemo(() => {
    const ids = new Set<string>();
    db.teachingAssignments
      .filter((t) => t.classId === currentUser?.classId)
      .forEach((t) => ids.add(t.subjectId));
    db.schedules
      .filter((s) => s.classId === currentUser?.classId)
      .forEach((s) => ids.add(s.subjectId));
    return ids;
  }, [db.teachingAssignments, db.schedules, currentUser]);

  const classAssignments = useMemo(
    () => db.assignments.filter((a) => a.classId === currentUser?.classId),
    [db.assignments, currentUser]
  );

  const mySubmissions = useMemo(
    () => db.submissions.filter((s) => s.studentId === currentUser?.id),
    [db.submissions, currentUser]
  );

  const submittedTaskIds = new Set(mySubmissions.map((s) => s.assignmentId));
  const activeTasks = classAssignments.filter((a) => !isOverdue(a.dueDate));
  const pendingTasksCount = classAssignments.filter((a) => !submittedTaskIds.has(a.id)).length;

  const todayName = getTodayDayName();
  const todaySchedules = db.schedules
    .filter((s) => s.classId === currentUser?.classId && s.day === todayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const latestMaterials = db.materials
    .filter((m) => m.classId === currentUser?.classId)
    .slice(0, 3);

  const latestGrades = mySubmissions
    .filter((s) => s.status === 'DINILAI' && typeof s.score === 'number')
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={`Halo, ${currentUser?.name}`}
        description={`Kelas ${myClass?.name || 'Belum ditetapkan'}${
          currentUser?.identifier ? ` · NIS ${currentUser.identifier}` : ''
        } · ${db.settings.schoolName}`}
      />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Mata Pelajaran"
          value={mySubjectIds.size}
          subtext={`Kelas ${myClass?.name || '-'}`}
          icon={<BookOpen className="h-5 w-5" />}
          accent="blue"
          onClick={() => onNavigate('jadwal')}
        />
        <StatCard
          label="Tugas Aktif"
          value={activeTasks.length}
          subtext={`Total ${classAssignments.length} penugasan`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="neutral"
          onClick={() => onNavigate('tugas')}
        />
        <StatCard
          label="Sudah Dikumpulkan"
          value={mySubmissions.length}
          subtext={`${latestGrades.length} sudah dinilai`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="green"
          onClick={() => onNavigate('pengumpulan')}
        />
        <StatCard
          label="Belum Dikumpulkan"
          value={pendingTasksCount}
          subtext={pendingTasksCount > 0 ? 'Segera selesaikan sebelum tenggat' : 'Semua tugas selesai'}
          icon={<Clock className="h-5 w-5" />}
          accent="pink"
          onClick={() => onNavigate('tugas')}
        />
      </div>

      {/* Jadwal Hari Ini & Nilai Terbaru */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#3B82F6]" />
              <h2 className="font-display text-base font-semibold text-white">
                Jadwal Pelajaran Hari Ini ({todayName})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
            >
              Lihat Semua
            </button>
          </div>

          {todaySchedules.length === 0 ? (
            <EmptyState
              title={`Tidak ada pelajaran terjadwal hari ${todayName}`}
              description="Tinjau kembali materi pembelajaran atau kerjakan tugas yang masih aktif."
            />
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {todaySchedules.map((sch) => {
                const sub = db.subjects.find((s) => s.id === sch.subjectId);
                const tch = db.users.find((u) => u.id === sch.teacherId);
                return (
                  <div
                    key={sch.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{sub?.name || '-'}</p>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">
                        {tch?.name || '-'} · {sch.room}
                      </p>
                    </div>
                    <div className="font-mono-num text-xs font-semibold text-[#3B82F6] bg-[#101014] border border-white/10 px-3 py-1.5 rounded-lg self-start sm:self-center">
                      {sch.startTime} - {sch.endTime}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Nilai Terbaru */}
        <div className="xl:col-span-5 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#22C55E]" />
              <h2 className="font-display text-base font-semibold text-white">Nilai Terbaru</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('nilai')}
              className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
            >
              Riwayat Nilai
            </button>
          </div>

          {latestGrades.length === 0 ? (
            <p className="text-xs text-[#A1A1AA] py-4">
              Belum ada nilai yang dipublikasikan oleh guru.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {latestGrades.map((subm) => {
                const task = db.assignments.find((a) => a.id === subm.assignmentId);
                const sub = db.subjects.find((s) => s.id === task?.subjectId);
                return (
                  <div key={subm.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {task?.title || '-'}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA] mt-0.5 truncate">
                        {sub?.name} · {subm.teacherComment || 'Sudah dinilai'}
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#22C55E] shrink-0">
                      {subm.score}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Informasi Materi Terbaru */}
      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#EC4899]" />
            <h2 className="font-display text-base font-semibold text-white">
              Informasi Materi Terbaru
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('materi')}
            className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
          >
            Buka Semua Materi
          </button>
        </div>

        {latestMaterials.length === 0 ? (
          <p className="text-xs text-[#A1A1AA]">Belum ada materi pembelajaran untuk kelas Anda.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {latestMaterials.map((mat) => {
              const sub = db.subjects.find((s) => s.id === mat.subjectId);
              return (
                <div
                  key={mat.id}
                  className="rounded-lg bg-[#101014] border border-white/[0.08] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="text-[11px] text-[#3B82F6] font-medium">
                      {sub?.name} · <span className="text-[#A1A1AA] font-mono-num">{formatDateID(mat.createdAt)}</span>
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-white line-clamp-2">
                      {mat.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#A1A1AA] line-clamp-2">{mat.description}</p>
                  </div>
                  {mat.attachment && <AttachmentButton attachment={mat.attachment} />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
