"use client";

import { useState } from "react";

// Warm retrieval [0] — production-weighted recall before the input. Shows the L1
// gloss and asks the learner to recall the English (recall is harder + stickier
// than recognition). Stub due items until the SRS graph exists.

const DUE = [
  { word: "gravity", gloss: "gravitație" },
  { word: "to float", gloss: "a pluti" },
  { word: "dusty", gloss: "prăfuit" },
];

export function WarmRetrieval({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = DUE[i];

  const advance = () => {
    if (i + 1 >= DUE.length) {
      onDone();
    } else {
      setI(i + 1);
      setRevealed(false);
    }
  };

  return (
    <div className="text-center">
      <p className="eyebrow">
        Warm-up · {i + 1}/{DUE.length}
      </p>
      <p className="mt-1 text-sm text-[#78786C]">A few words from last time, to bring them back.</p>

      <div className="mx-auto mt-5 max-w-sm">
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="block w-full rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] px-6 py-10 shadow-soft transition-transform active:scale-[0.99]"
        >
          <span className="block font-display text-3xl font-bold text-[#2C2C24]">{card.gloss}</span>
          <span className="mt-3 block text-sm font-semibold text-[#5D7052]">
            {revealed ? card.word : "Tap to reveal"}
          </span>
        </button>

        {revealed && (
          <div className="bubble-in mt-4 flex justify-center gap-2">
            <button type="button" onClick={advance} className="begin-button">
              Again
            </button>
            <button type="button" onClick={advance} className="submit-btn">
              Got it
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
