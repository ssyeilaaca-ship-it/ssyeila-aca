import React, { useMemo, useState } from 'react';
import { useEduPlan } from '../../context/EduPlanContext';
import { DayOfWeek } from '../../types/eduplan';
import { EmptyState, SearchInput, SectionHeader } from '../common/UIPrimitives';

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

/* ===================== DATA SISWA (GURU) ===================== */
export const GuruStudentsView: React.FC = () => {
  const { currentUser, db } = useEduPlan();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');

  const taughtClasses = useMemo(() => {
    if (!currentUser) return [];
    const ids = new Set<string>();
    db.teachingAssignments
      .filter((t) => t.teacherId === currentUser.id)
      .forEach((t) => ids.add(t.classId));
    db.schedules
      .filter((s) => s.teacherId === currentUser.id)
      .forEach((s) => ids.add(s.classId));
    return db.classes.filter((c) => ids.has(c.id));
  }, [db.teachingAssignments, db.schedules, db.classes, currentUser]);

  const students = useMemo(() => {
    const allowedIds = new Set(taughtClasses.map((c) => c.id));
    const q = search.trim().toLowerCase();
    return db.users
      .filter((u) => u.role === 'SISWA' && u.classId && allowedIds.has(u.classId))
      .filter((u) => (classFilter === 'ALL' ? true : u.classId === classFilter))
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.identifier.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      );
  }, [db.users, taughtClasses, classFilter, search]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Data Siswa Kelas Ajar"
        description="Daftar lengkap siswa pada kelas yang Anda ampu beserta progres tugas dan rata-rata nilai."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari nama siswa atau NIS..."
          className="flex-1"
        />
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
        >
          <option value="ALL">Semua Kelas Ajar ({taughtClasses.length})</option>
          {taughtClasses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {students.length === 0 ? (
        <EmptyState
          title="Tidak ada siswa ditemukan"
          description="Pastikan Anda telah ditugaskan pada kelas terkait oleh Administrator."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">NIS</th>
                  <th className="py-3.5 px-4">Nama Siswa</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4 text-right">Tugas Terkumpul</th>
                  <th className="py-3.5 px-5 text-right">Rata-Rata Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {students.map((stu) => {
                  const cls = db.classes.find((c) => c.id === stu.classId);
                  const myTaskIds = new Set(
                    db.assignments
                      .filter((a) => a.teacherId === currentUser?.id && a.classId === stu.classId)
                      .map((a) => a.id)
                  );
                  const subs = db.submissions.filter(
                    (s) => s.studentId === stu.id && myTaskIds.has(s.assignmentId)
                  );
                  const graded = subs.filter((s) => s.status === 'DINILAI' && typeof s.score === 'number');
                  const avg =
                    graded.length > 0
                      ? Math.round((graded.reduce((a, b) => a + (b.score || 0), 0) / graded.length) * 10) / 10
                      : null;

                  return (
                    <tr key={stu.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-5 font-mono-num text-xs text-[#A1A1AA]">
                        {stu.identifier}
                      </td>
                      <td className="py-3 px-4 font-medium text-white">{stu.name}</td>
                      <td className="py-3 px-4 text-xs text-[#3B82F6] font-medium">
                        {cls?.name || '-'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#A1A1AA]">{stu.email}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-white">
                        {subs.length} / {myTaskIds.size}
                      </td>
                      <td className="py-3 px-5 text-right font-mono-num font-semibold text-[#22C55E]">
                        {avg !== null ? avg : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

/* ===================== JADWAL MENGAJAR (GURU) ===================== */
export const GuruScheduleView: React.FC = () => {
  const { currentUser, db } = useEduPlan();
  const [dayFilter, setDayFilter] = useState<'ALL' | DayOfWeek>('ALL');

  const schedules = useMemo(() => {
    return db.schedules
      .filter((s) => s.teacherId === currentUser?.id)
      .filter((s) => (dayFilter === 'ALL' ? true : s.day === dayFilter))
      .sort((a, b) => {
        const dDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
        if (dDiff !== 0) return dDiff;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [db.schedules, currentUser, dayFilter]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Jadwal Mengajar Mingguan"
        description="Jadwal tatap muka dan ruang kelas sesuai pembagian mata pelajaran Anda."
      />

      <div className="inline-flex flex-wrap rounded-lg bg-[#1C1C24] p-1 border border-white/10">
        <button
          type="button"
          onClick={() => setDayFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            dayFilter === 'ALL' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
          }`}
        >
          Semua Hari
        </button>
        {DAYS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDayFilter(d)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              dayFilter === d ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {schedules.length === 0 ? (
        <EmptyState
          title="Belum ada jadwal mengajar"
          description="Jadwal mengajar Anda akan muncul di sini setelah diatur oleh Administrator."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {schedules.map((sch) => {
            const cls = db.classes.find((c) => c.id === sch.classId);
            const sub = db.subjects.find((s) => s.id === sch.subjectId);
            return (
              <div
                key={sch.id}
                className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#3B82F6]">{sch.day}</span>
                  <span className="font-mono-num text-[#A1A1AA]">
                    {sch.startTime} - {sch.endTime}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    {sub?.name || '-'}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Kelas {cls?.name || '-'} · {sch.room}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
