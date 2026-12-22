/** Damerau-Levenshtein (optimal string alignment) distance. */
export function damerauLevenshtein(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > max) return max + 1;
  if (!al) return bl;
  if (!bl) return al;
  let prevPrev: number[] = new Array(bl + 1).fill(0);
  let prev: number[] = Array.from({ length: bl + 1 }, (_, j) => j);
  let cur: number[] = new Array(bl + 1).fill(0);
  for (let i = 1; i <= al; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    [prevPrev, prev, cur] = [prev, cur, prevPrev];
  }
  return prev[bl];
}

/** Jaro-Winkler similarity in [0, 1]. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1;
  const al = a.length;
  const bl = b.length;
  if (!al || !bl) return 0;
  const range = Math.max(0, Math.floor(Math.max(al, bl) / 2) - 1);
  const aM = new Array<boolean>(al).fill(false);
  const bM = new Array<boolean>(bl).fill(false);
  let matches = 0;
  for (let i = 0; i < al; i++) {
    const lo = Math.max(0, i - range);
    const hi = Math.min(i + range + 1, bl);
    for (let j = lo; j < hi; j++) {
      if (bM[j] || a[i] !== b[j]) continue;
      aM[i] = bM[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;
  let t = 0;
  let k = 0;
  for (let i = 0; i < al; i++) {
    if (!aM[i]) continue;
    while (!bM[k]) k++;
    if (a[i] !== b[k]) t++;
    k++;
  }
  const m = matches;
  const jaro = (m / al + m / bl + (m - t / 2) / m) / 3;
  let prefix = 0;
  for (let i = 0; i < Math.min(4, al, bl); i++) {
    if (a[i] === b[i]) prefix++;
    else break;
  }
  return jaro + prefix * 0.1 * (1 - jaro);
}

/** Allowed autocorrect distance for a key of this length. */
export function allowedDistance(keyLength: number): number {
  if (keyLength <= 4) return 0;
  if (keyLength <= 8) return 1;
  return 2;
}

/**
 * Wider distance for "did you mean" offers. The player has to confirm these,
 * so they can be looser than the automatic fix.
 */
export function offerDistance(keyLength: number): number {
  if (keyLength <= 3) return 0;
  if (keyLength === 4) return 1;
  if (keyLength <= 8) return 2;
  return 3;
}
