import { FileAttachmentMeta } from '../types/eduplan';

const DB_NAME = 'eduplan_mpi_files_v1';
const STORE_NAME = 'files';

function openFileDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'fileId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveUploadedFile(file: File): Promise<FileAttachmentMeta> {
  const fileId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const buffer = await file.arrayBuffer();
  const db = await openFileDB();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({
      fileId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size,
      data: buffer,
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    fileId,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
  };
}

export async function downloadAttachment(meta: FileAttachmentMeta): Promise<void> {
  if (meta.seededContent && meta.fileId.startsWith('seeded:')) {
    const blob = new Blob([meta.seededContent], { type: meta.mimeType || 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, meta.fileName);
    return;
  }

  try {
    const db = await openFileDB();
    const record = await new Promise<{
      fileId: string;
      fileName: string;
      mimeType: string;
      data: ArrayBuffer;
    } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(meta.fileId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (record && record.data) {
      const blob = new Blob([record.data], { type: record.mimeType || meta.mimeType });
      triggerBlobDownload(blob, record.fileName || meta.fileName);
      return;
    }
  } catch {
    // Fallback below if IndexedDB unavailable
  }

  const fallbackText = `EduPlan MPI Document\nNama Berkas: ${meta.fileName}\nUkuran: ${formatFileSize(meta.fileSize)}`;
  triggerBlobDownload(new Blob([fallbackText], { type: 'text/plain;charset=utf-8' }), meta.fileName);
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, filename);
}
