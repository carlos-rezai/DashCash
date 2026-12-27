const GERMAN_ONE_DECIMAL = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// A file size as "8,4 KB": KB of 1.024 bytes, always with one decimal.
export function formatFileSize(bytes: number): string {
  return `${GERMAN_ONE_DECIMAL.format(bytes / 1024)} KB`;
}
