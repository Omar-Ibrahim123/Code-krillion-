"use client";

import Link from "next/link";
import { NavHeader } from "./Header";
import { HowToPlaySteps } from "./HowToPlay";
import { Scene } from "./Scene";

export function HowToPlayPage() {
  return (
    <Scene depthM={600}>
      <NavHeader sub="how to play" />
      <main className="mx-auto w-full max-w-[640px] px-4 pt-12 pb-16 sm:px-8">
        <h1 className="font-display text-4xl font-bold text-ink">How to dive</h1>
        <p className="mt-2 mb-10 text-lg text-ink-dim">Say what nobody else said. That&apos;s the whole game.</p>
        <div className="rounded-3xl border border-ink-dim/15 bg-[#06131d]/70 p-6 sm:p-8">
          <HowToPlaySteps />
        </div>
        <Link
          href="/"
          className="mt-10 inline-block rounded-xl bg-cyan px-7 py-3 font-display text-lg font-semibold text-[#03201d] transition hover:brightness-110"
        >
          Go dive
        </Link>
      </main>
    </Scene>
  );
}
