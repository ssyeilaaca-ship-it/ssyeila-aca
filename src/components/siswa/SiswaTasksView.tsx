import React, { useMemo, useState } from 'react';
import { Award, Send, Upload } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { Assignment, FileAttachmentMeta } from '../../types/eduplan';
import { saveUploadedFile } from '../../utils/fileStorage';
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

/* ===================== DAFTAR TUGAS & KERJAKAN (SISWA) ===================== */
export const SiswaTasksView: React.FC = () => {
  const { currentUser, db, submitAssignmentAnswer, showToast } = useEduPlan();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'SUBMITTED'>('ALL');
  const [activeTask, setActiveTask] = useState<Assignment | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [attachment, setAttachment] = useState<FileAttachmentMeta | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const classTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.assignments
      .filter((a) => a.classId === currentUser?.classId)
      .filter((a) => {
        const sub = db.submissions.find(
          (s) => s.assignmentId === a.id && s.studentId === currentUser?.id
        );
        if (filter === 'PENDING') return !sub;
        if (filter === 'SUBMITTED') return Boolean(sub);
        return true;
      })
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q));
  }, [db.assignments, db.submissions, currentUser, filter, search]);

  const openSubmitModal = (task: Assignment) => {
    setErr(null);
    const existing = db.submissions.find(
      (s) => s.assignmentId === task.id && s.studentId === currentUser?.id
    );
    setActiveTask(task);
    setTextAnswer(existing?.textAnswer || '');
    setAttachment(existing?.attachment);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErr('Ukuran berkas maksimal 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const meta = await saveUploadedFile(file);
      setAttachment(meta);
      showToast(`Berkas "${file.name}" siap dikirim.`, 'info');
    } catch {
      setErr('Gagal memproses berkas.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeTask) return;
    if (!textAnswer.trim() && !attachment) {
      setErr('Tuliskan jawaban teks atau unggah berkas tugas terlebih dahulu.');
      return;
    }
    submitAssignmentAnswer({
      assignmentId: activeTask.id,
      studentId: currentUser.id,
      classId: currentUser.classId || activeTask.classId,
      textAnswer: textAnswer.trim(),
      attachment,
    });
    setActiveTask(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Daftar Tugas Kelas"
        description="Kerjakan dan kumpulkan tugas dalam bentuk jawaban teks maupun unggahan berkas sebelum batas waktu."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari judul tugas..."
          className="flex-1"
        />
        <div className="inline-flex rounded-lg bg-[#1C1C24] p-1 border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filter === 'ALL' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Semua
          </button>
          <button
            type="button"
            onClick={() => setFilter('PENDING')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filter === 'PENDING' ? 'bg-[#EC4899] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Belum Dikumpulkan
          </button>
          <button
            type="button"
            onClick={() => setFilter('SUBMITTED')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filter === 'SUBMITTED' ? 'bg-[#22C55E] text-[#0B0B0F]' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Selesai
          </button>
        </div>
      </div>

      {classTasks.length === 0 ? (
        <EmptyState
          title="Tidak ada tugas pada kategori ini"
          description="Semua penugasan dari guru untuk kelas Anda akan muncul di sini."
        />
      ) : (
        <div className="space-y-4">
          {classTasks.map((task) => {
            const sub = db.subjects.find((s) => s.id === task.subjectId);
            const tch = db.users.find((u) => u.id === task.teacherId);
            const mySubm = db.submissions.find(
              (s) => s.assignmentId === task.id && s.studentId === currentUser?.id
            );
            const overdue = isOverdue(task.dueDate);
            const lockedByOverdue = overdue && !db.settings.allowLateSubmission && !mySubm;

            return (
              <div
                key={task.id}
                className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#3B82F6] font-medium">
                      {sub?.name} · {tch?.name} · Maks Nilai {task.maxScore}
                    </p>
                    <h3 className="font-display text-base font-bold text-white">{task.title}</h3>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-3xl">
                      {task.description}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {mySubm?.status === 'DINILAI' ? (
                      <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/30 px-3.5 py-2 text-right">
                        <p className="text-[11px] text-[#22C55E]">Sudah Dinilai</p>
                        <p className="font-mono-num text-lg font-bold text-white">{mySubm.score}</p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={lockedByOverdue}
                        onClick={() => openSubmitModal(task)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          mySubm
                            ? 'border border-[#3B82F6]/50 bg-[#3B82F6]/15 text-[#3B82F6] hover:bg-[#3B82F6]/25'
                            : 'bg-[#3B82F6] text-white hover:bg-[#3B82F6]/90'
                        } disabled:opacity-40 disabled:cursor-not-allowed`}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{mySubm ? 'Perbarui Jawaban' : 'Kerjakan Tugas'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06] text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <StatusLabel
                      tone={overdue ? 'danger' : 'info'}
                      text={`Tenggat: ${formatDateTimeID(task.dueDate)}`}
                    />
                    {mySubm ? (
                      <StatusLabel
                        tone={mySubm.status === 'DINILAI' ? 'success' : 'warning'}
                        text={
                          mySubm.status === 'DINILAI'
                            ? 'Sudah Dinilai Guru'
                            : 'Terkumpul · Menunggu Penilaian'
                        }
                      />
                    ) : (
                      <StatusLabel tone="neutral" text="Belum Dikumpulkan" />
                    )}
                  </div>

                  {task.attachment && <AttachmentButton attachment={task.attachment} />}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(activeTask)}
        onClose={() => setActiveTask(null)}
        title={`Kumpulkan Tugas: ${activeTask?.title || ''}`}
        subtitle="Anda dapat mengisi jawaban tertulis, melampirkan berkas, atau keduanya."
      >
        {activeTask && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {err && (
              <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3 py-2 text-xs text-[#EC4899]">
                {err}
              </div>
            )}

            <div className="rounded-lg bg-[#101014] border border-white/10 p-3.5 text-xs text-[#A1A1AA] leading-relaxed">
              {activeTask.description}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Jawaban Teks</label>
              <textarea
                rows={5}
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                placeholder="Tuliskan penjelasan, langkah pengerjaan, atau jawaban Anda di sini..."
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">
                Unggah Berkas Jawaban (PDF, DOCX, TXT, Gambar - Opsional)
              </label>
              <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-[#101014] px-4 py-3 text-xs text-[#A1A1AA] hover:border-[#3B82F6]/60 hover:text-white cursor-pointer">
                <Upload className="h-4 w-4 text-[#3B82F6]" />
                <span>
                  {uploading
                    ? 'Memproses berkas...'
                    : attachment
                    ? `Berkas siap: ${attachment.fileName}`
                    : 'Pilih berkas jawaban'}
                </span>
                <input type="file" onChange={handleFileChange} className="hidden" />
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#A1A1AA]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 cursor-pointer"
              >
                Kirim Jawaban
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

/* ===================== PENGUMPULAN TUGAS & RIWAYAT (SISWA) ===================== */
export const SiswaSubmissionsHistoryView: React.FC = () => {
  const { currentUser, db } = useEduPlan();
  const mySubmissions = useMemo(
    () => db.submissions.filter((s) => s.studentId === currentUser?.id),
    [db.submissions, currentUser]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Status & Riwayat Pengumpulan Tugas"
        description="Pantau seluruh jawaban yang telah Anda kirim beserta status pemeriksaan dan berkas lampiran."
      />

      {mySubmissions.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat pengumpulan"
          description="Tugas yang telah Anda kumpulkan pada menu Daftar Tugas akan tercatat di sini."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Judul Tugas</th>
                  <th className="py-3.5 px-4">Mata Pelajaran</th>
                  <th className="py-3.5 px-4">Waktu Kirim</th>
                  <th className="py-3.5 px-4">Lampiran</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {mySubmissions.map((s) => {
                  const task = db.assignments.find((a) => a.id === s.assignmentId);
                  const sub = db.subjects.find((x) => x.id === task?.subjectId);
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white max-w-xs">
                        <div>{task?.title || '-'}</div>
                        <p className="text-xs text-[#A1A1AA] truncate mt-0.5">{s.textAnswer}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{sub?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA] font-mono-num">
                        {formatDateTimeID(s.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        {s.attachment ? (
                          <AttachmentButton attachment={s.attachment} />
                        ) : (
                          <span className="text-xs text-[#A1A1AA]">Hanya teks</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel
                          tone={s.status === 'DINILAI' ? 'success' : 'warning'}
                          text={s.status === 'DINILAI' ? 'Sudah Dinilai' : 'Menunggu Nilai'}
                        />
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-num font-bold text-[#22C55E]">
                        {s.score ?? '-'}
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

/* ===================== NILAI SAYA (SISWA) ===================== */
export const SiswaGradesView: React.FC = () => {
  const { currentUser, db } = useEduPlan();

  const gradedList = useMemo(
    () =>
      db.submissions.filter(
        (s) => s.studentId === currentUser?.id && s.status === 'DINILAI' && typeof s.score === 'number'
      ),
    [db.submissions, currentUser]
  );

  const average =
    gradedList.length > 0
      ? Math.round(
          (gradedList.reduce((acc, item) => acc + (item.score || 0), 0) / gradedList.length) * 10
        ) / 10
      : 0;

  const highest =
    gradedList.length > 0 ? Math.max(...gradedList.map((g) => g.score || 0)) : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Nilai & Umpan Balik Guru"
        description={`Rekapitulasi nilai tugas Anda dibandingkan dengan standar KKM sekolah (${db.settings.defaultKkm}).`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Rata-Rata Nilai"
          value={average || '-'}
          subtext={`KKM Standar: ${db.settings.defaultKkm}`}
          icon={<Award className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Nilai Tertinggi"
          value={highest || '-'}
          subtext="Capaian terbaik semester ini"
          icon={<Award className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Tugas Telah Dinilai"
          value={gradedList.length}
          subtext="Dengan evaluasi tertulis guru"
          icon={<Award className="h-5 w-5" />}
          accent="pink"
        />
      </div>

      {gradedList.length === 0 ? (
        <EmptyState
          title="Belum ada nilai tersedia"
          description="Setelah guru memeriksa tugas yang Anda kumpulkan, nilai dan komentar akan tampil di sini."
        />
      ) : (
        <div className="space-y-3">
          {gradedList.map((g) => {
            const task = db.assignments.find((a) => a.id === g.assignmentId);
            const sub = db.subjects.find((s) => s.id === task?.subjectId);
            const tch = db.users.find((u) => u.id === task?.teacherId);
            const passed = (g.score || 0) >= (sub?.kkm || db.settings.defaultKkm);

            return (
              <div
                key={g.id}
                className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs text-[#3B82F6] font-medium">
                    {sub?.name} · {tch?.name} · <span className="text-[#A1A1AA] font-mono-num">{g.gradedAt ? formatDateTimeID(g.gradedAt) : ''}</span>
                  </p>
                  <h3 className="font-display text-base font-bold text-white">
                    {task?.title || '-'}
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Komentar Guru: <span className="text-white/90">{g.teacherComment || 'Bagus, pertahankan.'}</span>
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <StatusLabel
                    tone={passed ? 'success' : 'danger'}
                    text={passed ? 'Tuntas KKM' : 'Perlu Perbaikan'}
                  />
                  <div className="rounded-xl bg-[#101014] border border-white/10 px-4 py-2 text-center min-w-[76px]">
                    <p className="text-[10px] text-[#A1A1AA]">Skor</p>
                    <p
                      className={`font-mono-num text-xl font-bold ${
                        passed ? 'text-[#22C55E]' : 'text-[#EC4899]'
                      }`}
                    >
                      {g.score}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
