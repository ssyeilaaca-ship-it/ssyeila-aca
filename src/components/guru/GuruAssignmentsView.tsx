import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { Assignment, FileAttachmentMeta, Submission } from '../../types/eduplan';
import { saveUploadedFile } from '../../utils/fileStorage';
import { formatDateTimeID, isOverdue } from '../../utils/formatters';
import {
  AttachmentButton,
  ConfirmDialog,
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
  StatusLabel,
} from '../common/UIPrimitives';

/* ===================== MANAJEMEN TUGAS (GURU) ===================== */
export const GuruAssignmentsView: React.FC = () => {
  const { currentUser, db, createAssignment, updateAssignment, deleteAssignment, showToast } =
    useEduPlan();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);

  const myTeaching = useMemo(
    () => db.teachingAssignments.filter((t) => t.teacherId === currentUser?.id),
    [db.teachingAssignments, currentUser]
  );

  const availableClasses = useMemo(() => {
    const ids = new Set(myTeaching.map((t) => t.classId));
    const list = db.classes.filter((c) => ids.has(c.id));
    return list.length > 0 ? list : db.classes;
  }, [db.classes, myTeaching]);

  const availableSubjects = useMemo(() => {
    const ids = new Set(myTeaching.map((t) => t.subjectId));
    const list = db.subjects.filter((s) => ids.has(s.id));
    return list.length > 0 ? list : db.subjects;
  }, [db.subjects, myTeaching]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [maxScore, setMaxScore] = useState(100);
  const [attachment, setAttachment] = useState<FileAttachmentMeta | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const myTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.assignments
      .filter((a) => a.teacherId === currentUser?.id)
      .filter((a) => (classFilter === 'ALL' ? true : a.classId === classFilter))
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q));
  }, [db.assignments, currentUser, classFilter, search]);

  const openModal = (asg?: Assignment) => {
    setErr(null);
    if (asg) {
      setEditing(asg);
      setTitle(asg.title);
      setDescription(asg.description);
      setClassId(asg.classId);
      setSubjectId(asg.subjectId);
      setDueDate(asg.dueDate.slice(0, 16));
      setMaxScore(asg.maxScore);
      setAttachment(asg.attachment);
    } else {
      setEditing(null);
      setTitle('');
      setDescription('');
      setClassId(availableClasses[0]?.id || '');
      setSubjectId(availableSubjects[0]?.id || '');
      const nextWeek = new Date(Date.now() + 5 * 86400000);
      setDueDate(nextWeek.toISOString().slice(0, 16));
      setMaxScore(100);
      setAttachment(undefined);
    }
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const meta = await saveUploadedFile(file);
      setAttachment(meta);
      showToast(`Lampiran "${file.name}" ditambahkan.`, 'info');
    } catch {
      setErr('Gagal membaca berkas lampiran.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!title.trim() || !description.trim() || !classId || !subjectId || !dueDate) {
      setErr('Judul, deskripsi, kelas, mata pelajaran, dan batas waktu wajib diisi.');
      return;
    }
    const isoDue = new Date(dueDate).toISOString();
    if (editing) {
      updateAssignment(editing.id, {
        title: title.trim(),
        description: description.trim(),
        classId,
        subjectId,
        dueDate: isoDue,
        maxScore: Number(maxScore),
        attachment,
      });
    } else {
      createAssignment({
        title: title.trim(),
        description: description.trim(),
        classId,
        subjectId,
        teacherId: currentUser.id,
        dueDate: isoDue,
        maxScore: Number(maxScore),
        attachment,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Manajemen Tugas Siswa"
        description="Buat tugas baru, atur batas waktu pengumpulan, dan pantau jumlah siswa yang telah mengumpulkan."
        action={
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Tugas</span>
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari judul atau deskripsi tugas..."
          className="flex-1"
        />
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white"
        >
          <option value="ALL">Semua Kelas</option>
          {availableClasses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {myTasks.length === 0 ? (
        <EmptyState
          title="Belum ada tugas dibuat"
          description="Klik tombol Buat Tugas untuk memberikan penugasan baru kepada siswa."
          action={
            <button
              type="button"
              onClick={() => openModal()}
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white"
            >
              Buat Tugas Pertama
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {myTasks.map((task) => {
            const cls = db.classes.find((c) => c.id === task.classId);
            const sub = db.subjects.find((s) => s.id === task.subjectId);
            const totalStudents = db.users.filter(
              (u) => u.role === 'SISWA' && u.classId === task.classId
            ).length;
            const subsCount = db.submissions.filter((s) => s.assignmentId === task.id).length;
            const pct = totalStudents > 0 ? Math.round((subsCount / totalStudents) * 100) : 0;
            const overdue = isOverdue(task.dueDate);

            return (
              <div
                key={task.id}
                className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#3B82F6] font-medium">
                      {cls?.name} · {sub?.name} · Nilai Maks {task.maxScore}
                    </p>
                    <h3 className="font-display text-base font-bold text-white">{task.title}</h3>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-3xl">
                      {task.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openModal(task)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#3B82F6] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#EC4899] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/[0.06] text-xs">
                  <div className="flex items-center gap-4 flex-wrap">
                    <StatusLabel
                      tone={overdue ? 'danger' : 'info'}
                      text={`Tenggat: ${formatDateTimeID(task.dueDate)}`}
                    />
                    {task.attachment && <AttachmentButton attachment={task.attachment} />}
                  </div>

                  <div className="flex items-center gap-3 min-w-[180px]">
                    <div className="flex-1 h-2 rounded-full bg-[#101014] overflow-hidden">
                      <div
                        className="h-full bg-[#22C55E] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-white font-medium">
                      {subsCount}/{totalStudents}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Tugas Siswa' : 'Buat Tugas Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {err && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3 py-2 text-xs text-[#EC4899]">
              {err}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Judul Tugas</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Latihan Soal Trigonometri"
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Kelas</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
              >
                {availableClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Mata Pelajaran</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
              >
                {availableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Batas Waktu Pengumpulan</label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Nilai Maksimal</label>
              <input
                type="number"
                min={10}
                max={100}
                value={maxScore}
                onChange={(e) => setMaxScore(Number(e.target.value))}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Instruksi &amp; Deskripsi Tugas</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Lampiran Soal (Opsional)</label>
            <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-[#101014] px-4 py-3 text-xs text-[#A1A1AA] hover:border-[#3B82F6]/60 cursor-pointer">
              <Upload className="h-4 w-4 text-[#3B82F6]" />
              <span>
                {uploading
                  ? 'Memproses berkas...'
                  : attachment
                  ? `Terpilih: ${attachment.fileName}`
                  : 'Unggah berkas soal / panduan'}
              </span>
              <input type="file" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#A1A1AA]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              {editing ? 'Simpan Perubahan' : 'Terbitkan Tugas'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Tugas"
        message={`Hapus tugas "${deleteTarget?.title}"? Seluruh data pengumpulan terkait juga akan dihapus.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteAssignment(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

/* ===================== PENGUMPULAN TUGAS (GURU) ===================== */
export const GuruSubmissionsMonitorView: React.FC = () => {
  const { currentUser, db, gradeSubmission } = useEduPlan();
  const myTasks = useMemo(
    () => db.assignments.filter((a) => a.teacherId === currentUser?.id),
    [db.assignments, currentUser]
  );

  const [selectedTaskId, setSelectedTaskId] = useState(myTasks[0]?.id || '');
  const [viewMode, setViewMode] = useState<'SUBMITTED' | 'MISSING'>('SUBMITTED');
  const [inspectSub, setInspectSub] = useState<Submission | null>(null);
  const [score, setScore] = useState(85);
  const [comment, setComment] = useState('');

  const activeTask = myTasks.find((t) => t.id === selectedTaskId) || myTasks[0];

  const classStudents = useMemo(() => {
    if (!activeTask) return [];
    return db.users.filter((u) => u.role === 'SISWA' && u.classId === activeTask.classId);
  }, [db.users, activeTask]);

  const submittedList = useMemo(() => {
    if (!activeTask) return [];
    return db.submissions.filter((s) => s.assignmentId === activeTask.id);
  }, [db.submissions, activeTask]);

  const missingStudents = useMemo(() => {
    const submittedIds = new Set(submittedList.map((s) => s.studentId));
    return classStudents.filter((stu) => !submittedIds.has(stu.id));
  }, [classStudents, submittedList]);

  const openInspect = (sub: Submission) => {
    setInspectSub(sub);
    setScore(sub.score ?? 85);
    setComment(sub.teacherComment || '');
  };

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectSub) return;
    gradeSubmission(inspectSub.id, Number(score), comment);
    setInspectSub(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Pantauan Pengumpulan Tugas"
        description="Lihat daftar siswa yang sudah mengumpulkan maupun yang belum mengumpulkan pada setiap tugas."
      />

      {myTasks.length === 0 ? (
        <EmptyState
          title="Belum ada tugas"
          description="Buat tugas terlebih dahulu pada menu Manajemen Tugas untuk memantau pengumpulan."
        />
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <select
              value={activeTask?.id || ''}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="flex-1 rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2.5 text-sm text-white"
            >
              {myTasks.map((t) => {
                const cls = db.classes.find((c) => c.id === t.classId);
                return (
                  <option key={t.id} value={t.id}>
                    {t.title} ({cls?.name})
                  </option>
                );
              })}
            </select>

            <div className="inline-flex rounded-lg bg-[#1C1C24] p-1 border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('SUBMITTED')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'SUBMITTED'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Sudah Mengumpulkan ({submittedList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('MISSING')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'MISSING'
                    ? 'bg-[#EC4899] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Belum Mengumpulkan ({missingStudents.length})</span>
              </button>
            </div>
          </div>

          {viewMode === 'SUBMITTED' ? (
            submittedList.length === 0 ? (
              <EmptyState
                title="Belum ada siswa yang mengumpulkan"
                description="Jawaban siswa yang terkumpul akan tampil secara otomatis di tabel ini."
              />
            ) : (
              <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                        <th className="py-3.5 px-5">Nama Siswa</th>
                        <th className="py-3.5 px-4">Waktu Kirim</th>
                        <th className="py-3.5 px-4">Ringkasan Jawaban</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Nilai</th>
                        <th className="py-3.5 px-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-sm">
                      {submittedList.map((s) => {
                        const stu = db.users.find((u) => u.id === s.studentId);
                        return (
                          <tr key={s.id} className="hover:bg-white/[0.02]">
                            <td className="py-3.5 px-5 font-medium text-white">
                              {stu?.name || '-'}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#A1A1AA] font-mono-num">
                              {formatDateTimeID(s.submittedAt)}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#A1A1AA] max-w-xs truncate">
                              {s.textAnswer || s.attachment?.fileName || '-'}
                            </td>
                            <td className="py-3.5 px-4">
                              <StatusLabel
                                tone={s.status === 'DINILAI' ? 'success' : 'warning'}
                                text={s.status === 'DINILAI' ? 'Sudah Dinilai' : 'Menunggu'}
                              />
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-white">
                              {s.score ?? '-'}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => openInspect(s)}
                                className="rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3B82F6]/90 cursor-pointer"
                              >
                                Periksa &amp; Nilai
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ) : (
            <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                      <th className="py-3.5 px-5">NIS</th>
                      <th className="py-3.5 px-4">Nama Siswa</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-sm">
                    {missingStudents.map((stu) => (
                      <tr key={stu.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-5 font-mono-num text-xs text-[#A1A1AA]">
                          {stu.identifier}
                        </td>
                        <td className="py-3 px-4 font-medium text-white">{stu.name}</td>
                        <td className="py-3 px-4 text-xs text-[#A1A1AA]">{stu.email}</td>
                        <td className="py-3 px-5">
                          <StatusLabel tone="danger" text="Belum Mengumpulkan" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(inspectSub)}
        onClose={() => setInspectSub(null)}
        title="Pemeriksaan & Penilaian Jawaban"
      >
        {inspectSub && (
          <form onSubmit={handleGrade} className="space-y-4">
            <div className="text-xs text-[#A1A1AA]">
              Siswa:{' '}
              <span className="text-white font-semibold">
                {db.users.find((u) => u.id === inspectSub.studentId)?.name}
              </span>
            </div>
            <div className="rounded-lg bg-[#101014] border border-white/10 p-3.5 text-xs text-white/90 leading-relaxed">
              {inspectSub.textAnswer || 'Siswa hanya mengunggah lampiran berkas.'}
            </div>
            {inspectSub.attachment && <AttachmentButton attachment={inspectSub.attachment} />}

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">
                Nilai (0 - {activeTask?.maxScore || 100})
              </label>
              <input
                type="number"
                min={0}
                max={activeTask?.maxScore || 100}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white font-mono-num focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Komentar / Umpan Balik Guru</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Berikan catatan evaluasi atau apresiasi untuk siswa..."
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setInspectSub(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#A1A1AA]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#0B0B0F] hover:bg-[#22C55E]/90 cursor-pointer"
              >
                Simpan Nilai
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
