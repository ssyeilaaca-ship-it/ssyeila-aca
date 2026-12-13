import React, { useEffect, useMemo, useState } from 'react';
import { Award, Download, Save } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { AttendanceStatus, Submission } from '../../types/eduplan';
import { downloadCSV } from '../../utils/fileStorage';
import { formatDateTimeID, getTodayISO } from '../../utils/formatters';
import {
  AttachmentButton,
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
  StatCard,
  StatusLabel,
} from '../common/UIPrimitives';

/* ===================== PENILAIAN (GURU) ===================== */
export const GuruGradingView: React.FC = () => {
  const { currentUser, db, gradeSubmission } = useEduPlan();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MENUNGGU' | 'DINILAI'>('ALL');
  const [gradingTarget, setGradingTarget] = useState<Submission | null>(null);
  const [score, setScore] = useState(85);
  const [comment, setComment] = useState('');

  const myAssignmentMap = useMemo(() => {
    const map = new Map<string, (typeof db.assignments)[number]>();
    db.assignments
      .filter((a) => a.teacherId === currentUser?.id)
      .forEach((a) => map.set(a.id, a));
    return map;
  }, [db.assignments, currentUser]);

  const submissions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.submissions
      .filter((s) => myAssignmentMap.has(s.assignmentId))
      .filter((s) => (statusFilter === 'ALL' ? true : s.status === statusFilter))
      .filter((s) => {
        if (!q) return true;
        const stu = db.users.find((u) => u.id === s.studentId)?.name.toLowerCase() || '';
        const asg = myAssignmentMap.get(s.assignmentId)?.title.toLowerCase() || '';
        return stu.includes(q) || asg.includes(q);
      });
  }, [db.submissions, db.users, myAssignmentMap, statusFilter, search]);

  const openModal = (sub: Submission) => {
    setGradingTarget(sub);
    setScore(sub.score ?? 85);
    setComment(sub.teacherComment || '');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingTarget) return;
    gradeSubmission(gradingTarget.id, Number(score), comment);
    setGradingTarget(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Penilaian Tugas Siswa"
        description="Periksa jawaban tugas yang masuk, berikan skor numerik, serta catatan umpan balik untuk siswa."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari nama siswa atau judul tugas..."
          className="flex-1"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'MENUNGGU' | 'DINILAI')}
          className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
        >
          <option value="ALL">Semua Pengumpulan ({submissions.length})</option>
          <option value="MENUNGGU">Menunggu Penilaian</option>
          <option value="DINILAI">Sudah Dinilai</option>
        </select>
      </div>

      {submissions.length === 0 ? (
        <EmptyState
          title="Tidak ada data penilaian"
          description="Belum ada pengumpulan tugas yang sesuai dengan filter saat ini."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Siswa</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Judul Tugas</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Nilai</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {submissions.map((s) => {
                  const stu = db.users.find((u) => u.id === s.studentId);
                  const cls = db.classes.find((c) => c.id === s.classId);
                  const asg = myAssignmentMap.get(s.assignmentId);
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white">{stu?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{cls?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-white max-w-xs truncate">
                        {asg?.title || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel
                          tone={s.status === 'DINILAI' ? 'success' : 'warning'}
                          text={
                            s.status === 'DINILAI'
                              ? s.isLocked
                                ? 'Terkunci'
                                : 'Dinilai'
                              : 'Menunggu'
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-white">
                        {s.score ?? '-'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={Boolean(s.isLocked)}
                          onClick={() => openModal(s)}
                          className="rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3B82F6]/90 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {s.isLocked ? 'Terkunci' : s.status === 'DINILAI' ? 'Ubah Nilai' : 'Beri Nilai'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(gradingTarget)}
        onClose={() => setGradingTarget(null)}
        title="Input Nilai & Komentar Guru"
      >
        {gradingTarget && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="text-xs text-[#A1A1AA] space-y-1">
              <p>
                Siswa:{' '}
                <span className="text-white font-semibold">
                  {db.users.find((u) => u.id === gradingTarget.studentId)?.name}
                </span>
              </p>
              <p>
                Dikumpulkan:{' '}
                <span className="font-mono-num text-white">
                  {formatDateTimeID(gradingTarget.submittedAt)}
                </span>
              </p>
            </div>
            <div className="rounded-lg bg-[#101014] border border-white/10 p-3.5 text-xs text-white/90 leading-relaxed">
              {gradingTarget.textAnswer || 'Tidak ada jawaban teks.'}
            </div>
            {gradingTarget.attachment && <AttachmentButton attachment={gradingTarget.attachment} />}

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">
                Skor Nilai (0 - {myAssignmentMap.get(gradingTarget.assignmentId)?.maxScore || 100})
              </label>
              <input
                type="number"
                min={0}
                max={myAssignmentMap.get(gradingTarget.assignmentId)?.maxScore || 100}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white font-mono-num"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Komentar Evaluasi</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tuliskan masukan konstruktif untuk siswa..."
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setGradingTarget(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#A1A1AA]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#0B0B0F] cursor-pointer"
              >
                Simpan Penilaian
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

/* ===================== ABSENSI SISWA (GURU) ===================== */
export const GuruAttendanceView: React.FC = () => {
  const { currentUser, db, saveAttendanceBatch } = useEduPlan();

  const myTeaching = useMemo(
    () => db.teachingAssignments.filter((t) => t.teacherId === currentUser?.id),
    [db.teachingAssignments, currentUser]
  );

  const classes = useMemo(() => {
    const ids = new Set(myTeaching.map((t) => t.classId));
    const list = db.classes.filter((c) => ids.has(c.id));
    return list.length > 0 ? list : db.classes;
  }, [db.classes, myTeaching]);

  const subjects = useMemo(() => {
    const ids = new Set(myTeaching.map((t) => t.subjectId));
    const list = db.subjects.filter((s) => ids.has(s.id));
    return list.length > 0 ? list : db.subjects;
  }, [db.subjects, myTeaching]);

  const [date, setDate] = useState(getTodayISO());
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');

  const students = useMemo(
    () => db.users.filter((u) => u.role === 'SISWA' && u.classId === classId),
    [db.users, classId]
  );

  const [draftStatuses, setDraftStatuses] = useState<
    Record<string, { status: AttendanceStatus; note: string }>
  >({});

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; note: string }> = {};
    for (const stu of students) {
      const existing = db.attendance.find(
        (a) =>
          a.date === date &&
          a.classId === classId &&
          a.subjectId === subjectId &&
          a.studentId === stu.id
      );
      next[stu.id] = {
        status: existing?.status || 'Hadir',
        note: existing?.note || '',
      };
    }
    setDraftStatuses(next);
  }, [date, classId, subjectId, students, db.attendance]);

  const handleSave = () => {
    if (!currentUser || students.length === 0) return;
    const batch = students.map((stu) => ({
      date,
      classId,
      subjectId,
      teacherId: currentUser.id,
      studentId: stu.id,
      status: draftStatuses[stu.id]?.status || 'Hadir',
      note: draftStatuses[stu.id]?.note || '',
    }));
    saveAttendanceBatch(batch);
  };

  const statusCounts = useMemo(() => {
    const counts = { Hadir: 0, Izin: 0, Sakit: 0, Alpha: 0 };
    Object.values(draftStatuses).forEach((item) => {
      counts[item.status]++;
    });
    return counts;
  }, [draftStatuses]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Absensi Kehadiran Siswa"
        description="Catat kehadiran siswa per pertemuan berdasarkan tanggal, kelas, dan mata pelajaran."
        action={
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#0B0B0F] hover:bg-[#22C55E]/90 cursor-pointer whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>Simpan Absensi</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="block text-xs text-[#A1A1AA]">Tanggal Pertemuan</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white font-mono-num"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs text-[#A1A1AA]">Kelas</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs text-[#A1A1AA]">Mata Pelajaran</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[#A1A1AA]">
        <span>
          Hadir: <strong className="text-[#22C55E] font-mono-num">{statusCounts.Hadir}</strong>
        </span>
        <span>·</span>
        <span>
          Izin: <strong className="text-[#3B82F6] font-mono-num">{statusCounts.Izin}</strong>
        </span>
        <span>·</span>
        <span>
          Sakit: <strong className="text-amber-400 font-mono-num">{statusCounts.Sakit}</strong>
        </span>
        <span>·</span>
        <span>
          Alpha: <strong className="text-[#EC4899] font-mono-num">{statusCounts.Alpha}</strong>
        </span>
      </div>

      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                <th className="py-3.5 px-5">NIS</th>
                <th className="py-3.5 px-4">Nama Siswa</th>
                <th className="py-3.5 px-4">Status Kehadiran</th>
                <th className="py-3.5 px-5">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {students.map((stu) => {
                const entry = draftStatuses[stu.id] || { status: 'Hadir', note: '' };
                return (
                  <tr key={stu.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-5 font-mono-num text-xs text-[#A1A1AA]">
                      {stu.identifier}
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{stu.name}</td>
                    <td className="py-3 px-4">
                      <div className="inline-flex rounded-lg bg-[#101014] p-1 border border-white/10">
                        {(['Hadir', 'Izin', 'Sakit', 'Alpha'] as AttendanceStatus[]).map((st) => {
                          const active = entry.status === st;
                          const activeClass =
                            st === 'Hadir'
                              ? 'bg-[#22C55E] text-[#0B0B0F]'
                              : st === 'Izin'
                              ? 'bg-[#3B82F6] text-white'
                              : st === 'Sakit'
                              ? 'bg-amber-500 text-[#0B0B0F]'
                              : 'bg-[#EC4899] text-white';
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setDraftStatuses((prev) => ({
                                  ...prev,
                                  [stu.id]: { ...entry, status: st },
                                }))
                              }
                              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                active ? activeClass : 'text-[#A1A1AA] hover:text-white'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-5">
                      <input
                        type="text"
                        value={entry.note}
                        onChange={(e) =>
                          setDraftStatuses((prev) => ({
                            ...prev,
                            [stu.id]: { ...entry, note: e.target.value },
                          }))
                        }
                        placeholder="Catatan opsional..."
                        className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-1.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                      />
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

/* ===================== LAPORAN PEMBELAJARAN (GURU) ===================== */
export const GuruReportView: React.FC = () => {
  const { currentUser, db } = useEduPlan();

  const myTasks = db.assignments.filter((a) => a.teacherId === currentUser?.id);
  const myMaterials = db.materials.filter((m) => m.teacherId === currentUser?.id);
  const myTaskIds = new Set(myTasks.map((a) => a.id));
  const mySubs = db.submissions.filter((s) => myTaskIds.has(s.assignmentId));
  const graded = mySubs.filter((s) => s.status === 'DINILAI' && typeof s.score === 'number');
  const avgScore =
    graded.length > 0
      ? Math.round((graded.reduce((a, b) => a + (b.score || 0), 0) / graded.length) * 10) / 10
      : 0;

  const taskSummary = myTasks.map((t) => {
    const cls = db.classes.find((c) => c.id === t.classId);
    const sub = db.subjects.find((s) => s.id === t.subjectId);
    const totalStu = db.users.filter((u) => u.role === 'SISWA' && u.classId === t.classId).length;
    const subs = db.submissions.filter((s) => s.assignmentId === t.id);
    const g = subs.filter((s) => s.status === 'DINILAI' && typeof s.score === 'number');
    const avg =
      g.length > 0
        ? Math.round((g.reduce((a, b) => a + (b.score || 0), 0) / g.length) * 10) / 10
        : '-';
    return { t, cls, sub, totalStu, subsCount: subs.length, gradedCount: g.length, avg };
  });

  const handleExport = () => {
    downloadCSV(
      'laporan_pembelajaran_guru.csv',
      ['Tugas', 'Kelas', 'Mata Pelajaran', 'Total Siswa', 'Terkumpul', 'Dinilai', 'Rata-Rata Nilai'],
      taskSummary.map((r) => [
        r.t.title,
        r.cls?.name || '-',
        r.sub?.name || '-',
        r.totalStu,
        r.subsCount,
        r.gradedCount,
        r.avg,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Laporan Pembelajaran Guru"
        description="Rekapitulasi efektivitas pengajaran, distribusi materi, serta capaian nilai tugas pada kelas yang Anda ampu."
        action={
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor CSV</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Materi Diunggah"
          value={myMaterials.length}
          subtext="Bahan ajar aktif"
          icon={<Award className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Total Pengumpulan Masuk"
          value={mySubs.length}
          subtext={`${graded.length} sudah dinilai`}
          icon={<Award className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Rata-Rata Nilai Kelas"
          value={avgScore || '-'}
          subtext="Berdasarkan tugas dinilai"
          icon={<Award className="h-5 w-5" />}
          accent="pink"
        />
      </div>

      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                <th className="py-3.5 px-5">Judul Tugas</th>
                <th className="py-3.5 px-4">Kelas · Mapel</th>
                <th className="py-3.5 px-4 text-right">Terkumpul</th>
                <th className="py-3.5 px-4 text-right">Dinilai</th>
                <th className="py-3.5 px-5 text-right">Rata-Rata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {taskSummary.map((r) => (
                <tr key={r.t.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-medium text-white">{r.t.title}</td>
                  <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">
                    {r.cls?.name} · {r.sub?.name}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-xs text-white">
                    {r.subsCount} / {r.totalStu}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-xs text-white">
                    {r.gradedCount}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono-num font-semibold text-[#22C55E]">
                    {r.avg}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
