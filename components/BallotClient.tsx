'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import MemberAvatar from './MemberAvatar';

type ApiMember = { id: string; name: string; avatar: string | null };
type ApiCategory = { id: string; position: number; name: string; hint: string };
type BallotData = {
  edition: string;
  member: ApiMember;
  status: 'open' | 'closed';
  revealed: boolean;
  categories: ApiCategory[];
  members: ApiMember[];
  ballot: { picks: Record<string, string>; submittedAt: string } | null;
};
type View = 'ballot' | 'review' | 'receipt' | 'closed';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return '';
  }
}

export default function BallotClient() {
  const router = useRouter();
  const [data, setData] = useState<BallotData | null>(null);
  const [fatal, setFatal] = useState('');
  const [view, setView] = useState<View>('ballot');
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/ballot', { cache: 'no-store' });
        if (res.status === 401) {
          router.replace('/');
          return;
        }
        if (!res.ok) {
          if (alive) setFatal('No pudimos cargar la boleta. Probá de nuevo en un rato.');
          return;
        }
        const json = (await res.json()) as BallotData;
        if (!alive) return;
        setData(json);
        if (json.ballot) {
          setPicks(json.ballot.picks);
          setSubmittedAt(json.ballot.submittedAt);
          setView('receipt');
          return;
        }
        if (json.status !== 'open') {
          setView('closed');
          return;
        }
        let restored: Record<string, string> = {};
        try {
          const raw = localStorage.getItem(`tb_draft_${json.member.id}`);
          if (raw) {
            const parsed = JSON.parse(raw) as Record<string, string>;
            const valid = new Set(json.categories.map((c) => c.id));
            const validMembers = new Set(json.members.filter((m) => m.id !== json.member.id).map((m) => m.id));
            for (const [k, v] of Object.entries(parsed)) {
              if (valid.has(k) && validMembers.has(v)) restored[k] = v;
            }
          }
        } catch {
          restored = {};
        }
        setPicks(restored);
        const firstMissing = json.categories.findIndex((c) => !restored[c.id]);
        setStep(firstMissing === -1 ? json.categories.length - 1 : firstMissing);
      } catch {
        if (alive) setFatal('Revisá tu conexión e intentá de nuevo.');
      }
    })();
    return () => {
      alive = false;
    };
  }, [router]);

  useEffect(() => {
    if (!data || submittedAt || view === 'receipt' || view === 'closed') return;
    try {
      localStorage.setItem(`tb_draft_${data.member.id}`, JSON.stringify(picks));
    } catch {
      /* sin localStorage */
    }
  }, [picks, data, submittedAt, view]);

  const memberById = useMemo(() => {
    const map = new Map<string, ApiMember>();
    if (data) for (const m of data.members) map.set(m.id, m);
    return map;
  }, [data]);

  const candidates = useMemo(() => {
    if (!data) return [];
    return data.members.filter((m) => m.id !== data.member.id);
  }, [data]);

  const category = data?.categories[step];
  const selectedId = category ? picks[category.id] : undefined;
  const selectedMember = selectedId ? memberById.get(selectedId) : undefined;
  const missingCategories = data ? data.categories.filter((c) => !picks[c.id]) : [];

  function goTop() {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  function back() {
    if (view === 'review') {
      setView('ballot');
      setStep(Math.max(0, (data?.categories.length ?? 1) - 1));
      goTop();
      return;
    }
    if (step > 0) {
      setStep(step - 1);
      goTop();
    }
  }

  function next() {
    if (!data || !category || !picks[category.id]) return;
    if (step < data.categories.length - 1) {
      setStep(step + 1);
      goTop();
    } else {
      setView('review');
      goTop();
    }
  }

  async function logout() {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } finally {
      router.replace('/');
      router.refresh();
    }
  }

  async function submit() {
    if (!data || submitting || missingCategories.length > 0) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const body = {
        picks: data.categories.map((c) => ({ categoryId: c.id, votedFor: picks[c.id] })),
      };
      const res = await fetch('/api/ballot', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(json.error || 'No pudimos guardar tu boleta. Probá de nuevo.');
        return;
      }
      setSubmittedAt(json.submittedAt || new Date().toISOString());
      setView('receipt');
      try {
        localStorage.removeItem(`tb_draft_${data.member.id}`);
      } catch {
        /* ignore */
      }
      goTop();
    } catch {
      setSubmitError('Revisá tu conexión e intentá de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  if (fatal) {
    return (
      <main className="app-shell">
        <div className="simple-card">
          <h1>Uy…</h1>
          <p>{fatal}</p>
          <a className="btn btn--gold" href="/">
            Volver al inicio
          </a>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="app-shell">
        <div className="loading" role="status" aria-live="polite">
          Preparando la boleta…
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-top">
        <div className="app-brand">
          <img className="app-brand__photo" src="/api/group-photo" alt="" />
          <span>Los Tribilines {data.edition}</span>
        </div>
        <div className="app-user">
          <MemberAvatar member={data.member} size="sm" />
          <span className="app-user__name">{data.member.name}</span>
          <button type="button" className="link-btn" onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      <main className="app-main" ref={topRef}>
        {view === 'closed' && (
          <section className="paper-card closed-card">
            <div className="stamp stamp--muted">CERRADO</div>
            <h1>La votación está cerrada.</h1>
            <p>Nos vemos en la entrega para abrir los sobres.</p>
            {data.revealed && (
              <a className="btn btn--gold" href="/resultados">
                Ver el acta de ganadores
              </a>
            )}
          </section>
        )}

        {view === 'ballot' && category && (
          <section className="ballot" aria-labelledby="cat-title">
            <div className="ballot__head">
              <div>
                <p className="ballot__count">
                  Categoría {step + 1} de {data.categories.length}
                </p>
                <h1 id="cat-title" className="ballot__title">
                  {category.name}
                </h1>
                {category.hint && <p className="ballot__hint">{category.hint}</p>}
              </div>
              <div className="ballot__progress" aria-hidden="true">
                <span style={{ width: `${((step + 1) / data.categories.length) * 100}%` }} />
              </div>
            </div>

            <div className="ballot__grid" role="group" aria-label={`Elegí para ${category.name}`}>
              {candidates.map((m) => {
                const selected = picks[category.id] === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`cand${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => setPicks((prev) => ({ ...prev, [category.id]: m.id }))}
                  >
                    <MemberAvatar member={m} size="lg" />
                    <span className="cand__name">{m.name}</span>
                    <span className="cand__check" aria-hidden="true">
                      ✓
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="ballot__nav">
              <button type="button" className="btn btn--line" onClick={back} disabled={step === 0}>
                Anterior
              </button>
              <span className="ballot__picked" aria-live="polite">
                {selectedMember ? `Elegiste a ${selectedMember.name}` : 'Elegí una persona'}
              </span>
              <button type="button" className="btn btn--gold" onClick={next} disabled={!selectedMember}>
                {step === data.categories.length - 1 ? 'Revisar boleta' : 'Siguiente'}
              </button>
            </div>
          </section>
        )}

        {view === 'review' && (
          <section className="paper-card review" aria-labelledby="review-title">
            <h1 id="review-title">Tu boleta</h1>
            <p className="paper-lede">Revisá tus diez elecciones antes de enviar. Después podés cambiarlas hasta que cierre la votación.</p>
            <ol className="review__list">
              {data.categories.map((c, i) => {
                const chosen = picks[c.id] ? memberById.get(picks[c.id]) : undefined;
                return (
                  <li key={c.id} className="review__row">
                    <div className="review__cat">
                      <span>{i + 1}</span>
                      <strong>{c.name}</strong>
                    </div>
                    <div className="review__pick">
                      {chosen ? (
                        <>
                          <MemberAvatar member={chosen} size="sm" />
                          <span>{chosen.name}</span>
                        </>
                      ) : (
                        <em>Sin elegir</em>
                      )}
                    </div>
                    <button
                      type="button"
                      className="link-btn review__change"
                      onClick={() => {
                        setStep(i);
                        setView('ballot');
                        goTop();
                      }}
                    >
                      Cambiar
                    </button>
                  </li>
                );
              })}
            </ol>
            {missingCategories.length > 0 && (
              <p className="form-error">Faltan categorías: {missingCategories.map((c) => c.name).join(', ')}.</p>
            )}
            {submitError && (
              <p className="form-error" role="alert">
                {submitError}
              </p>
            )}
            <div className="review__actions">
              <button type="button" className="btn btn--line" onClick={back}>
                Volver a la última
              </button>
              <button
                type="button"
                className="btn btn--gold"
                onClick={submit}
                disabled={submitting || missingCategories.length > 0}
              >
                {submitting ? 'Enviando…' : 'Enviar voto'}
              </button>
            </div>
          </section>
        )}

        {view === 'receipt' && (
          <section className="paper-card receipt" aria-labelledby="receipt-title">
            <div className="stamp" aria-hidden="true">
              VOTO EMITIDO
            </div>
            <h1 id="receipt-title">Listo, {data.member.name}.</h1>
            <p className="paper-lede">
              Tu boleta quedó registrada{submittedAt ? ` el ${formatDate(submittedAt)}` : ''}.
            </p>
            {data.status === 'open' ? (
              <>
                <p>Podés cambiar tu voto hasta que cierre la votación.</p>
                <div className="receipt__actions">
                  <button
                    type="button"
                    className="btn btn--gold"
                    onClick={() => {
                      setView('ballot');
                      setStep(0);
                      goTop();
                    }}
                  >
                    Editar mi voto
                  </button>
                  <button
                    type="button"
                    className="btn btn--line"
                    onClick={() => {
                      setView('review');
                      goTop();
                    }}
                  >
                    Ver mi boleta
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>La votación ya cerró. Nos vemos en la entrega.</p>
                {data.revealed && (
                  <a className="btn btn--gold" href="/resultados">
                    Ver el acta de ganadores
                  </a>
                )}
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
