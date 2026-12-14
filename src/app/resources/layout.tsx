'use client';

import Layout from '@/components/layout/Layout';

export default function ResourcesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Layout title="Resources">{children}</Layout>;
} 