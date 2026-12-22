import { SLOT_DIFFICULTY } from "@/src/config/game";
import { TRACKS, type Difficulty, type Track } from "@/src/contracts/prompt";
import { daysBetween } from "./day";
import { seededRandom, shuffle } from "./prng";

export interface SchedulablePrompt {
  id: string;
  difficulty: Difficulty;
  track: Track;
  retired?: boolean;
}

const SCHEDULE_EPOCH = "2026-01-01";
/** Picked with scripts/check-content.ts so that lookalike questions (LOOKALIKES there) never share a day. */
const DECK_SALT = "deck-128";
const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"];

/**
 * Deterministic schedule for any date: 2 prompts per difficulty and 2 per
 * track. Each difficulty skips one track a day, a different one each, and the
 * skips rotate every 3 days so all nine track and difficulty pairs get equal
 * use. A pair works through its own deck, so with 8 prompts per pair a prompt
 * comes back after about 12 days.
 */
export function scheduleForDate(date: string, bank: readonly SchedulablePrompt[], salt = DECK_SALT): string[] {
  const active = bank.filter((p) => !p.retired).sort((a, b) => a.id.localeCompare(b.id));
  const day = Math.max(0, daysBetween(SCHEDULE_EPOCH, date));
  const rand = seededRandom(`day-${date}`);
  const cell = (d: Difficulty, t: Track) => active.filter((p) => p.difficulty === d && p.track === t);
  const complete = DIFFICULTIES.every((d) => TRACKS.every((t) => cell(d, t).length > 0));

  const picks = {} as Record<Difficulty, string[]>;
  DIFFICULTIES.forEach((d, i) => {
    if (!complete) {
      // Bank too small to balance tracks: go by difficulty only.
      picks[d] = shuffle(active.filter((p) => p.difficulty === d), rand).map((p) => p.id);
      return;
    }
    const skipped = (n: number) => (i + n) % TRACKS.length;
    const today = TRACKS.flatMap((t, ti) => {
      if (skipped(day) === ti) return [];
      let uses = Math.floor(day / 3) * 2;
      for (let n = day - (day % 3); n < day; n++) if (skipped(n) !== ti) uses++;
      return [draw(cell(d, t), uses, `${salt}-${t}-${d}`)];
    });
    picks[d] = shuffle(today, rand);
  });
  return SLOT_DIFFICULTY.map((d) => picks[d].shift()!);
}

/** The nth prompt from a deck. Each lap swaps some neighbours, so days don't repeat as a set. */
function draw(pool: readonly SchedulablePrompt[], n: number, seed: string): string {
  const deck = shuffle([...pool], seededRandom(`${seed}`));
  const lap = Math.floor(n / deck.length);
  const at = n % deck.length;
  const pair = at - (at % 2);
  const swap = pair + 1 < deck.length && seededRandom(`lap-${seed}-${lap}-${pair}`)() < 0.5;
  return deck[swap ? pair + (1 - (at % 2)) : at].id;
}
