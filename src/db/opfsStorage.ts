import { openDB, type IDBPDatabase } from 'idb';

const BLOB_DB_NAME = 'studyhub_blobs_v1';
const BLOB_STORE = 'blobs';

let blobDbPromise: Promise<IDBPDatabase> | null = null;

function getBlobDb(): Promise<IDBPDatabase> {
  if (!blobDbPromise) {
    blobDbPromise = openDB(BLOB_DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE);
        }
      },
    });
  }
  return blobDbPromise;
}

export function isOpfsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function';
}

export async function saveBinaryFile(
  fileId: string,
  blob: Blob
): Promise<{ backend: 'opfs' | 'idb_blob'; opfsPath?: string }> {
  if (isOpfsSupported()) {
    try {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('studyhub_files', { create: true });
      const fileHandle = await dir.getFileHandle(fileId, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { backend: 'opfs', opfsPath: `studyhub_files/${fileId}` };
    } catch {
      // Fallback to IndexedDB Blob store
    }
  }

  const db = await getBlobDb();
  await db.put(BLOB_STORE, blob, fileId);
  return { backend: 'idb_blob' };
}

export async function readBinaryFile(
  fileId: string,
  backend: 'opfs' | 'idb_blob'
): Promise<Blob | null> {
  if (backend === 'opfs' && isOpfsSupported()) {
    try {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('studyhub_files');
      const fileHandle = await dir.getFileHandle(fileId);
      return await fileHandle.getFile();
    } catch {
      // Try fallback blob store
    }
  }
  try {
    const db = await getBlobDb();
    const blob = (await db.get(BLOB_STORE, fileId)) as Blob | undefined;
    return blob || null;
  } catch {
    return null;
  }
}

export async function deleteBinaryFile(
  fileId: string,
  backend: 'opfs' | 'idb_blob'
): Promise<void> {
  if (backend === 'opfs' && isOpfsSupported()) {
    try {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('studyhub_files');
      await dir.removeEntry(fileId);
    } catch {
      // ignore if missing
    }
  }
  try {
    const db = await getBlobDb();
    await db.delete(BLOB_STORE, fileId);
  } catch {
    // ignore
  }
}

export async function getStorageQuotaEstimate(): Promise<{
  usageBytes: number;
  quotaBytes: number;
}> {
  if (typeof navigator !== 'undefined' && typeof navigator.storage?.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage || 0,
        quotaBytes: est.quota || 0,
      };
    } catch {
      // ignore
    }
  }
  return { usageBytes: 0, quotaBytes: 0 };
}
