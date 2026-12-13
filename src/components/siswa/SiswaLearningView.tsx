import React, { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { DayOfWeek } from '../../types/eduplan';
import { formatDateID } from '../../utils/formatters';
import {
  AttachmentButton,
  EmptyState,
  SearchInput,
  SectionHeader,
} from '../common/UIPrimitives';

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

/* ===================== JADWAL PELAJARAN (SISWA) ===================== */
export const SiswaScheduleView: React.FC = () => {
  const { currentUser, db } = useEduPlan();
  const [dayFilter, setDayFilter] = useState<'ALL' | DayOfWeek>('ALL');
  const myClass = db.classes.find((c) => c.id === currentUser?.classId);

  const schedules = useMemo(() => {
    return db.schedules
      .filter((s) => s.classId === currentUser?.classId)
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
        title={`Jadwal Pelajaran ${myClass?.name || ''}`}
        description="Jadwal pembelajaran mingguan beserta ruang kelas dan guru pengajar mata pelajaran."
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
          title="Belum ada jadwal pada hari ini"
          description="Pilih hari lain untuk melihat jadwal kelas Anda."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Hari</th>
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Mata Pelajaran</th>
                  <th className="py-3.5 px-4">Guru Pengajar</th>
                  <th className="py-3.5 px-5">Ruang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {schedules.map((sch) => {
                  const sub = db.subjects.find((s) => s.id === sch.subjectId);
                  const tch = db.users.find((u) => u.id === sch.teacherId);
                  return (
                    <tr key={sch.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white">{sch.day}</td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-[#3B82F6]">
                        {sch.startTime} - {sch.endTime}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-white">{sub?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{tch?.name || '-'}</td>
                      <td className="py-3.5 px-5 text-xs text-[#A1A1AA]">{sch.room}</td>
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

/* ===================== MATERI PEMBELAJARAN (SISWA) ===================== */
export const SiswaMaterialsView: React.FC = () => {
  const { currentUser, db } = useEduPlan();
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');

  const classMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.materials
      .filter((m) => m.classId === currentUser?.classId)
      .filter((m) => (subjectFilter === 'ALL' ? true : m.subjectId === subjectFilter))
      .filter((m) => !q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q));
  }, [db.materials, currentUser, subjectFilter, search]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Materi Pembelajaran"
        description="Akses dan unduh bahan ajar yang dibagikan oleh guru untuk kelas Anda."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari judul materi atau topik..."
          className="flex-1"
        />
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
        >
          <option value="ALL">Semua Mata Pelajaran</option>
          {db.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {classMaterials.length === 0 ? (
        <EmptyState
          title="Belum ada materi pembelajaran"
          description="Materi dari guru akan muncul di halaman ini begitu dipublikasikan."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classMaterials.map((mat) => {
            const sub = db.subjects.find((s) => s.id === mat.subjectId);
            const tch = db.users.find((u) => u.id === mat.teacherId);
            return (
              <div
                key={mat.id}
                className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#3B82F6] font-medium">
                    {sub?.name} · <span className="text-[#A1A1AA]">{tch?.name}</span> ·{' '}
                    <span className="text-[#A1A1AA] font-mono-num">{formatDateID(mat.createdAt)}</span>
                  </p>
                  <h3 className="font-display text-base font-bold text-white">{mat.title}</h3>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">{mat.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.06]">
                  {mat.attachment && <AttachmentButton attachment={mat.attachment} />}
                  {mat.externalUrl && (
                    <a
                      href={mat.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101014] px-3 py-1.5 text-xs text-[#EC4899] hover:border-[#EC4899]/50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Buka Referensi</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
