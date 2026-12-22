import { describe, expect, it } from "vitest";
import bank from "@/content/bank.generated.json";
import type { PromptFile } from "@/src/contracts/prompt";
import { processDive } from "@/src/engine/pipeline";
import { makeIndex, memoryCtx } from "./fixtures";

/** Real typos against the real question bank: [prompt id, typed, answer, fixed outright or offered]. */
const TYPOS: [string, string, string, "fixed" | "offered"][] = [
  ["swe-0010", "pyhton", "Python", "fixed"],
  ["swe-0010", "javascrpit", "JavaScript", "fixed"],
  ["swe-0011", "firefoz", "Mozilla Firefox", "fixed"],
  ["swe-0012", "visual studo code", "Visual Studio Code", "fixed"],
  ["swe-0020", "phising", "Phishing", "fixed"],
  ["swe-0030", "postgress", "PostgreSQL", "fixed"],
  ["swe-0201", "instagarm", "Instagram", "fixed"],
  ["swe-0201", "faecbok", "Facebook", "offered"],
  ["swe-0202", "netflicks", "Netflix", "offered"],
  ["swe-0203", "whatsap", "WhatsApp", "fixed"],
  ["swe-0204", "nintedo swich", "Nintendo Switch", "fixed"],
  ["swe-0205", "motherbord", "Motherboard", "fixed"],
  ["swe-0206", "microsft", "Microsoft", "fixed"],
  ["swe-0212", "segmentaion falt", "Segmentation fault", "fixed"],
  ["swe-0214", "fingerpint", "Fingerprint", "fixed"],
  ["swe-0215", "refridgerator", "Fridge", "fixed"],
  ["swe-0221", "photoshp", "Photoshop", "fixed"],
  ["swe-0223", "helvetca", "Helvetica", "fixed"],
  ["swe-0223", "times new romen", "Times New Roman", "fixed"],
];

describe("typos on real questions", () => {
  it.each(TYPOS)("%s %s → %s (%s)", async (id, typed, want, how) => {
    const p = (bank as PromptFile[]).find((x) => x.id === id)!;
    const { ctx } = memoryCtx(makeIndex(p.id, p.text, p.seedAnswers, { forbidden: p.forbidden, pearl: p.pearl }));
    const r = await processDive({ text: typed }, ctx);
    if (how === "fixed") expect(r).toMatchObject({ kind: "valid", display: want });
    else {
      expect(r.kind).toBe("choose");
      if (r.kind === "choose") expect(r.options.map((o) => o.display)).toContain(want);
    }
  });
});
