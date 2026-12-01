import { icons } from './gallery.json';

export { galleryStorageKey } from './progress-keys';
export const galleryFragments = Object.keys(icons);

export function readGalleryFragments(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
