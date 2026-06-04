'use client';

import { useStore } from '@/store';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/components/pages/LandingPage';

export default function HomePage() {
  const isConnected = useStore((s) => s.isConnected);
  return isConnected ? <AppShell /> : <LandingPage />;
}
