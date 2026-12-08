"use client";

import dynamic from "next/dynamic";

const Overwatch = dynamic(() => import("./Overwatch"), {
  ssr: false,
  loading: () => (
    <div className="overwatch-root grid place-items-center">
      <div className="text-center">
        <div className="text-5xl">🖍️</div>
        <p className="mt-3 font-display text-xl">Loading the 3D school…</p>
      </div>
    </div>
  ),
});

export default function OverwatchLoader() {
  return <Overwatch />;
}
