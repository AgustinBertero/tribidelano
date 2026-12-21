import type { Metadata } from 'next';
import EntregaClient from '@/components/EntregaClient';

export const metadata: Metadata = { title: 'Entrega · Los Tribilines 2026' };

export default function EntregaPage() {
  return <EntregaClient />;
}
