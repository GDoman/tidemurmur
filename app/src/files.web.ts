import type { DocumentPickerAsset } from "expo-document-picker";
async function transact(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
) {
  return new Promise<any>((resolve, reject) => {
    const conn = indexedDB.open("stillwave-audio", 1);
    conn.onupgradeneeded = () => conn.result.createObjectStore("files");
    conn.onerror = () => reject(conn.error);
    conn.onsuccess = () => {
      const db = conn.result;
      try {
        const tx = db.transaction("files", mode);
        const req = run(tx.objectStore("files"));
        tx.oncomplete = () => resolve(req.result);
        tx.onabort = () => reject(tx.error);
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}
export async function save(id: string, asset: DocumentPickerAsset) {
  if (!asset.file) throw new Error("Empty file");
  await transact("readwrite", (s) => s.put(asset.file!, id));
  return URL.createObjectURL(asset.file);
}
export async function restore(id: string) {
  const data = await transact("readonly", (s) => s.get(id));
  return data instanceof Blob ? URL.createObjectURL(data) : null;
}
export async function forget(id: string, source: string) {
  await transact("readwrite", (s) => s.delete(id));
  release(source);
}
export function release(uri: string) {
  URL.revokeObjectURL(uri);
}
