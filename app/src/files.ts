import { File, Paths } from "expo-file-system";
import type { DocumentPickerAsset } from "expo-document-picker";
const at = (id: string) => new File(Paths.document, id);
export async function save(id: string, asset: DocumentPickerAsset) {
  const target = at(id);
  await new File(asset.uri).copy(target);
  return target.uri;
}
export async function restore(id: string) {
  const target = at(id);
  return target.exists ? target.uri : null;
}
export async function forget(id: string, _source: string) {
  const target = at(id);
  if (target.exists) await target.delete();
}
export function release(_uri: string) {}
