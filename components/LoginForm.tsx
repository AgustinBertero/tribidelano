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
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [masked, setMasked] = useState('');
  const [cooldown, setCooldown] = useState(0);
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

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || cooldown > 0) return;
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'No pudimos enviarte el código.');
        if (data.retryAfter) setCooldown(Number(data.retryAfter) || 20);
        return;
      }
      setMasked(data.maskedPhone || '');
      setCooldown(Number(data.resendAfter) || 20);
      setCode('');
      setStep('code');
    } catch {
      setError('Revisá tu conexión e intentá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const clean = code.replace(/\D/g, '');
    if (clean.length !== 6) {
      setError('El código tiene 6 dígitos.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'No pudimos verificar el código.');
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
  const groupName = status?.groupName ?? 'Tribilines';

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
              Trece premios. Dieciocho candidatos. Un solo ganador por categoría. Votá ahora y guardate el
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

            {step === 'phone' ? (
              <form className="login-card" onSubmit={requestCode} noValidate>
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
                  {busy ? 'Enviando código…' : 'Recibir código por WhatsApp'}
                </button>
                <p className="login-card__hint">Te mandamos un código de 6 dígitos al WhatsApp.</p>
              </form>
            ) : (
              <form className="login-card" onSubmit={verifyCode} noValidate>
                <h2 className="login-card__title">Tu código por WhatsApp</h2>
                <p className="login-card__sent">
                  Te mandamos un código de 6 dígitos al <strong>{masked || 'tu número'}</strong>.
                </p>
                <label htmlFor="otp" className="sr-only">
                  Código de 6 dígitos
                </label>
                <input
                  id="otp"
                  name="otp"
                  className="login-card__input login-card__input--code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  placeholder="000000"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (error) setError('');
                  }}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  autoFocus
                />
                {error && (
                  <p id="login-error" className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="btn btn--gold btn--full" type="submit" disabled={busy || code.length !== 6}>
                  {busy ? 'Verificando…' : 'Entrar y votar'}
                </button>
                <div className="login-card__links">
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => requestCode()}
                    disabled={cooldown > 0 || busy}
                  >
                    {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar código'}
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setStep('phone');
                      setCode('');
                      setError('');
                      setCooldown(0);
                    }}
                    disabled={busy}
                  >
                    Usar otro número
                  </button>
                </div>
              </form>
            )}

            {status && (
              <div className="landing__status">
                {status.revealed ? (
                  <p>
                    Los resultados ya están publicados. <a href="/resultados">Ver el acta</a>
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
