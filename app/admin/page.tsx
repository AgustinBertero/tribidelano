import type { Metadata } from 'next';
import AdminClient from '@/components/AdminClient';

export const metadata: Metadata = { title: 'Panel · Los Tribilines 2026' };

export default function AdminPage() {
  return <AdminClient />;
}
