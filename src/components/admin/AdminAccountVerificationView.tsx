import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Power,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useEduPlan } from '../../context/EduPlanContext';
import { ApprovalStatus, UserAccount } from '../../types/eduplan';
import { formatDateTimeID } from '../../utils/formatters';
import {
  EmptyState,
  Modal,
  SearchInput,
  SectionHeader,
  StatCard,
  StatusLabel,
} from '../common/UIPrimitives';

export const AdminAccountVerificationView: React.FC = () => {
  const { db, approveUserAccount, rejectUserAccount, toggleUserActiveStatus } = useEduPlan();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED_OR_DISABLED' | 'ALL'>('PENDING');
  const [detailUser, setDetailUser] = useState<UserAccount | null>(null);
  const [rejectTarget, setRejectTarget] = useState<UserAccount | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const nonAdminUsers = useMemo(
    () =>
      db.users
        .filter((u) => u.role === 'GURU' || u.role === 'SISWA')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [db.users]
  );

  const pendingCount = nonAdminUsers.filter((u) => u.approvalStatus === 'PENDING').length;
  const rejectedOrDisabledCount = nonAdminUsers.filter(
    (u) => u.approvalStatus === 'REJECTED' || u.approvalStatus === 'DISABLED'
  ).length;
  const approvedCount = nonAdminUsers.filter((u) => u.approvalStatus === 'APPROVED').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nonAdminUsers
      .filter((u) => {
        if (tab === 'PENDING') return u.approvalStatus === 'PENDING';
        if (tab === 'APPROVED') return u.approvalStatus === 'APPROVED';
        if (tab === 'REJECTED_OR_DISABLED') {
          return u.approvalStatus === 'REJECTED' || u.approvalStatus === 'DISABLED';
        }
        return true;
      })
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.identifier.toLowerCase().includes(q)
        );
      });
  }, [nonAdminUsers, tab, search]);

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    rejectUserAccount(rejectTarget.id, rejectReason);
    setRejectTarget(null);
    setRejectReason('');
  };

  const approvalLabel = (status: ApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return <StatusLabel tone="success" text="Disetujui" />;
      case 'PENDING':
        return <StatusLabel tone="warning" text="PENDING" />;
      case 'REJECTED':
        return <StatusLabel tone="danger" text="Ditolak" />;
      case 'DISABLED':
        return <StatusLabel tone="neutral" text="Dinonaktifkan" />;
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Verifikasi & Persetujuan Akun"
        description="Tinjau pengajuan akun Guru dan Siswa baru, lalu setujui, tolak, atau nonaktifkan akun."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Menunggu Persetujuan (PENDING)"
          value={pendingCount}
          subtext="Perlu ditinjau Admin"
          icon={<UserCheck className="h-5 w-5" />}
          accent="pink"
          onClick={() => setTab('PENDING')}
        />
        <StatCard
          label="Akun Aktif Disetujui"
          value={approvedCount}
          subtext="Guru & Siswa aktif"
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="green"
          onClick={() => setTab('APPROVED')}
        />
        <StatCard
          label="Ditolak / Dinonaktifkan"
          value={rejectedOrDisabledCount}
          subtext="Akses dibatasi"
          icon={<ShieldAlert className="h-5 w-5" />}
          accent="neutral"
          onClick={() => setTab('REJECTED_OR_DISABLED')}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari email pendaftar atau jenis akun..."
          className="flex-1"
        />
        <div className="inline-flex flex-wrap rounded-lg bg-[#1C1C24] p-1 border border-white/10">
          <button
            type="button"
            onClick={() => setTab('PENDING')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'PENDING' ? 'bg-[#EC4899] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('APPROVED')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'APPROVED' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Disetujui
          </button>
          <button
            type="button"
            onClick={() => setTab('REJECTED_OR_DISABLED')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'REJECTED_OR_DISABLED'
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Ditolak / Nonaktif
          </button>
          <button
            type="button"
            onClick={() => setTab('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'ALL' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Semua
          </button>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada pendaftar pada kategori ini"
          description="Pendaftar baru yang melakukan registrasi mandiri akan muncul secara otomatis di sini."
        />
      ) : (
        <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#A1A1AA]">
                  <th className="py-3.5 px-5">Email Pendaftar</th>
                  <th className="py-3.5 px-4">Jenis Akun Diajukan</th>
                  <th className="py-3.5 px-4">Tanggal Daftar</th>
                  <th className="py-3.5 px-4">Status Admin</th>
                  <th className="py-3.5 px-5 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filtered.map((u) => {
                  const proposedRole = u.requestedRole || u.role;
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-white">{u.email}</p>
                        {u.name && u.name.toLowerCase() !== u.email.split('@')[0].replace(/[._-]+/g, ' ').toLowerCase() && (
                          <p className="text-xs text-[#A1A1AA]">{u.name}</p>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-xs font-semibold ${
                          proposedRole === 'GURU' ? 'text-[#EC4899]' : 'text-[#3B82F6]'
                        }`}
                      >
                        {proposedRole}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#A1A1AA] font-mono-num">
                        {formatDateTimeID(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">{approvalLabel(u.approvalStatus)}</td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailUser(u)}
                            title="Lihat Detail Pendaftar"
                            className="rounded-lg border border-white/10 p-1.5 text-[#A1A1AA] hover:text-white cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {u.approvalStatus !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => approveUserAccount(u.id)}
                              title="Setujui Akun"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#22C55E] px-2.5 py-1.5 text-xs font-semibold text-[#0B0B0F] hover:bg-[#22C55E]/90 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Setujui</span>
                            </button>
                          )}

                          {u.approvalStatus === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(u);
                                setRejectReason('');
                              }}
                              title="Tolak Pendaftaran"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EC4899] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#EC4899]/90 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Tolak</span>
                            </button>
                          )}

                          {(u.approvalStatus === 'APPROVED' || u.approvalStatus === 'DISABLED') && (
                            <button
                              type="button"
                              onClick={() => toggleUserActiveStatus(u.id)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                                u.isActive
                                  ? 'border-[#EC4899]/40 text-[#EC4899] hover:bg-[#EC4899]/10'
                                  : 'border-[#22C55E]/40 text-[#22C55E] hover:bg-[#22C55E]/10'
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                              <span>{u.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                            </button>
                          )}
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

      {/* Security Event Log */}
      <div className="rounded-xl bg-[#1C1C24] border border-white/[0.08] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Log Keamanan &amp; Audit Autentikasi
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Pantauan percobaan login gagal, pembatasan otomatis, pendaftaran akun, dan persetujuan Admin.
            </p>
          </div>
          <span className="text-xs text-[#A1A1AA] font-mono-num">
            {db.securityLogs.length} catatan
          </span>
        </div>
        <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
          {db.securityLogs.slice(0, 12).map((log) => (
            <div
              key={log.id}
              className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5">
                <p className="font-medium text-white">
                  <span
                    className={
                      log.eventType === 'RATE_LIMITED' || log.eventType === 'LOGIN_FAILED'
                        ? 'text-[#EC4899]'
                        : 'text-[#3B82F6]'
                    }
                  >
                    {log.eventType}
                  </span>{' '}
                  · {log.email}
                </p>
                <p className="text-[#A1A1AA]">{log.detail}</p>
              </div>
              <span className="font-mono-num text-[#A1A1AA] shrink-0">
                {formatDateTimeID(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Detail Pendaftar Modal */}
      <Modal
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title="Detail Pendaftar Akun"
      >
        {detailUser && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-[#101014] border border-white/10 p-4 space-y-2.5">
              <div className="flex justify-between gap-4">
                <span className="text-[#A1A1AA]">Email Pendaftar</span>
                <span className="text-white font-semibold">{detailUser.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#A1A1AA]">Jenis Akun Diajukan</span>
                <span
                  className={`font-semibold ${
                    (detailUser.requestedRole || detailUser.role) === 'GURU'
                      ? 'text-[#EC4899]'
                      : 'text-[#3B82F6]'
                  }`}
                >
                  {detailUser.requestedRole || detailUser.role}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#A1A1AA]">Status Persetujuan Admin</span>
                <span className="text-white font-semibold">{detailUser.approvalStatus}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#A1A1AA]">Tanggal Daftar</span>
                <span className="text-white font-mono-num">
                  {formatDateTimeID(detailUser.createdAt)}
                </span>
              </div>
              {detailUser.rejectionReason && (
                <div className="pt-2 border-t border-white/[0.08]">
                  <span className="text-[#A1A1AA] block mb-1">Alasan Penolakan</span>
                  <p className="text-[#EC4899]">{detailUser.rejectionReason}</p>
                </div>
              )}
            </div>
            <p className="text-[11px] text-[#A1A1AA]">
              Catatan keamanan: Informasi password pengguna tidak pernah disimpan maupun ditampilkan kepada Administrator.
            </p>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Tolak Pendaftaran: ${rejectTarget?.name || ''}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs text-[#A1A1AA]">
              Alasan Penolakan (Akan ditampilkan saat pendaftar mencoba masuk)
            </label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: NIP/NIS tidak tercatat pada data induk sekolah."
              className="w-full rounded-lg bg-[#101014] border border-white/10 px-3.5 py-2 text-sm text-white focus:border-[#EC4899] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#A1A1AA]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#EC4899] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Konfirmasi Tolak
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
