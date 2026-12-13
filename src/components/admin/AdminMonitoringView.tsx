import React, { useMemo, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { Assignment, Submission } from '../../types/eduplan';
import { downloadCSV } from '../../utils/fileStorage';
import { formatDateTimeID, isOverdue } from '../../utils/formatters';
import {
  AttachmentButton,
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
  StatCard,
  StatusLabel,
} from '../common/UIPrimitives';

/* ===================== DATA TUGAS (ADMIN) ===================== */
export const AdminTasksView: React.FC = () => {
  const { db } = useEduPlan();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [selectedTask, setSelectedTask] = useState<Assignment | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.assignments
      .filter((a) => (classFilter === 'ALL' ? true : a.classId === classFilter))
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q));
  }, [db.assignments, classFilter, search]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Monitoring Data Tugas"
        description="Pantau seluruh tugas pembelajaran yang dibuat oleh guru di setiap kelas dan mata pelajaran."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari judul tugas atau deskripsi..."
          className="flex-1"
        />
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
        >
          <option value="ALL">Semua Kelas</option>
          {db.classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada tugas yang cocok"
          description="Belum ada tugas yang dibuat guru atau filter pencarian tidak ditemukan."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Judul Tugas</th>
                  <th className="py-3.5 px-4">Kelas · Mapel</th>
                  <th className="py-3.5 px-4">Guru Pembuat</th>
                  <th className="py-3.5 px-4">Batas Waktu</th>
                  <th className="py-3.5 px-4">Terkumpul</th>
                  <th className="py-3.5 px-5 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filtered.map((a) => {
                  const cls = db.classes.find((c) => c.id === a.classId);
                  const sub = db.subjects.find((s) => s.id === a.subjectId);
                  const tch = db.users.find((u) => u.id === a.teacherId);
                  const totalStudents = db.users.filter(
                    (u) => u.role === 'SISWA' && u.classId === a.classId
                  ).length;
                  const submCount = db.submissions.filter((s) => s.assignmentId === a.id).length;
                  const overdue = isOverdue(a.dueDate);

                  return (
                    <tr key={a.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white max-w-xs truncate">
                        {a.title}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">
                        {cls?.name} · {sub?.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{tch?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs font-mono-num">
                        <StatusLabel
                          tone={overdue ? 'danger' : 'info'}
                          text={formatDateTimeID(a.dueDate)}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono-num text-white">
                        {submCount} / {totalStudents}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTask(a)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#3B82F6] hover:border-[#3B82F6]/50 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Lihat</span>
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
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || 'Detail Tugas'}
      >
        {selectedTask && (
          <div className="space-y-4 text-sm">
            <div className="text-xs text-[#A1A1AA] space-y-1">
              <p>
                Kelas: <span className="text-white font-medium">{db.classes.find((c) => c.id === selectedTask.classId)?.name}</span>
              </p>
              <p>
                Mata Pelajaran: <span className="text-white font-medium">{db.subjects.find((s) => s.id === selectedTask.subjectId)?.name}</span>
              </p>
              <p>
                Batas Waktu: <span className="text-white font-mono-num">{formatDateTimeID(selectedTask.dueDate)}</span>
              </p>
            </div>
            <div className="rounded-lg bg-[#101014] border border-white/10 p-4 text-xs text-white/90 leading-relaxed">
              {selectedTask.description}
            </div>
            {selectedTask.attachment && (
              <div>
                <p className="text-xs text-[#A1A1AA] mb-2">Lampiran Guru:</p>
                <AttachmentButton attachment={selectedTask.attachment} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ===================== DATA PENGUMPULAN (ADMIN) ===================== */
export const AdminSubmissionsView: React.FC = () => {
  const { db, toggleSubmissionLock } = useEduPlan();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MENUNGGU' | 'DINILAI'>('ALL');
  const [inspecting, setInspecting] = useState<Submission | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.submissions
      .filter((s) => (statusFilter === 'ALL' ? true : s.status === statusFilter))
      .filter((s) => {
        if (!q) return true;
        const student = db.users.find((u) => u.id === s.studentId)?.name.toLowerCase() || '';
        const task = db.assignments.find((a) => a.id === s.assignmentId)?.title.toLowerCase() || '';
        return student.includes(q) || task.includes(q);
      });
  }, [db.submissions, db.users, db.assignments, statusFilter, search]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Monitoring Pengumpulan Tugas"
        description="Lacak jawaban tugas siswa, status pemeriksaan guru, serta kunci nilai final agar tidak diubah tanpa prosedur."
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
          <option value="ALL">Semua Status</option>
          <option value="MENUNGGU">Menunggu Penilaian</option>
          <option value="DINILAI">Sudah Dinilai</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada pengumpulan tugas"
          description="Data pengumpulan tugas siswa akan muncul di sini."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Siswa</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Tugas</th>
                  <th className="py-3.5 px-4">Waktu Kirim</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Nilai</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filtered.map((s) => {
                  const student = db.users.find((u) => u.id === s.studentId);
                  const cls = db.classes.find((c) => c.id === s.classId);
                  const task = db.assignments.find((a) => a.id === s.assignmentId);
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white">
                        {student?.name || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{cls?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-white max-w-xs truncate">
                        {task?.title || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA] font-mono-num">
                        {formatDateTimeID(s.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel
                          tone={s.status === 'DINILAI' ? 'success' : 'warning'}
                          text={
                            s.status === 'DINILAI'
                              ? s.isLocked
                                ? 'Dinilai (Terkunci)'
                                : 'Sudah Dinilai'
                              : 'Menunggu'
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono-num font-semibold text-white">
                        {s.score !== undefined ? s.score : '-'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {s.status === 'DINILAI' && (
                            <button
                              type="button"
                              onClick={() => toggleSubmissionLock(s.id)}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                                s.isLocked
                                  ? 'border-[#EC4899]/40 text-[#EC4899] hover:bg-[#EC4899]/10'
                                  : 'border-white/10 text-[#A1A1AA] hover:text-white'
                              }`}
                            >
                              {s.isLocked ? 'Buka Kunci' : 'Kunci Nilai'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInspecting(s)}
                            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#3B82F6] hover:border-[#3B82F6]/50 cursor-pointer"
                          >
                            Periksa
                          </button>
                        </div>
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
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title="Detail Pengumpulan Siswa"
      >
        {inspecting && (
          <div className="space-y-4 text-sm">
            <div className="text-xs text-[#A1A1AA] space-y-1">
              <p>
                Siswa: <span className="text-white font-semibold">{db.users.find((u) => u.id === inspecting.studentId)?.name}</span>
              </p>
              <p>
                Tugas: <span className="text-white">{db.assignments.find((a) => a.id === inspecting.assignmentId)?.title}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#A1A1AA] mb-1.5">Jawaban Teks:</p>
              <div className="rounded-lg bg-[#101014] border border-white/10 p-3.5 text-xs text-white/90 leading-relaxed">
                {inspecting.textAnswer || 'Tidak ada jawaban teks.'}
              </div>
            </div>
            {inspecting.attachment && (
              <div>
                <p className="text-xs text-[#A1A1AA] mb-1.5">Lampiran Berkas:</p>
                <AttachmentButton attachment={inspecting.attachment} />
              </div>
            )}
            {inspecting.status === 'DINILAI' && (
              <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/25 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-[#22C55E] font-mono-num">
                  Nilai: {inspecting.score}
                </p>
                <p className="text-white/90">
                  Komentar Guru: {inspecting.teacherComment || '-'}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ===================== REKAP NILAI (ADMIN) ===================== */
export const AdminGradesView: React.FC = () => {
  const { db } = useEduPlan();
  const [classFilter, setClassFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const studentRecap = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.users
      .filter((u) => u.role === 'SISWA')
      .filter((u) => (classFilter === 'ALL' ? true : u.classId === classFilter))
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.identifier.toLowerCase().includes(q))
      .map((student) => {
        const graded = db.submissions.filter(
          (s) => s.studentId === student.id && s.status === 'DINILAI' && typeof s.score === 'number'
        );
        const totalSubmitted = db.submissions.filter((s) => s.studentId === student.id).length;
        const avg =
          graded.length > 0
            ? Math.round((graded.reduce((acc, s) => acc + (s.score || 0), 0) / graded.length) * 10) / 10
            : null;
        const cls = db.classes.find((c) => c.id === student.classId);
        return { student, cls, totalSubmitted, gradedCount: graded.length, avg };
      });
  }, [db.users, db.submissions, db.classes, classFilter, search]);

  const handleExport = () => {
    downloadCSV(
      'rekap_nilai_eduplan_mpi.csv',
      ['NIS', 'Nama Siswa', 'Kelas', 'Tugas Terkumpul', 'Tugas Dinilai', 'Rata-Rata Nilai', 'Status KKM'],
      studentRecap.map((r) => [
        r.student.identifier,
        r.student.name,
        r.cls?.name || '-',
        r.totalSubmitted,
        r.gradedCount,
        r.avg ?? '-',
        r.avg === null ? 'Belum Ada Nilai' : r.avg >= db.settings.defaultKkm ? 'Tuntas' : 'Perlu Bimbingan',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Rekap Nilai Siswa"
        description={`Rekapitulasi nilai tugas siswa dibandingkan dengan KKM standar (${db.settings.defaultKkm}).`}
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
          <option value="ALL">Semua Kelas</option>
          {db.classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                <th className="py-3.5 px-5">NIS</th>
                <th className="py-3.5 px-4">Nama Siswa</th>
                <th className="py-3.5 px-4">Kelas</th>
                <th className="py-3.5 px-4 text-right">Terkumpul</th>
                <th className="py-3.5 px-4 text-right">Dinilai</th>
                <th className="py-3.5 px-4 text-right">Rata-Rata</th>
                <th className="py-3.5 px-5">Status KKM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {studentRecap.map((r) => (
                <tr key={r.student.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-5 font-mono-num text-xs text-[#A1A1AA]">
                    {r.student.identifier}
                  </td>
                  <td className="py-3 px-4 font-medium text-white">{r.student.name}</td>
                  <td className="py-3 px-4 text-xs text-[#A1A1AA]">{r.cls?.name || '-'}</td>
                  <td className="py-3 px-4 text-right font-mono-num text-xs text-white">
                    {r.totalSubmitted}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num text-xs text-white">
                    {r.gradedCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num font-semibold text-white">
                    {r.avg !== null ? r.avg : '-'}
                  </td>
                  <td className="py-3 px-5">
                    {r.avg === null ? (
                      <StatusLabel tone="neutral" text="Belum Ada Nilai" />
                    ) : r.avg >= db.settings.defaultKkm ? (
                      <StatusLabel tone="success" text="Tuntas" />
                    ) : (
                      <StatusLabel tone="danger" text="Di Bawah KKM" />
                    )}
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

/* ===================== LAPORAN AKADEMIK (ADMIN) ===================== */
export const AdminReportsView: React.FC = () => {
  const { db } = useEduPlan();

  const classReports = useMemo(() => {
    return db.classes.map((cls) => {
      const students = db.users.filter((u) => u.role === 'SISWA' && u.classId === cls.id);
      const tasks = db.assignments.filter((a) => a.classId === cls.id);
      const subs = db.submissions.filter((s) => s.classId === cls.id);
      const gradedSubs = subs.filter((s) => s.status === 'DINILAI' && typeof s.score === 'number');
      const avgScore =
        gradedSubs.length > 0
          ? Math.round((gradedSubs.reduce((a, b) => a + (b.score || 0), 0) / gradedSubs.length) * 10) / 10
          : 0;
      const expectedSubs = students.length * tasks.length;
      const completionRate = expectedSubs > 0 ? Math.round((subs.length / expectedSubs) * 100) : 0;

      const attRecords = db.attendance.filter((a) => a.classId === cls.id);
      const presentCount = attRecords.filter((a) => a.status === 'Hadir').length;
      const attendanceRate =
        attRecords.length > 0 ? Math.round((presentCount / attRecords.length) * 100) : 100;

      return {
        cls,
        studentCount: students.length,
        materialCount: db.materials.filter((m) => m.classId === cls.id).length,
        taskCount: tasks.length,
        subCount: subs.length,
        avgScore,
        completionRate,
        attendanceRate,
      };
    });
  }, [db]);

  const globalGraded = db.submissions.filter((s) => s.status === 'DINILAI' && typeof s.score === 'number');
  const globalAvg =
    globalGraded.length > 0
      ? Math.round((globalGraded.reduce((a, b) => a + (b.score || 0), 0) / globalGraded.length) * 10) / 10
      : 0;

  const exportReport = () => {
    downloadCSV(
      'laporan_akademik_eduplan_mpi.csv',
      ['Kelas', 'Jumlah Siswa', 'Materi', 'Tugas', 'Pengumpulan', 'Ketercapaian (%)', 'Rata-Rata Nilai', 'Kehadiran (%)'],
      classReports.map((r) => [
        r.cls.name,
        r.studentCount,
        r.materialCount,
        r.taskCount,
        r.subCount,
        r.completionRate,
        r.avgScore,
        r.attendanceRate,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Laporan Akademik Sekolah"
        description={`Evaluasi capaian pembelajaran semester ${db.settings.semester} tahun ajaran ${db.settings.academicYear}.`}
        action={
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-2 rounded-lg bg-[#EC4899] px-4 py-2 text-sm font-semibold text-white hover:bg-[#EC4899]/90 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Unduh Laporan CSV</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Rata-Rata Nilai Sekolah"
          value={globalAvg}
          subtext={`Dari ${globalGraded.length} tugas dinilai`}
          icon={<Download className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Total Materi Terpublikasi"
          value={db.materials.length}
          subtext="Tersedia untuk seluruh kelas"
          icon={<Download className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Total Catatan Absensi"
          value={db.attendance.length}
          subtext="Rekam kehadiran tercatat"
          icon={<Download className="h-5 w-5" />}
          accent="pink"
        />
      </div>

      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08]">
          <h2 className="font-display text-base font-semibold text-white">
            Ringkasan Performa Per Kelas
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                <th className="py-3.5 px-5">Kelas</th>
                <th className="py-3.5 px-4 text-right">Siswa</th>
                <th className="py-3.5 px-4 text-right">Materi</th>
                <th className="py-3.5 px-4 text-right">Tugas</th>
                <th className="py-3.5 px-4 text-right">Terkumpul</th>
                <th className="py-3.5 px-4 text-right">Rata-Rata Nilai</th>
                <th className="py-3.5 px-5 text-right">Kehadiran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {classReports.map((r) => (
                <tr key={r.cls.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-semibold text-white">{r.cls.name}</td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#A1A1AA]">
                    {r.studentCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#A1A1AA]">
                    {r.materialCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#A1A1AA]">
                    {r.taskCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-white">
                    {r.subCount} ({r.completionRate}%)
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#3B82F6]">
                    {r.avgScore || '-'}
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono-num font-semibold text-[#22C55E]">
                    {r.attendanceRate}%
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
