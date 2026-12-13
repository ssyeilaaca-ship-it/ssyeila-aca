import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { DayOfWeek, ScheduleItem, SchoolClass, Subject } from '../../types/eduplan';
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
} from '../common/UIPrimitives';

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

/* ===================== MANAJEMEN KELAS ===================== */
export const AdminClassesView: React.FC = () => {
  const { db, createClass, updateClass, deleteClass } = useEduPlan();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SchoolClass | null>(null);

  const [name, setName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('10');
  const [major, setMajor] = useState('IPA');
  const [homeroomTeacherId, setHomeroomTeacherId] = useState('');
  const [room, setRoom] = useState('');
  const [error, setError] = useState<string | null>(null);

  const teachers = db.users.filter((u) => u.role === 'GURU');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.classes.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.room.toLowerCase().includes(q) ||
        c.major.toLowerCase().includes(q)
    );
  }, [db.classes, search]);

  const openModal = (cls?: SchoolClass) => {
    setError(null);
    if (cls) {
      setEditing(cls);
      setName(cls.name);
      setGradeLevel(cls.gradeLevel);
      setMajor(cls.major);
      setHomeroomTeacherId(cls.homeroomTeacherId);
      setRoom(cls.room);
    } else {
      setEditing(null);
      setName('');
      setGradeLevel('10');
      setMajor('IPA');
      setHomeroomTeacherId(teachers[0]?.id || '');
      setRoom('');
    }
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !room.trim() || !homeroomTeacherId) {
      setError('Nama kelas, ruang, dan wali kelas wajib diisi.');
      return;
    }
    if (editing) {
      updateClass(editing.id, {
        name: name.trim(),
        gradeLevel,
        major,
        homeroomTeacherId,
        room: room.trim(),
      });
    } else {
      createClass({
        name: name.trim(),
        gradeLevel,
        major,
        homeroomTeacherId,
        room: room.trim(),
        academicYear: db.settings.academicYear,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Manajemen Kelas"
        description="Atur rombongan belajar, wali kelas, ruang kelas, serta pantau jumlah siswa dan pengajar per kelas."
        action={
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Kelas</span>
          </button>
        }
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Cari nama kelas, jurusan, atau ruangan..."
        className="max-w-md"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((cls) => {
          const wali = db.users.find((u) => u.id === cls.homeroomTeacherId);
          const studentCount = db.users.filter((u) => u.role === 'SISWA' && u.classId === cls.id).length;
          const subjectCount = new Set(
            db.teachingAssignments.filter((t) => t.classId === cls.id).map((t) => t.subjectId)
          ).size;

          return (
            <div
              key={cls.id}
              className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">{cls.name}</h3>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      Tingkat {cls.gradeLevel} · {cls.major} · {cls.room}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(cls)}
                      aria-label={`Edit ${cls.name}`}
                      className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#3B82F6]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cls)}
                      aria-label={`Hapus ${cls.name}`}
                      className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#EC4899]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/[0.06] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#A1A1AA]">Wali Kelas</span>
                    <span className="font-medium text-white truncate max-w-[190px]">
                      {wali?.name || 'Belum ditentukan'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A1A1AA]">Jumlah Siswa</span>
                    <span className="font-mono-num font-semibold text-[#3B82F6]">
                      {studentCount} siswa
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A1A1AA]">Mata Pelajaran Aktif</span>
                    <span className="font-mono-num font-semibold text-[#22C55E]">
                      {subjectCount} mapel
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3.5 py-2 text-xs text-[#EC4899]">
              {error}
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Nama Kelas</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: X IPA 2"
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">Tingkat</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="10">Kelas 10</option>
                <option value="11">Kelas 11</option>
                <option value="12">Kelas 12</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">Peminatan</label>
              <select
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="IPA">IPA</option>
                <option value="IPS">IPS</option>
                <option value="Bahasa">Bahasa</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Ruangan</label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Contoh: Gedung A - R.102"
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Wali Kelas</label>
            <select
              value={homeroomTeacherId}
              onChange={(e) => setHomeroomTeacherId(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#A1A1AA] hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Simpan Kelas
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Kelas"
        message={`Hapus kelas "${deleteTarget?.name}"? Jadwal dan penugasan guru pada kelas ini akan ikut dihapus.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteClass(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

/* ===================== MATA PELAJARAN & PEMBAGIAN GURU ===================== */
export const AdminSubjectsView: React.FC = () => {
  const {
    db,
    createSubject,
    updateSubject,
    deleteSubject,
    createTeachingAssignment,
    deleteTeachingAssignment,
  } = useEduPlan();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'Wajib' | 'Peminatan' | 'Muatan Lokal'>('Wajib');
  const [kkm, setKkm] = useState(75);
  const [desc, setDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Teaching Assignment Form
  const teachers = db.users.filter((u) => u.role === 'GURU');
  const [assignTeacherId, setAssignTeacherId] = useState(teachers[0]?.id || '');
  const [assignSubjectId, setAssignSubjectId] = useState(db.subjects[0]?.id || '');
  const [assignClassId, setAssignClassId] = useState(db.classes[0]?.id || '');
  const [assignErr, setAssignErr] = useState<string | null>(null);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.subjects.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [db.subjects, search]);

  const openModal = (sub?: Subject) => {
    setError(null);
    if (sub) {
      setEditing(sub);
      setCode(sub.code);
      setName(sub.name);
      setCategory(sub.category);
      setKkm(sub.kkm);
      setDesc(sub.description);
    } else {
      setEditing(null);
      setCode('');
      setName('');
      setCategory('Wajib');
      setKkm(db.settings.defaultKkm);
      setDesc('');
    }
    setModalOpen(true);
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setError('Kode dan nama mata pelajaran wajib diisi.');
      return;
    }
    if (editing) {
      updateSubject(editing.id, {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category,
        kkm: Number(kkm),
        description: desc.trim(),
      });
    } else {
      createSubject({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category,
        kkm: Number(kkm),
        description: desc.trim(),
      });
    }
    setModalOpen(false);
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAssignErr(null);
    if (!assignTeacherId || !assignSubjectId || !assignClassId) {
      setAssignErr('Pilih guru, mata pelajaran, dan kelas.');
      return;
    }
    const res = createTeachingAssignment({
      teacherId: assignTeacherId,
      subjectId: assignSubjectId,
      classId: assignClassId,
    });
    if (!res.ok) setAssignErr(res.error || 'Gagal menyimpan pembagian guru.');
  };

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <SectionHeader
          title="Mata Pelajaran & Pembagian Pengajar"
          description="Kelola daftar mata pelajaran kurikulum serta atur pembagian guru pengampu per kelas."
          action={
            <button
              type="button"
              onClick={() => openModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Mapel</span>
            </button>
          }
        />

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari kode atau nama mata pelajaran..."
          className="max-w-md"
        />

        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Kode</th>
                  <th className="py-3.5 px-4">Mata Pelajaran</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">KKM</th>
                  <th className="py-3.5 px-4">Deskripsi</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredSubjects.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold text-[#3B82F6]">
                      {s.code}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">{s.name}</td>
                    <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{s.category}</td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-[#22C55E] font-semibold">
                      {s.kkm}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#A1A1AA] max-w-xs truncate">
                      {s.description || '-'}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModal(s)}
                          className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#3B82F6]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#EC4899]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pembagian Guru & Kelas */}
      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-white">
            Pembagian Guru &amp; Kelas
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Hubungkan guru dengan mata pelajaran dan kelas agar muncul pada dashboard serta hak akses mengajar masing-masing guru.
          </p>
        </div>

        <form
          onSubmit={handleAssignSubmit}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="block text-xs text-[#A1A1AA]">Guru Pengampu</label>
            <select
              value={assignTeacherId}
              onChange={(e) => setAssignTeacherId(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-xs text-[#A1A1AA]">Mata Pelajaran</label>
            <select
              value={assignSubjectId}
              onChange={(e) => setAssignSubjectId(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            >
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-xs text-[#A1A1AA]">Kelas</label>
            <select
              value={assignClassId}
              onChange={(e) => setAssignClassId(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            >
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EC4899] px-4 py-2 text-sm font-semibold text-white hover:bg-[#EC4899]/90 cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" />
            <span>Tugaskan</span>
          </button>
        </form>

        {assignErr && <p className="text-xs text-[#EC4899]">{assignErr}</p>}

        <div className="overflow-x-auto border-t border-white/[0.06] pt-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                <th className="py-2.5 px-3">Guru Pengampu</th>
                <th className="py-2.5 px-3">Mata Pelajaran</th>
                <th className="py-2.5 px-3">Kelas</th>
                <th className="py-2.5 px-3 text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {db.teachingAssignments.map((ta) => {
                const t = db.users.find((u) => u.id === ta.teacherId);
                const s = db.subjects.find((x) => x.id === ta.subjectId);
                const c = db.classes.find((x) => x.id === ta.classId);
                return (
                  <tr key={ta.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 text-white font-medium">{t?.name || '-'}</td>
                    <td className="py-2.5 px-3 text-[#A1A1AA]">{s?.name || '-'}</td>
                    <td className="py-2.5 px-3 text-[#3B82F6] font-medium">{c?.name || '-'}</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTeachingAssignment(ta.id)}
                        className="text-[#A1A1AA] hover:text-[#EC4899] p-1"
                        aria-label="Hapus pembagian"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3 py-2 text-xs text-[#EC4899]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">Kode Mapel</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="MAT-101"
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white font-mono-num focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">KKM</label>
              <input
                type="number"
                min={50}
                max={100}
                value={kkm}
                onChange={(e) => setKkm(Number(e.target.value))}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white font-mono-num focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Nama Mata Pelajaran</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Matematika Lanjutan"
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'Wajib' | 'Peminatan' | 'Muatan Lokal')}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="Wajib">Wajib</option>
              <option value="Peminatan">Peminatan</option>
              <option value="Muatan Lokal">Muatan Lokal</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#A1A1AA]">Deskripsi Singkat</label>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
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
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Simpan Mapel
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Mata Pelajaran"
        message={`Hapus mata pelajaran "${deleteTarget?.name}" beserta jadwal dan penugasannya?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSubject(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};

/* ===================== JADWAL PELAJARAN ===================== */
export const AdminScheduleView: React.FC = () => {
  const { db, createSchedule, updateSchedule, deleteSchedule } = useEduPlan();
  const [classFilter, setClassFilter] = useState('ALL');
  const [dayFilter, setDayFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleItem | null>(null);

  const teachers = db.users.filter((u) => u.role === 'GURU');
  const [classId, setClassId] = useState(db.classes[0]?.id || '');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || '');
  const [day, setDay] = useState<DayOfWeek>('Senin');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:00');
  const [room, setRoom] = useState('R.101');
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return db.schedules
      .filter((s) => (classFilter === 'ALL' ? true : s.classId === classFilter))
      .filter((s) => (dayFilter === 'ALL' ? true : s.day === dayFilter))
      .sort((a, b) => {
        const dayDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [db.schedules, classFilter, dayFilter]);

  const openModal = (item?: ScheduleItem) => {
    setErr(null);
    if (item) {
      setEditing(item);
      setClassId(item.classId);
      setSubjectId(item.subjectId);
      setTeacherId(item.teacherId);
      setDay(item.day);
      setStartTime(item.startTime);
      setEndTime(item.endTime);
      setRoom(item.room);
    } else {
      setEditing(null);
      setClassId(db.classes[0]?.id || '');
      setSubjectId(db.subjects[0]?.id || '');
      setTeacherId(teachers[0]?.id || '');
      setDay('Senin');
      setStartTime('07:30');
      setEndTime('09:00');
      setRoom('R.101');
    }
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !subjectId || !teacherId || !startTime || !endTime || !room.trim()) {
      setErr('Seluruh kolom jadwal wajib diisi.');
      return;
    }
    if (startTime >= endTime) {
      setErr('Jam selesai harus lebih akhir daripada jam mulai.');
      return;
    }
    if (editing) {
      updateSchedule(editing.id, {
        classId,
        subjectId,
        teacherId,
        day,
        startTime,
        endTime,
        room: room.trim(),
      });
    } else {
      createSchedule({
        classId,
        subjectId,
        teacherId,
        day,
        startTime,
        endTime,
        room: room.trim(),
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Jadwal Pelajaran"
        description="Susun jadwal mingguan setiap kelas dan guru pengampu agar tersinkronisasi ke seluruh pengguna."
        action={
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B82F6]/90 whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jadwal</span>
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg bg-[#1C1C24] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
        >
          <option value="ALL">Semua Kelas</option>
          {db.classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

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
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada jadwal pada filter ini"
          description="Tambahkan jadwal pelajaran baru untuk kelas dan hari terpilih."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Hari</th>
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Mata Pelajaran</th>
                  <th className="py-3.5 px-4">Guru Pengajar</th>
                  <th className="py-3.5 px-4">Ruang</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filtered.map((item) => {
                  const cls = db.classes.find((c) => c.id === item.classId);
                  const sub = db.subjects.find((s) => s.id === item.subjectId);
                  const tch = db.users.find((u) => u.id === item.teacherId);
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5 font-medium text-white">{item.day}</td>
                      <td className="py-3.5 px-4 text-xs text-[#3B82F6] font-mono-num">
                        {item.startTime} - {item.endTime}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-white font-medium">
                        {cls?.name || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-white">{sub?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{tch?.name || '-'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA]">{item.room}</td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(item)}
                            className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#3B82F6]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-[#EC4899]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {err && (
            <div className="rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 px-3 py-2 text-xs text-[#EC4899]">
              {err}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Kelas</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
              >
                {db.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Hari</label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value as DayOfWeek)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Mata Pelajaran</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
            >
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">Guru Pengajar</label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Mulai</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Selesai</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white font-mono-num"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#A1A1AA]">Ruang</label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full rounded-lg bg-[#101014] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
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
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Simpan Jadwal
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Jadwal Pelajaran"
        message="Apakah Anda yakin ingin menghapus entri jadwal pelajaran ini?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSchedule(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
