'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Trophy from './Trophy';

type Status = {
  edition: string;
  groupName: string;
  status: 'open' | 'closed';
  revealed: boolean;
  voted: number;
  total: number;
};

export default function LoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d) setStatus(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'No pudimos validar tu número.');
        return;
      }
      router.push('/votar');
      router.refresh();
    } catch {
      setError('Revisá tu conexión e intentá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  const edition = status?.edition ?? '2026';
  const groupName = status?.groupName ?? 'Tribilines 0,007 per capita';

  return (
    <main className="landing">
      <div className="landing__frame">
        <header className="landing__top">
          <span>{groupName}</span>
          <span>Edición {edition}</span>
        </header>

        <div className="landing__main">
          <section className="landing__hero" aria-labelledby="titulo">
            <h1 id="titulo" className="landing__title">
              <span className="landing__los">Los</span>
              <span className="landing__name">Tribilines</span>
              <span className="landing__year">{edition}</span>
            </h1>
            <p className="landing__tagline">La gala del año.</p>
            <p className="landing__lede">
              Diez premios. Dieciocho candidatos. Un solo ganador por categoría. Votá ahora y guardate el
              sábado 26 para la entrega.
            </p>
            <div className="landing__date" aria-label="Sábado 26 de diciembre de 2026">
              <span className="landing__date-day">Sábado</span>
              <strong className="landing__date-num">26 · 12</strong>
              <span className="landing__date-year">{edition}</span>
            </div>
            <p className="landing__place">Santiago del Estero · Juntada de fin de año</p>
          </section>

          <aside className="landing__side">
            <div className="landing__trophy">
              <Trophy />
            </div>
            <form className="login-card" onSubmit={submit} noValidate>
              <h2 className="login-card__title">Ingresá con tu número</h2>
              <label htmlFor="phone" className="sr-only">
                Tu número de teléfono
              </label>
              <input
                id="phone"
                name="phone"
                className="login-card__input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Ej. 385 555 1234"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (error) setError('');
                }}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                maxLength={24}
              />
              {error && (
                <p id="login-error" className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button className="btn btn--gold btn--full" type="submit" disabled={busy || !phone.trim()}>
                {busy ? 'Entrando…' : 'Entrar a votar'}
              </button>

              {status && (
                <div className="login-card__status">
                  {status.revealed ? (
                    <p>
                      Los resultados ya están publicados.{' '}
                      <a href="/resultados">Ver el acta</a>
                    </p>
                  ) : status.status === 'open' ? (
                    <p>
                      Votación abierta · <strong>{status.voted} de {status.total}</strong> ya votaron.
                    </p>
                  ) : (
                    <p>La votación está cerrada. Nos vemos en la entrega.</p>
                  )}
                </div>
              )}
            </form>
            <p className="landing__note">
              Solo para los {status?.total ?? 18} del grupo. Tu número no se muestra en la web.
            </p>
          </aside>
        </div>

        <footer className="landing__foot">
          <span>Los Tribilines {edition}</span>
          <span>Un voto por persona · sin autovoto</span>
        </footer>
      </div>
    </main>
  );
}
