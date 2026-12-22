"use client";

import Link from "next/link";
import { Header } from "./Header";
import { HowToPlay } from "./HowToPlay";
import { Panel } from "./Panel";
import { Scene } from "./Scene";

export function HowToPlayPage() {
  return (
    <Scene depth={300} hideBug>
      <Header />
      <main className="mx-auto w-full max-w-[900px] px-3 pt-8 pb-10 sm:pt-14">
        <Panel title="help.txt">
          <h1 className="mb-5 t2">How to play</h1>
          <HowToPlay />
          <Link href="/" className="btn btn-go mt-6">
            Play today
          </Link>
        </Panel>
      </main>
    </Scene>
  );
}
