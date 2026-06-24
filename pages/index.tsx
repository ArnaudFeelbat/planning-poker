import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import styles from './index.module.css';

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home');
  const [sessionName, setSessionName] = useState('');
  const [hostName, setHostName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill join code from URL param
  useEffect(() => {
    const { join } = router.query;
    if (join && typeof join === 'string') {
      setJoinCode(join.toUpperCase());
      setMode('join');
    }
  }, [router.query]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionName.trim() || !hostName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/sessions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionName, hostName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem(`pp_${data.sessionId}`, data.myId);
      router.push(`/session/${data.sessionId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur inattendue');
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode.trim() || !joinName.trim()) return;
    setLoading(true);
    setError('');
    const code = joinCode.trim().toUpperCase();
    try {
      const res = await fetch(`/api/sessions/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: joinName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem(`pp_${code}`, data.myId);
      router.push(`/session/${code}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Session introuvable');
      setLoading(false);
    }
  }

  return (
    <main className={styles.main}>
      <div className={styles.hero}>
        <div className={styles.logo}>
          <span className={styles.logoCards}>🂠🂡🂢</span>
        </div>
        <h1 className={styles.title}>Poker Planning</h1>
        <p className={styles.subtitle}>Estimez vos stories en équipe — sans compte, sans friction.</p>
      </div>

      <div className={styles.card}>
        {mode === 'home' && (
          <div className={styles.actions}>
            <button className={styles.btnPrimary} onClick={() => setMode('create')}>
              Créer une session
            </button>
            <button className={styles.btnSecondary} onClick={() => setMode('join')}>
              Rejoindre une session
            </button>
          </div>
        )}

        {mode === 'create' && (
          <form onSubmit={handleCreate} className={styles.form}>
            <button type="button" className={styles.back} onClick={() => { setMode('home'); setError(''); }}>
              ← Retour
            </button>
            <h2 className={styles.formTitle}>Nouvelle session</h2>
            <label className={styles.label}>
              Nom de la session
              <input
                className={styles.input}
                type="text"
                placeholder="ex: Sprint 42 — Estimation"
                value={sessionName}
                onChange={e => setSessionName(e.target.value)}
                maxLength={60}
                required
                autoFocus
              />
            </label>
            <label className={styles.label}>
              Votre prénom
              <input
                className={styles.input}
                type="text"
                placeholder="ex: Marie"
                value={hostName}
                onChange={e => setHostName(e.target.value)}
                maxLength={30}
                required
              />
            </label>
            {error && <p className={styles.error}>{error}</p>}
            <button className={styles.btnPrimary} type="submit" disabled={loading}>
              {loading ? 'Création…' : 'Créer et entrer'}
            </button>
          </form>
        )}

        {mode === 'join' && (
          <form onSubmit={handleJoin} className={styles.form}>
            <button type="button" className={styles.back} onClick={() => { setMode('home'); setError(''); }}>
              ← Retour
            </button>
            <h2 className={styles.formTitle}>Rejoindre</h2>
            <label className={styles.label}>
              Code de session
              <input
                className={styles.input}
                type="text"
                placeholder="ex: A1B2C3D4"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                maxLength={8}
                required
                autoFocus={!joinCode}
              />
            </label>
            <label className={styles.label}>
              Votre prénom
              <input
                className={styles.input}
                type="text"
                placeholder="ex: Thomas"
                value={joinName}
                onChange={e => setJoinName(e.target.value)}
                maxLength={30}
                required
              />
            </label>
            {error && <p className={styles.error}>{error}</p>}
            <button className={styles.btnPrimary} type="submit" disabled={loading}>
              {loading ? 'Connexion…' : 'Rejoindre'}
            </button>
          </form>
        )}
      </div>

      <p className={styles.footnote}>
        Aucun compte requis · Sessions ephémères · Open source
      </p>
    </main>
  );
}
