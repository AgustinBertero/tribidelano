'use client';

import React, { useCallback, useEffect, useState } from 'react';
import MemberAvatar from './MemberAvatar';

type AdminMember = { id: string; name: string; avatar: string | null; voted: boolean };
type AdminState = {
  edition: string;
  groupName: string;
  status: 'open' | 'closed';
  revealed: boolean;
  votedCount: number;
  total: number;
  members: AdminMember[];
};

export default function AdminClient() {
  const [state, setState] = useState<AdminState | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/state', { cache: 'no-store' });
      if (res.status === 401) {
        setLocked(true);
        setState(null);
        return;
      }
      if (!res.ok) {
        setMsg('No pudimos cargar el panel.');
        return;
      }
      const json = (await res.json()) as AdminState;
      setState(json);
      setLocked(false);
      setDrafts({});
    } catch {
      setMsg('Revisá tu conexión.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(json.error || 'No pudimos validar la contraseña.');
        return;
      }
      setPassword('');
      setLoading(true);
      await load();
    } catch {
      setLoginError('Revisá tu conexión.');
    } finally {
      setBusy(false);
    }
  }

  async function action(kind: 'open' | 'close' | 'reveal' | 'hide') {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/admin/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: kind }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setLocked(true);
        return;
      }
      if (!res.ok) {
        setMsg(json.error || 'No se pudo cambiar el estado.');
        return;
      }
      setState(json as AdminState);
    } catch {
      setMsg('Revisá tu conexión.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setState(null);
    setLocked(true);
  }

  async function saveMember(id: string) {
    if (!state) return;
    const original = state.members.find((m) => m.id === id);
    const name = (drafts[id] ?? '').trim();
    if (!original || !name || name === original.name) return;
    setSavingId(id);
    setMsg('');
    try {
      const res = await fetch(`/api/admin/members/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(json.error || 'No se pudo guardar el nombre.');
        return;
      }
      setState((prev) =>
        prev ? { ...prev, members: prev.members.map((m) => (m.id === id ? { ...m, name } : m)) } : prev,
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch {
      setMsg('Revisá tu conexión.');
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return (
      <main className="app-shell">
        <div className="loading" role="status">
          Cargando panel…
        </div>
      </main>
    );
  }

  if (locked || !state) {
    return (
      <main className="app-shell app-shell--center">
        <form className="paper-card admin-login" onSubmit={login}>
          <p className="stamp-mini">Panel de organización</p>
          <h1>Los Tribilines</h1>
          <p className="paper-lede">Solo el organizador.</p>
          <label htmlFor="admin-pass" className="sr-only">
            Contraseña de administración
          </label>
          <input
            id="admin-pass"
            className="login-card__input"
            type="password"
            autoComplete="current-password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (loginError) setLoginError('');
            }}
          />
          {loginError && (
            <p className="form-error" role="alert">
              {loginError}
            </p>
          )}
          <button className="btn btn--gold btn--full" type="submit" disabled={busy || !password}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
          <a href="/" className="link-btn admin-login__back">
            Volver al inicio
          </a>
        </form>
      </main>
    );
  }

  const { status, revealed, votedCount, total, members } = state;

  return (
    <div className="app-shell">
      <header className="app-top">
        <div className="app-brand">
          <span>Los Tribilines {state.edition} · Panel</span>
        </div>
        <div className="app-user">
          <button type="button" className="link-btn" onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      <main className="app-main admin">
        <div className="admin-grid">
          <section className="paper-card admin-card">
            <p className="mini">Estado</p>
            <h2>{status === 'open' ? 'Votación abierta' : 'Votación cerrada'}</h2>
            <p className="paper-lede">
              {status === 'open'
                ? 'Los integrantes pueden votar y editar su boleta.'
                : revealed
                  ? 'Los resultados están publicados.'
                  : 'La votación cerró. Podés revelar los resultados.'}
            </p>
            <div className="admin-actions">
              {status === 'open' ? (
                <button type="button" className="btn btn--line" onClick={() => action('close')} disabled={busy}>
                  Cerrar votación
                </button>
              ) : (
                <button type="button" className="btn btn--line" onClick={() => action('open')} disabled={busy}>
                  Abrir votación
                </button>
              )}
              {status === 'closed' && !revealed && (
                <button type="button" className="btn btn--gold" onClick={() => action('reveal')} disabled={busy}>
                  Revelar resultados
                </button>
              )}
              {revealed && (
                <button type="button" className="btn btn--line" onClick={() => action('hide')} disabled={busy}>
                  Ocultar resultados
                </button>
              )}
            </div>
            <div className="admin-links">
              <a href="/entrega" target="_blank" rel="noopener noreferrer">
                Abrir Modo entrega ↗
              </a>
              <a href="/resultados" target="_blank" rel="noopener noreferrer">
                Ver acta pública ↗
              </a>
            </div>
            {msg && (
              <p className="form-error" role="alert">
                {msg}
              </p>
            )}
          </section>

          <section className="paper-card admin-card">
            <p className="mini">Participación</p>
            <h2>
              {votedCount} <span className="admin-score__of">de {total}</span>
            </h2>
            <div
              className="admin-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={votedCount}
              aria-label="Integrantes que ya votaron"
            >
              <span style={{ width: `${total ? (votedCount / total) * 100 : 0}%` }} />
            </div>
            <p className="paper-lede">
              {votedCount === total ? 'Votaron todos.' : `Faltan ${total - votedCount}.`} Solo se ve quién votó, nunca a quién.
            </p>
          </section>
        </div>

        <section className="paper-card admin-members">
          <h2>Integrantes</h2>
          <p className="paper-lede">Podés corregir un nombre y guardar. No se ven las boletas.</p>
          <ul className="admin-list">
            {[...members]
              .sort((a, b) => Number(a.voted) - Number(b.voted) || a.name.localeCompare(b.name, 'es'))
              .map((m) => {
                const draft = drafts[m.id];
                const dirty = draft !== undefined && draft.trim() !== m.name && draft.trim().length > 0;
                return (
                  <li key={m.id} className="admin-row">
                    <MemberAvatar member={m} size="sm" />
                    <input
                      className="admin-row__input"
                      value={draft ?? m.name}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                      aria-label={`Nombre de ${m.name}`}
                      maxLength={40}
                    />
                    {dirty && (
                      <button
                        type="button"
                        className="btn btn--small btn--gold"
                        onClick={() => saveMember(m.id)}
                        disabled={savingId === m.id}
                      >
                        {savingId === m.id ? '…' : 'Guardar'}
                      </button>
                    )}
                    <span className={`vote-tag ${m.voted ? 'vote-tag--yes' : ''}`}>
                      {m.voted ? 'Votó' : 'Falta'}
                    </span>
                  </li>
                );
              })}
          </ul>
        </section>
      </main>
    </div>
  );
}
