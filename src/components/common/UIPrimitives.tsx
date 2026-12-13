import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { FileAttachmentMeta } from '../../types/eduplan';
import { downloadAttachment, formatFileSize } from '../../utils/fileStorage';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'pink' | 'green' | 'neutral';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  accent = 'blue',
  onClick,
}) => {
  const iconTone = {
    blue: 'text-[#3B82F6] bg-[#3B82F6]/10 border-[#3B82F6]/20',
    pink: 'text-[#EC4899] bg-[#EC4899]/10 border-[#EC4899]/20',
    green: 'text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/20',
    neutral: 'text-[#A1A1AA] bg-white/5 border-white/10',
  }[accent];

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left rounded-xl bg-[#1C1C24] border border-white/[0.08] p-5 transition-colors duration-150 ${
        onClick ? 'hover:border-[#3B82F6]/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#A1A1AA] truncate">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold text-white font-mono-num">
            {value}
          </p>
          {subtext && (
            <p className="mt-1.5 text-xs text-[#A1A1AA] truncate">{subtext}</p>
          )}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${iconTone}`}>
          {icon}
        </div>
      </div>
    </Wrapper>
  );
};

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, description, action }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
    <div>
      <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight text-balance">
        {title}
      </h1>
      {description && (
        <p className="mt-1 text-sm text-[#A1A1AA] max-w-2xl">{description}</p>
      )}
    </div>
    {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
  </div>
);

interface SearchInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Cari data...',
  className = '',
}) => (
  <div className={`relative ${className}`}>
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg bg-[#101014] border border-white/10 pl-9 pr-8 py-2 text-sm text-white placeholder:text-[#A1A1AA]/60 focus:border-[#3B82F6] focus:outline-none transition-colors"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Hapus pencarian"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'md' | 'lg' | 'xl' | '2xl';
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'lg',
  children,
}) => {
  if (!open) return null;

  const widthClass = {
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  }[maxWidth];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${widthClass} max-h-[90vh] flex flex-col rounded-xl bg-[#1C1C24] border border-white/10 shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/5 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Hapus Data',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="md">
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/20 p-3.5">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#EC4899] mt-0.5" />
          <p className="text-sm text-white/90 leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-white/10 bg-transparent px-4 py-2 text-sm font-medium text-[#A1A1AA] hover:bg-white/5 hover:text-white transition-colors whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#EC4899] px-4 py-2 text-sm font-medium text-white hover:bg-[#EC4899]/90 transition-colors whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#1C1C24]/60 px-6 py-12 text-center">
    <p className="font-display text-base font-semibold text-white">{title}</p>
    <p className="mt-1.5 max-w-md text-sm text-[#A1A1AA]">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

interface StatusLabelProps {
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  text: string;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ tone, text }) => {
  const styles = {
    success: 'text-[#22C55E]',
    warning: 'text-amber-400',
    danger: 'text-[#EC4899]',
    info: 'text-[#3B82F6]',
    neutral: 'text-[#A1A1AA]',
  }[tone];

  const Icon = {
    success: CheckCircle2,
    warning: Clock,
    danger: AlertTriangle,
    info: FileText,
    neutral: Clock,
  }[tone];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${styles}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{text}</span>
    </span>
  );
};

interface AttachmentButtonProps {
  attachment: FileAttachmentMeta;
}

export const AttachmentButton: React.FC<AttachmentButtonProps> = ({ attachment }) => (
  <button
    type="button"
    onClick={() => void downloadAttachment(attachment)}
    className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#101014] px-3 py-1.5 text-xs text-white hover:border-[#3B82F6]/50 hover:text-[#3B82F6] transition-colors max-w-full"
    title={`Unduh ${attachment.fileName}`}
  >
    <Download className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
    <span className="truncate max-w-[180px]">{attachment.fileName}</span>
    <span className="text-[#A1A1AA] font-mono-num shrink-0">
      ({formatFileSize(attachment.fileSize)})
    </span>
  </button>
);
