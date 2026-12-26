'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

function Confetti({ seed, big = false }: { seed: number; big?: boolean }) {
  const pieces = Array.from({ length: big ? 90 : 28 }, (_, i) => {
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
              width: big ? 14 : 10,
              height: big ? 24 : 18,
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
  const [needsAuth, setNeedsAuth] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [stage, setStage] = useState<Stage>('intro');
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [isFs, setIsFs] = useState(false);
  const [copied, setCopied] = useState(false);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  const loadResults = useCallback(async () => {
    try {
      const res = await fetch('/api/results', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as ResultsData;
        // En la entrega, el Tribi de Oro se revela último (máximo suspenso).
        json.categories = [
          ...json.categories.filter((c) => c.id !== 'tribi'),
          ...json.categories.filter((c) => c.id === 'tribi'),
        ];
        setData(json);
        setNeedsAuth(false);
        setError('');
        return;
      }
      if (res.status === 401 || res.status === 403) {
        setNeedsAuth(true);
        return;
      }
      setError('No pudimos cargar los resultados.');
    } catch {
      setError('Revisá tu conexión.');
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  useEffect(() => {
    if (!opening) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cat = typeof stage === 'number' ? data?.categories[stage] : null;
    const ms = reduce ? 250 : cat?.id === 'tribi' ? 3200 : 1400;
    const timer = window.setTimeout(() => {
      setOpened(true);
      setOpening(false);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [opening, stage, data]);

  useEffect(() => {
    const onChange = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const total = data?.categories.length ?? 0;

  const summaryText = useMemo(() => {
    if (!data) return '';
    const lines = data.categories.map((c) => {
      const names = c.winners.length ? c.winners.map((w) => w.name).join(' · ') : 'Sin votos';
      const tie = c.winners.length > 1 ? ' (empate)' : '';
      return `• ${c.name}: ${names}${tie}`;
    });
    return `🏆 LOS TRIBILINES ${data.edition}\n\n${lines.join('\n')}\n\nVotación del grupo. El año que viene repetimos.`;
  }, [data]);


  const advance = useCallback(() => {
    if (!data) return;
    if (stage === 'intro') {
      if (total === 0) return;
      setStage(0);
      setOpened(false);
      setOpening(false);
      return;
    }
    if (stage === 'finale') return;
    if (!opened) {
      if (!opening) setOpening(true);
      return;
    }
    if (stage < total - 1) {
      setStage(stage + 1);
      setOpened(false);
      setOpening(false);
    } else {
      setStage('finale');
      setOpened(false);
      setOpening(false);
    }
  }, [data, stage, opened, opening, total]);

  const prev = useCallback(() => {
    if (stage === 'intro') return;
    if (opening) {
      setOpening(false);
      return;
    }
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
  }, [stage, opened, opening, total]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (needsAuth || !data) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        if (tag === 'A' || tag === 'BUTTON') return;
        e.preventDefault();
        advance();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, prev, needsAuth, data]);

  async function adminLogin(e: React.FormEvent) {
    e.preventDefault();
    if (authBusy) return;
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(json.error || 'Clave incorrecta.');
        return;
      }
      setPassword('');
      await loadResults();
    } catch {
      setAuthError('Revisá tu conexión.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function adminAction(kind: 'close' | 'reveal') {
    if (busy) return;
    setBusy(true);
    setActionMsg('');
    try {
      const res = await fetch('/api/admin/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: kind }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionMsg(json.error || 'No se pudo completar la acción.');
        return;
      }
      setData((prevData) => {
        if (!prevData) return prevData;
        if (kind === 'close') return { ...prevData, status: 'closed' };
        return { ...prevData, revealed: true };
      });
    } catch {
      setActionMsg('Revisá tu conexión.');
    } finally {
      setBusy(false);
    }
  }

  if (needsAuth) {
    return (
      <main className="show show--center">
        <form className="paper-card entrega-login" onSubmit={adminLogin}>
          <p className="stamp-mini">Solo organización</p>
          <h1>Acceso de entrega</h1>
          <p className="paper-lede">
            Ingresá la clave de administración para ver los resultados con suspenso.
          </p>
          <label htmlFor="entrega-pass" className="sr-only">
            Clave de administración
          </label>
          <input
            id="entrega-pass"
            className="login-card__input"
            type="password"
            autoComplete="current-password"
            placeholder="Clave de administración"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (authError) setAuthError('');
            }}
          />
          {authError && (
            <p className="form-error" role="alert">
              {authError}
            </p>
          )}
          <button className="btn btn--gold btn--full" type="submit" disabled={authBusy || !password}>
            {authBusy ? 'Entrando…' : 'Entrar a la entrega'}
          </button>
          <a href="/admin" className="link-btn entrega-login__back">
            Ir al panel de administración
          </a>
        </form>
      </main>
    );
  }

  if (error) {
    return (
      <main className="show show--center">
        <div className="show__message">
          <h1>Los Tribilines</h1>
          <p>{error}</p>
          <button type="button" className="btn btn--gold" onClick={() => loadResults()}>
            Reintentar
          </button>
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
  const winnerIds = new Set(current?.winners.map((w) => w.id) ?? []);
  const podiumRest = current
    ? current.rows
        .filter((r) => !winnerIds.has(r.member.id))
        .slice(0, Math.max(0, 3 - current.winners.length))
    : [];
  const isTribiOro = current?.id === 'tribi';

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setActionMsg('Este navegador no permitió la pantalla completa. La entrega se ve igual de bien así.');
    }
  }

  async function copySummary() {
    const el = summaryRef.current;
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      if (el) {
        el.focus();
        el.select();
        try {
          document.execCommand('copy');
        } catch {
          /* el texto queda seleccionado para copiar a mano */
        }
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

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
        <button type="button" className="show-fs-btn" onClick={toggleFullscreen}>
          {isFs ? 'Salir de pantalla completa' : 'Pantalla completa'}
        </button>
      </header>

      {stage === 'intro' && (
        <section className="show__intro show__stage">
          <h1 className="show__splash-title">Los Tribilines</h1>
          <p className="show__splash-year">{data.edition}</p>
          <p className="show__splash-sub">La gala del año</p>

          {data.status === 'open' && (
            <p className="show__warn">
              La votación sigue abierta: si empezás ahora, los resultados pueden cambiar. Podés cerrarla acá
              antes de arrancar.
            </p>
          )}
          {actionMsg && (
            <p className="show__warn" role="alert">
              {actionMsg}
            </p>
          )}

          <div className="show__intro-actions">
            {data.status === 'open' && (
              <button type="button" className="btn btn--line btn--big" onClick={() => adminAction('close')} disabled={busy}>
                Cerrar votación
              </button>
            )}
            <button type="button" className="btn btn--gold btn--big" onClick={advance}>
              Empezar la entrega
            </button>
          </div>
          <p className="show__hint">
            {data.status === 'closed'
              ? 'La votación está cerrada. Al terminar podés publicar el acta para compartirla.'
              : 'Clic, Enter o barra espaciadora para avanzar.'}
          </p>
        </section>
      )}

      {current && (
        <section className="show__stage">
          {!opened ? (
            <>
              <p className="show__eyebrow">
                Categoría {Number(stage) + 1} / {total}
              </p>
              <h1 className="show__title">{current.name}</h1>
              {current.hint && <p className="show__sub">{current.hint}</p>}
              <button
                type="button"
                className={`envelope${opening ? ' envelope--opening' : ''}${isTribiOro ? ' envelope--oro' : ''}`}
                onClick={advance}
                aria-busy={opening}
                aria-label={opening ? 'Abriendo sobre' : `Abrir sobre: ${current.name}`}
              >
                <span className="envelope__flap" />
                <span className="envelope__seal">TB</span>
                <span className="envelope__label">{opening ? 'Redoble…' : 'Abrir sobre'}</span>
              </button>
              <button
                type="button"
                className="btn btn--gold btn--big"
                onClick={advance}
                disabled={opening}
                aria-busy={opening}
              >
                {opening ? 'Redoble…' : isTribiOro ? 'Abrir el sobre de oro' : 'Abrir sobre'}
              </button>
              <p className="show__hint">
                {opening ? 'Abriendo el sobre…' : 'Clic, Enter o barra espaciadora para abrir'}
              </p>
            </>
          ) : (
            <div className="reveal">
              <Confetti seed={Number(stage) + 1} big={isTribiOro} />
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
                  {podiumRest.length > 0 && (
                    <div className="podium">
                      <p className="podium__title">Completan el podio</p>
                      <div className="podium__row">
                        {podiumRest.map((r, idx) => (
                          <div key={r.member.id} className="podium__item">
                            <span className="podium__rank">{current.winners.length + idx + 1}°</span>
                            <MemberAvatar member={r.member} size="lg" />
                            <span className="podium__name">{r.member.name}</span>
                            <span className="podium__votes">
                              {r.count} {r.count === 1 ? 'voto' : 'votos'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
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

          <div className="show__summary">
            <h3 className="show__summary-title">Resumen para WhatsApp</h3>
            <textarea
              ref={summaryRef}
              className="show__summary-text"
              readOnly
              value={summaryText}
              rows={15}
              aria-label="Texto del acta para copiar y pegar en WhatsApp"
            />
            <div className="show__summary-actions">
              <button type="button" className="btn btn--gold" onClick={copySummary}>
                {copied ? '¡Copiado!' : 'Copiar resumen'}
              </button>
              <a
                className="btn btn--line"
                href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir WhatsApp
              </a>
            </div>
            <p className="show__summary-note">
              En la tele no hace falta copiar nada: el texto queda listo para copiar desde el celular.
            </p>
          </div>

          {actionMsg && (
            <p className="show__warn" role="alert">
              {actionMsg}
            </p>
          )}
          <div className="show__final-actions">
            {data.revealed ? (
              <a className="btn btn--gold" href="/resultados" target="_blank" rel="noopener noreferrer">
                Abrir acta pública
              </a>
            ) : data.status === 'closed' ? (
              <button type="button" className="btn btn--gold" onClick={() => adminAction('reveal')} disabled={busy}>
                Publicar acta pública
              </button>
            ) : (
              <span className="show__hint">Cerrá la votación para publicar el acta.</span>
            )}
            <button
              type="button"
              className="btn btn--line"
              onClick={() => {
                setStage('intro');
                setOpened(false);
                setOpening(false);
                setActionMsg('');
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
