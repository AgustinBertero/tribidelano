'use client';

import React, { useEffect, useState } from 'react';
import MemberAvatar from './MemberAvatar';

type RMember = { id: string; name: string; avatar: string | null };
type RCategory = {
  id: string;
  position: number;
  name: string;
  hint: string;
  totalVotes: number;
  winnerCount: number;
  winners: RMember[];
};
type ResultsData = { edition: string; revealed: boolean; categories: RCategory[] };

export default function ResultsClient() {
  const [data, setData] = useState<ResultsData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch('/api/results', { cache: 'no-store' })
      .then(async (res) => {
        if (!alive) return;
        if (!res.ok) {
          setError('Los resultados todavía no están publicados.');
          return;
        }
        setData((await res.json()) as ResultsData);
      })
      .catch(() => {
        if (alive) setError('Revisá tu conexión.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="app-shell app-shell--center">
        <p className="loading">Buscando el acta…</p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="app-shell app-shell--center">
        <section className="paper-card closed-card">
          <div className="stamp stamp--muted">PRÓXIMAMENTE</div>
          <h1>{error || 'Los resultados todavía no están publicados.'}</h1>
          <p>Se habilitan cuando termine la entrega.</p>
          <a className="btn btn--line" href="/">
            Volver al inicio
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="results">
      <header className="results__head">
        <p className="results__mini">Acta oficial · Edición {data.edition}</p>
        <h1>Los Tribilines {data.edition}</h1>
        <p className="results__sub">Ganadores de la gala del año.</p>
      </header>
      <ol className="results__list">
        {data.categories.map((c) => (
          <li key={c.id} className="result-row">
            <div className="result-row__head">
              <span className="result-row__pos">{String(c.position).padStart(2, '0')}</span>
              <div>
                <h2>{c.name}</h2>
                {c.hint && <p>{c.hint}</p>}
              </div>
            </div>
            <div className={`winners ${c.winners.length > 1 ? 'winners--multiple' : ''}`}>
              {c.winners.length === 0 && <p className="result-row__none">Sin votos.</p>}
              {c.winners.map((w) => (
                <div key={w.id} className="result-winner">
                  <MemberAvatar member={w} size="lg" />
                  <div>
                    <strong>
                      {w.name}
                      {c.winners.length > 1 ? ' · empate' : ''}
                    </strong>
                    <span>
                      {c.winnerCount} {c.winnerCount === 1 ? 'voto' : 'votos'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <footer className="results__foot">
        <a href="/">Volver al inicio</a>
        <span>Un voto por persona · voto secreto</span>
      </footer>
    </main>
  );
}
