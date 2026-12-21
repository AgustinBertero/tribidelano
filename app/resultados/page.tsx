import type { Metadata } from 'next';
import ResultsClient from '@/components/ResultsClient';

export const metadata: Metadata = { title: 'Resultados · Los Tribilines 2026' };

export default function ResultadosPage() {
  return <ResultsClient />;
}
