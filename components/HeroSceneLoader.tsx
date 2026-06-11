'use client';

import dynamic from 'next/dynamic';

// Client-only: the scene renders on top of the page background, so while it
// loads the hero just shows the plain paper background (no spinner, no shift).
const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false });

export default function HeroSceneLoader() {
  return <HeroScene />;
}
