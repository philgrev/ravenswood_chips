/** Generate a simple short UUID (not cryptographically secure — fine for UI IDs) */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/** Clamp a number between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Normalise a value from [inMin, inMax] to [outMin, outMax] */
export function normalise(
  value: number,
  inMin: number,
  inMax: number,
  outMin = 0,
  outMax = 1,
): number {
  if (inMax === inMin) return outMin
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin)
}

/** Coerce a string to a number or return null */
export function toNumberOrNull(v: string | undefined | null): number | null {
  if (v == null || v.trim() === '') return null
  const n = Number(v)
  return isNaN(n) ? null : n
}

/** Check if a string looks like a hex colour */
export function isHexColour(v: string): boolean {
  return /^#[0-9a-fA-F]{3,8}$/.test(v.trim())
}

/** Return a human-readable file size string */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Fuzzy-match a column name to a list of known aliases (case-insensitive) */
export function matchColumnAlias(
  column: string,
  aliases: string[],
): boolean {
  const lower = column.toLowerCase().replace(/[_\s-]/g, '')
  return aliases.some((a) => a.toLowerCase().replace(/[_\s-]/g, '') === lower)
}
