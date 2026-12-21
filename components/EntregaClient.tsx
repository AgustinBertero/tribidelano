'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
  rows: Array<{ member: RMember; count: number }>;
};
type ResultsData = {
  edition: string;
  status: 'open' | 'closed';
  revealed: boolean;
  categories: RCategory[];
};

type Stage = 'intro' | number | 'finale';

function Confetti({ seed }: { seed: number }) {
  const pieces = Array.from({ length: 28 }, (_, i) => {
    const left = ((i * 37 + seed * 13) % 1000) / 10;
    const delay = ((i * 17 + seed * 7) % 800) / 1000;
    const dur = 1.6 + ((i * 29) % 14) / 10;
    const color = ['#E3B35A', '#F6E7C6', '#8B2436', '#C58F36'][i % 4];
    return { left, delay, dur, color, rot: (i * 53) % 360 };
  });
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              background: p.color,
              '--rot': `${p.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default function EntregaClient() {
  const [data, setData] = useState<ResultsData | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState<Stage>('intro');
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/results', { cache: 'no-store' })
      .then(async (res) => {
        if (!alive) return;
        if (!res.ok) {
          setError(
            res.status === 403
              ? 'Los resultados todavía no están disponibles. Entrá por /admin para habilitarlos.'
              : 'No pudimos cargar los resultados.',
          );
          return;
        }
        setData((await res.json()) as ResultsData);
      })
      .catch(() => {
        if (alive) setError('Revisá tu conexión.');
      });
    return () => {
      alive = false;
    };
  }, []);

  const total = data?.categories.length ?? 0;

  const advance = useCallback(() => {
    if (!data) return;
    if (stage === 'intro') {
      if (total === 0) return;
      setStage(0);
      setOpened(false);
      return;
    }
    if (stage === 'finale') return;
    if (!opened) {
      setOpened(true);
      return;
    }
    if (stage < total - 1) {
      setStage(stage + 1);
      setOpened(false);
    } else {
      setStage('finale');
      setOpened(false);
    }
  }, [data, stage, opened, total]);

  const prev = useCallback(() => {
    if (stage === 'intro') return;
    if (stage === 'finale') {
      setStage(Math.max(0, total - 1));
      setOpened(true);
      return;
    }
    if (opened) {
      setOpened(false);
      return;
    }
    if (stage === 0) setStage('intro');
    else {
      setStage(stage - 1);
      setOpened(true);
    }
  }, [stage, opened, total]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'A' || target.tagName === 'BUTTON')) return;
        e.preventDefault();
        advance();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, prev]);

  if (error) {
    return (
      <main className="show show--center">
        <div className="show__message">
          <h1>Los Tribilines</h1>
          <p>{error}</p>
          <a className="btn btn--gold" href="/admin">
            Ir al panel
          </a>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="show show--center">
        <p className="show__loading">Preparando la entrega…</p>
      </main>
    );
  }

  const current = typeof stage === 'number' ? data.categories[stage] : null;

  return (
    <main className="show" aria-live="polite">
      <header className="show__top">
        <span>Los Tribilines {data.edition}</span>
        {typeof stage === 'number' && (
          <span>
            Categoría {stage + 1} / {total}
          </span>
        )}
        {stage === 'finale' && <span>Acta de ganadores</span>}
      </header>

      {stage === 'intro' && (
        <section className="show__intro show__stage">
          <h1 className="show__splash-title">Los Tribilines</h1>
          <p className="show__splash-year">{data.edition}</p>
          <p className="show__splash-sub">La gala del año</p>
          <button type="button" className="btn btn--gold btn--big" onClick={advance}>
            Empezar la entrega
          </button>
          <p className="show__hint">Usá la barra espaciadora o las flechas para avanzar.</p>
        </section>
      )}

      {current && (
        <section className="show__stage">
          {!opened ? (
            <>
              <p className="show__eyebrow">Categoría {Number(stage) + 1} / {total}</p>
              <h1 className="show__title">{current.name}</h1>
              {current.hint && <p className="show__sub">{current.hint}</p>}
              <button type="button" className="envelope" onClick={advance} aria-label={`Abrir sobre: ${current.name}`}>
                <span className="envelope__flap" />
                <span className="envelope__seal">TB</span>
                <span className="envelope__label">Abrir sobre</span>
              </button>
            </>
          ) : (
            <div className="reveal">
              <Confetti seed={Number(stage) + 1} />
              <p className="show__eyebrow">
                {current.name} · {current.totalVotes} {current.totalVotes === 1 ? 'voto' : 'votos'}
              </p>
              {current.winners.length === 0 ? (
                <h1 className="show__winner">Sin votos</h1>
              ) : (
                <>
                  {current.winners.length > 1 && <p className="show__tie">Empate</p>}
                  <div className={`winners ${current.winners.length > 1 ? 'winners--multiple' : ''}`}>
                    {current.winners.map((w) => (
                      <div key={w.id} className="winner">
                        <MemberAvatar member={w} size="hero" className="winner__avatar" />
                        <h1 className="show__winner">{w.name}</h1>
                        <p className="show__votes">
                          {current.winnerCount} {current.winnerCount === 1 ? 'voto' : 'votos'}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
              <button type="button" className="btn btn--line btn--big" onClick={advance}>
                {stage === total - 1 ? 'Ver el acta' : 'Siguiente categoría'}
              </button>
            </div>
          )}
        </section>
      )}

      {stage === 'finale' && (
        <section className="show__finale show__stage">
          <p className="show__eyebrow">Acta oficial</p>
          <h1 className="show__title">Ganadores {data.edition}</h1>
          <ol className="show__list">
            {data.categories.map((c) => (
              <li key={c.id}>
                <span>{c.name}</span>
                <strong>{c.winners.length ? c.winners.map((w) => w.name).join(' · ') : 'Sin votos'}</strong>
              </li>
            ))}
          </ol>
          <div className="show__final-actions">
            <a className="btn btn--gold" href="/resultados" target="_blank" rel="noopener noreferrer">
              Abrir acta
            </a>
            <button
              type="button"
              className="btn btn--line"
              onClick={() => {
                setStage('intro');
                setOpened(false);
              }}
            >
              Volver al inicio
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
