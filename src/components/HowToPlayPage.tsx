"use client";

import Link from "next/link";
import { Header } from "./Header";
import { HowToPlay } from "./HowToPlay";
import { Scene } from "./Scene";

export function HowToPlayPage() {
  return (
    <Scene depth={500} hideBug>
      <Header />
      <main className="mx-auto w-full max-w-[720px] px-3 pb-12">
        <div className="plate p-6 sm:p-8">
          <h1 className="mb-5 text-[42px]">How to play</h1>
          <HowToPlay />
          <Link href="/" className="btn btn-go mt-6">
            Play today
          </Link>
        </div>
      </main>
    </Scene>
  );
}
