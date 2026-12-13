import React, { useMemo, useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { FileAttachmentMeta, LearningMaterial } from '../../types/eduplan';
import { saveUploadedFile } from '../../utils/fileStorage';
import { formatDateID } from '../../utils/formatters';
import {
  AttachmentButton,
  ConfirmDialog,
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
} from '../common/UIPrimitives';

export const GuruMaterialsView: React.FC = () => {
  const { currentUser, db, createMaterial, updateMaterial, deleteMaterial, showToast } =
    useEduPlan();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LearningMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LearningMaterial | null>(null);

  // Teacher's assigned classes & subjects
  const myAssignments = useMemo(
    () => db.teachingAssignments.filter((t) => t.teacherId === currentUser?.id),
    [db.teachingAssignments, currentUser]
  );

  const availableClasses = useMemo(() => {
    const ids = new Set(myAssignments.map((a) => a.classId));
    const list = db.classes.filter((c) => ids.has(c.id));
    return list.length > 0 ? list : db.classes;
  }, [db.classes, myAssignments]);

  const availableSubjects = useMemo(() => {
    const ids = new Set(myAssignments.map((a) => a.subjectId));
    const list = db.subjects.filter((s) => ids.has(s.id));
    return list.length > 0 ? list : db.subjects;
  }, [db.subjects, myAssignments]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [attachment, setAttachment] = useState<FileAttachmentMeta | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const myMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.materials
      .filter((m) => m.teacherId === currentUser?.id)
      .filter((m) => (classFilter === 'ALL' ? true : m.classId === classFilter))
      .filter((m) => !q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q));
  }, [db.materials, currentUser, classFilter, search]);

  const openModal = (mat?: LearningMaterial) => {
    setError(null);
    if (mat) {
      setEditing(mat);
      setTitle(mat.title);
      setDescription(mat.description);
      setClassId(mat.classId);
      setSubjectId(mat.subjectId);
      setExternalUrl(mat.externalUrl || '');
      setAttachment(mat.attachment);
    } else {
      setEditing(null);
      setTitle('');
      setDescription('');
      setClassId(availableClasses[0]?.id || '');
      setSubjectId(availableSubjects[0]?.id || '');
      setExternalUrl('');
      setAttachment(undefined);
    }
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('Ukuran berkas maksimal 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const meta = await saveUploadedFile(file);
      setAttachment(meta);
      showToast(`Berkas "${file.name}" siap diunggah.`, 'info');
    } catch {
      setError('Gagal membaca berkas. Silakan coba lagi.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!title.trim() || !description.trim() || !classId || !subjectId) {
      setError('Judul, deskripsi, kelas, dan mata pelajaran wajib diisi.');
      return;
    }
    if (editing) {
      updateMaterial(editing.id, {
        title: title.trim(),
        description: description.trim(),
        classId,
        subjectId,
        externalUrl: externalUrl.trim() || undefined,
        attachment,
      });
    } else {
      createMaterial({
        title: title.trim(),
        description: description.trim(),
        classId,
        subjectId,
        teacherId: currentUser.id,
        externalUrl: externalUrl.trim() || undefined,
        attachment,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Materi Pembelajaran"
        description="Unggah modul, dokumen PDF/presentasi, atau referensi belajar untuk kelas yang Anda ajar."
        action={
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Unggah Materi</span>
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari judul atau topik materi..."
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

      {myMaterials.length === 0 ? (
        <EmptyState
          title="Belum ada materi pembelajaran"
          description="Mulai bagikan modul atau bahan ajar agar siswa dapat mengunduh dan mempelajarinya."
          action={
            <button
              type="button"
              onClick={() => openModal()}
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white"
            >
              Unggah Materi Pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myMaterials.map((mat) => {
            const cls = db.classes.find((c) => c.id === mat.classId);
            const sub = db.subjects.find((s) => s.id === mat.subjectId);
            return (
              <div
                key={mat.id}
                className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#3B82F6] font-medium">
                        {cls?.name} · {sub?.name} · <span className="text-[#A1A1AA] font-mono-num">{formatDateID(mat.createdAt)}</span>
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-white">
                        {mat.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openModal(mat)}
                        className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#3B82F6]"
                        aria-label={`Edit ${mat.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(mat)}
                        className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#EC4899]"
                        aria-label={`Hapus ${mat.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">{mat.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                  {mat.attachment && <AttachmentButton attachment={mat.attachment} />}
                  {mat.externalUrl && (
                    <a
                      href={mat.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101014] px-3 py-1.5 text-xs text-[#EC4899] hover:border-[#EC4899]/50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Tautan Referensi</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Materi Pembelajaran' : 'Unggah Materi Pembelajaran'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3 py-2 text-xs text-[#EC4899]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Judul Materi</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Modul 02 - Persamaan Kuadrat"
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

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Ringkasan / Deskripsi Materi</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Tautan Eksternal (Opsional)</label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Unggah Berkas Materi (PDF, DOCX, TXT, Gambar)</label>
            <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 bg-[#101014] px-4 py-3 text-xs text-[#A1A1AA] hover:border-[#3B82F6]/60 hover:text-white cursor-pointer transition-colors">
              <Upload className="h-4 w-4 text-[#3B82F6]" />
              <span>
                {uploading
                  ? 'Memproses berkas...'
                  : attachment
                  ? `Terpilih: ${attachment.fileName}`
                  : 'Pilih berkas dari perangkat Anda'}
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
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {editing ? 'Simpan Perubahan' : 'Publikasikan Materi'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Materi Pembelajaran"
        message={`Hapus materi "${deleteTarget?.title}" dari sistem?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMaterial(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
