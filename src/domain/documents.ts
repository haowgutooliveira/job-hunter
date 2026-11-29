export function validateUpload(file: File | null | undefined): string | null {
  if (!file) return 'Selecione um arquivo.';
  if (file.size === 0) return 'O arquivo está vazio.';
  return null;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
