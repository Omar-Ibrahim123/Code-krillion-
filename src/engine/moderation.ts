/**
 * Tiny abuse filter. Words are stored ROT13 so the source stays readable.
 * Matches whole words or whole keys only, to avoid Scunthorpe problems.
 */
const ROT13_BLOCKED = [
  "shpx", "fuvg", "phag", "ovgpu", "jubber", "fyhg", "snttbg", "snt", "avttre", "avttn",
  "ergneq", "gjng", "jnaxre", "qvpx", "chffl", "nffubyr", "pbpx", "xvxr", "fcvp", "puvax",
  "genaal", "qlxr", "jrgonpx", "envcr", "encr", "anmv", "uvgyre",
];

function rot13(s: string): string {
  return s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
}

const BLOCKED = new Set(ROT13_BLOCKED.map(rot13));

export function isAbusive(raw: string, key: string): boolean {
  if (BLOCKED.has(key)) return true;
  const words = raw.toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return words.some((w) => BLOCKED.has(w));
}
