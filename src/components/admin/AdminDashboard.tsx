import React, { useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  School,
  Users,
} from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { formatDateID, isOverdue, relativeTimeID } from '../../utils/formatters';
import { SectionHeader, StatCard } from '../common/UIPrimitives';

interface AdminDashboardProps {
  onNavigate: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { db } = useEduPlan();
  const [chartMode, setChartMode] = useState<'kelas' | 'mapel'>('kelas');

  const teachers = db.users.filter((u) => u.role === 'GURU');
  const students = db.users.filter((u) => u.role === 'SISWA');
  const activeAssignments = db.assignments.filter((a) => !isOverdue(a.dueDate));
  const recentUsers = [...db.users]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  const chartSeries =
    chartMode === 'kelas'
      ? db.classes.map((cls) => ({
          id: cls.id,
          label: cls.name,
          materi: db.materials.filter((m) => m.classId === cls.id).length,
          tugas: db.assignments.filter((a) => a.classId === cls.id).length,
          pengumpulan: db.submissions.filter((s) => s.classId === cls.id).length,
        }))
      : db.subjects.map((sub) => {
          const subAsgIds = new Set(
            db.assignments.filter((a) => a.subjectId === sub.id).map((a) => a.id)
          );
          return {
            id: sub.id,
            label: sub.name.split(' ').slice(0, 2).join(' '),
            materi: db.materials.filter((m) => m.subjectId === sub.id).length,
            tugas: subAsgIds.size,
            pengumpulan: db.submissions.filter((s) => subAsgIds.has(s.assignmentId)).length,
          };
        });

  const maxChartVal = Math.max(
    1,
    ...chartSeries.flatMap((d) => [d.materi, d.tugas, d.pengumpulan])
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Ringkasan Sistem EduPlan MPI"
        description="Pantau data akademik sekolah, aktivitas pengajar dan siswa, serta progres pembelajaran secara terpadu."
      />

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          label="Total Guru"
          value={teachers.length}
          subtext="Tenaga pengajar aktif"
          icon={<Users className="h-5 w-5" />}
          accent="blue"
          onClick={() => onNavigate('guru')}
        />
        <StatCard
          label="Total Siswa"
          value={students.length}
          subtext={`Tersebar di ${db.classes.length} kelas`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="pink"
          onClick={() => onNavigate('siswa')}
        />
        <StatCard
          label="Total Kelas"
          value={db.classes.length}
          subtext={`TA ${db.settings.academicYear}`}
          icon={<School className="h-5 w-5" />}
          accent="blue"
          onClick={() => onNavigate('kelas')}
        />
        <StatCard
          label="Total Mata Pelajaran"
          value={db.subjects.length}
          subtext={`${db.teachingAssignments.length} penugasan guru`}
          icon={<BookOpen className="h-5 w-5" />}
          accent="neutral"
          onClick={() => onNavigate('mapel')}
        />
        <StatCard
          label="Tugas Aktif"
          value={activeAssignments.length}
          subtext={`Dari total ${db.assignments.length} tugas`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="pink"
          onClick={() => onNavigate('tugas')}
        />
        <StatCard
          label="Tugas Terkumpul"
          value={db.submissions.length}
          subtext={`${db.submissions.filter((s) => s.status === 'DINILAI').length} sudah dinilai`}
          icon={<FileCheck2 className="h-5 w-5" />}
          accent="green"
          onClick={() => onNavigate('pengumpulan')}
        />
      </div>

      {/* Activity Chart & Recent Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Grafik Aktivitas Pembelajaran
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Perbandingan distribusi materi, tugas, dan pengumpulan siswa
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#101014] p-1 border border-white/[0.08] self-start">
              <button
                type="button"
                onClick={() => setChartMode('kelas')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartMode === 'kelas'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Per Kelas
              </button>
              <button
                type="button"
                onClick={() => setChartMode('mapel')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartMode === 'mapel'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Per Mapel
              </button>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs text-[#A1A1AA] mb-5">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#3B82F6]" />
              Materi
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#EC4899]" />
              Tugas
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#22C55E]" />
              Pengumpulan
            </span>
          </div>

          <div className="space-y-4">
            {chartSeries.map((row) => (
              <div key={row.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white truncate">{row.label}</span>
                  <span className="text-[#A1A1AA] font-mono-num">
                    {row.materi} materi · {row.tugas} tugas · {row.pengumpulan} terkumpul
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-2.5 rounded-sm bg-[#101014] overflow-hidden">
                    <div
                      className="h-full bg-[#3B82F6] rounded-sm transition-all duration-300"
                      style={{ width: `${(row.materi / maxChartVal) * 100}%` }}
                    />
                  </div>
                  <div className="h-2.5 rounded-sm bg-[#101014] overflow-hidden">
                    <div
                      className="h-full bg-[#EC4899] rounded-sm transition-all duration-300"
                      style={{ width: `${(row.tugas / maxChartVal) * 100}%` }}
                    />
                  </div>
                  <div className="h-2.5 rounded-sm bg-[#101014] overflow-hidden">
                    <div
                      className="h-full bg-[#22C55E] rounded-sm transition-all duration-300"
                      style={{ width: `${(row.pengumpulan / maxChartVal) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Aktivitas Terbaru */}
        <div className="xl:col-span-5 rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Aktivitas Terbaru
            </h2>
            <span className="text-xs text-[#A1A1AA] font-mono-num">
              {db.notifications.length} log
            </span>
          </div>
          <div className="divide-y divide-white/[0.06] flex-1">
            {db.notifications.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                  <span className="text-[11px] text-[#A1A1AA] font-mono-num shrink-0">
                    {relativeTimeID(item.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A1A1AA] leading-relaxed">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Informasi Pengguna Terbaru */}
      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Informasi Pengguna Terbaru
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Akun guru dan siswa terbaru yang terdaftar dalam sistem
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('siswa')}
            className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
          >
            Kelola Pengguna
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                <th className="py-3 px-6">Nama Lengkap</th>
                <th className="py-3 px-4">Peran</th>
                <th className="py-3 px-4">Kelas / Identitas</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-6 text-right">Terdaftar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {recentUsers.map((u) => {
                const cls = db.classes.find((c) => c.id === u.classId);
                return (
                  <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-6 font-medium text-white">{u.name}</td>
                    <td className="py-3 px-4 text-xs text-[#A1A1AA]">{u.role}</td>
                    <td className="py-3 px-4 text-xs text-[#A1A1AA] font-mono-num">
                      {cls ? `${cls.name} · ${u.identifier}` : u.identifier}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#A1A1AA]">{u.email}</td>
                    <td className="py-3 px-6 text-right text-xs text-[#A1A1AA] font-mono-num">
                      {formatDateID(u.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
