export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export const KIND_META = {
  image: { label: 'Image', icon: 'bi-file-earmark-image', badge: 'text-bg-info' },
  pdf: { label: 'PDF', icon: 'bi-file-earmark-pdf', badge: 'text-bg-danger' },
  docx: { label: 'Word', icon: 'bi-file-earmark-word', badge: 'text-bg-primary' },
  other: { label: 'File', icon: 'bi-file-earmark', badge: 'text-bg-secondary' },
};

export const ORIGIN_META = {
  upload: { label: 'Uploaded', icon: 'bi-cloud-arrow-up' },
  merge: { label: 'Merged', icon: 'bi-layers' },
  convert: { label: 'Converted', icon: 'bi-arrow-repeat' },
  edit: { label: 'Edited', icon: 'bi-pencil' },
};

export const kindMeta = (kind) => KIND_META[kind] || KIND_META.other;
