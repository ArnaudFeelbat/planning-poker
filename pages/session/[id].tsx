import { FIBONACCI_CARDS, Session } from "@/lib/types";
import { useRouter } from "next/router";
import Pusher from "pusher-js";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./session.module.css";

function average(votes: string[]): string {
  const nums = votes.map(Number).filter((v) => !isNaN(v));
  if (!nums.length) return "—";
  return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
}

function recommendation(votes: string[]): string {
  const nums = votes.map(Number).filter((v) => !isNaN(v));
  if (!nums.length) return "—";
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  const fib = [0, 1, 2, 3, 5, 8, 13, 21];
  return String(
    fib.reduce((prev, curr) =>
      Math.abs(curr - avg) < Math.abs(prev - avg) ? curr : prev,
    ),
  );
}

export default function SessionPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };

  const [session, setSession] = useState<Session | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [myVote, setMyVote] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [editingTopic, setEditingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [newRoundTopic, setNewRoundTopic] = useState("");
  const [showNewRound, setShowNewRound] = useState(false);
  const pusherRef = useRef<Pusher | null>(null);
  const topicInputRef = useRef<HTMLInputElement>(null);

  const me = session?.participants[myId ?? ""];
  const isHost = me?.isHost ?? false;
  const participants = session ? Object.values(session.participants) : [];
  const votedCount = participants.filter((p) => p.vote !== null).length;
  const allVoted =
    participants.length > 0 && votedCount === participants.length;
  const votes = session?.revealed ? participants.map((p) => p.vote ?? "?") : [];
  const numericVotes = votes.filter((v) => v !== "?" && v !== "☕");

  // Load session & my identity
  useEffect(() => {
    if (!id) return;
    const storedMyId = localStorage.getItem(`pp_${id}`);
    if (!storedMyId) {
      router.replace(`/?join=${id}`);
      return;
    }
    setMyId(storedMyId);

    fetch(`/api/sessions/${id}/state`)
      .then((r) => {
        if (r.status === 404) {
          setNotFound(true);
          setLoading(false);
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        setSession(data.session);
        setTopic(data.session.topic);
        setMyVote(data.session.participants[storedMyId]?.vote ?? null);
        setLoading(false);
      });
  }, [id, router]);

  // Pusher real-time
  useEffect(() => {
    if (!id || !myId) return;

    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });
    pusherRef.current = pusher;

    const channel = pusher.subscribe(`poker-${id}`);
    channel.bind("session-update", (data: { session: Session }) => {
      setSession(data.session);
      setTopic(data.session.topic);
      if (!data.session.revealed) {
        // On reset, clear my local vote
        setMyVote(data.session.participants[myId]?.vote ?? null);
      }
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(`poker-${id}`);
      pusher.disconnect();
    };
  }, [id, myId]);

  // Leave on unload
  useEffect(() => {
    if (!id || !myId) return;
    const handleUnload = () => {
      navigator.sendBeacon(
        `/api/sessions/${id}/leave`,
        JSON.stringify({ participantId: myId }),
      );
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [id, myId]);

  const castVote = useCallback(
    async (value: string) => {
      const next = myVote === value ? null : value;
      setMyVote(next);
      await fetch(`/api/sessions/${id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId: myId, vote: next }),
      });
    },
    [id, myId, myVote],
  );

  const reveal = useCallback(async () => {
    await fetch(`/api/sessions/${id}/reveal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId: myId }),
    });
  }, [id, myId]);

  const reset = useCallback(
    async (newTopic?: string) => {
      await fetch(`/api/sessions/${id}/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId: myId, topic: newTopic ?? topic }),
      });
      setShowNewRound(false);
      setNewRoundTopic("");
    },
    [id, myId, topic],
  );

  const saveTopic = useCallback(async () => {
    await fetch(`/api/sessions/${id}/topic`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId: myId, topic: topicDraft }),
    });
    setEditingTopic(false);
  }, [id, myId, topicDraft]);

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/?join=${id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading)
    return (
      <div className={styles.centered}>
        <div className={styles.spinner} />
      </div>
    );

  if (notFound)
    return (
      <div className={styles.centered}>
        <div className={styles.notFound}>
          <p>Session introuvable ou expirée.</p>
          <button
            className={styles.btnPrimary}
            onClick={() => router.push("/")}
          >
            Accueil
          </button>
        </div>
      </div>
    );

  if (!session || !myId) return null;

  return (
    <div className={styles.layout}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.logo}>🂠</span>
          <div>
            <h1 className={styles.sessionName}>{session.name}</h1>
            <span className={styles.sessionCode}>
              Code : <strong>{id}</strong>
            </span>
          </div>
        </div>
        <div className={styles.headerRight}>
          <button className={styles.shareBtn} onClick={copyLink}>
            {copied ? "✓ Copié !" : "🔗 Partager"}
          </button>
        </div>
      </header>

      <div className={styles.content}>
        {/* Topic */}
        <section className={styles.topicSection}>
          {!editingTopic ? (
            <div className={styles.topicDisplay}>
              <span className={styles.topicLabel}>Story / Sujet</span>
              <p className={styles.topicText}>
                {topic || (
                  <span className={styles.topicEmpty}>Aucun sujet défini</span>
                )}
              </p>
              {isHost && !session.revealed && (
                <button
                  className={styles.editBtn}
                  onClick={() => {
                    setTopicDraft(topic);
                    setEditingTopic(true);
                    setTimeout(() => topicInputRef.current?.focus(), 50);
                  }}
                >
                  Modifier
                </button>
              )}
            </div>
          ) : (
            <div className={styles.topicEdit}>
              <input
                ref={topicInputRef}
                className={styles.topicInput}
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                placeholder="Nom de la story ou description…"
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveTopic();
                  if (e.key === "Escape") setEditingTopic(false);
                }}
              />
              <div className={styles.topicEditBtns}>
                <button className={styles.btnPrimary} onClick={saveTopic}>
                  Enregistrer
                </button>
                <button
                  className={styles.btnGhost}
                  onClick={() => setEditingTopic(false)}
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Participants table */}
        <section className={styles.table}>
          <div className={styles.tableTitle}>
            <span>Participants ({participants.length})</span>
            <span className={styles.voteCount}>
              {votedCount}/{participants.length} ont voté
            </span>
          </div>
          <div className={styles.participantGrid}>
            {participants.map((p) => (
              <div
                key={p.id}
                className={`${styles.participant} ${p.id === myId ? styles.participantMe : ""}`}
              >
                <div
                  className={`${styles.pCard} ${p.vote !== null ? styles.pCardVoted : ""} ${session.revealed ? styles.pCardRevealed : ""}`}
                >
                  {session.revealed ? (
                    <span className={styles.pCardValue}>{p.vote ?? "—"}</span>
                  ) : p.vote !== null ? (
                    <span className={styles.pCardBack}>✓</span>
                  ) : (
                    <span className={styles.pCardEmpty}>…</span>
                  )}
                </div>
                <span className={styles.pName}>
                  {p.name}
                  {p.isHost && <span className={styles.hostBadge}>host</span>}
                  {p.id === myId && <span className={styles.meBadge}>moi</span>}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Results (after reveal) */}
        {session.revealed && (
          <section className={styles.results}>
            <div className={styles.resultStats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>
                  {average(numericVotes)}
                </span>
                <span className={styles.statLabel}>Moyenne</span>
              </div>
              <div className={styles.statDivider} />
              <div className={styles.stat}>
                <span className={`${styles.statValue} ${styles.statHighlight}`}>
                  {recommendation(numericVotes)}
                </span>
                <span className={styles.statLabel}>Recommandé</span>
              </div>
              <div className={styles.statDivider} />
              <div className={styles.stat}>
                <span className={styles.statValue}>
                  {Math.min(...numericVotes.map(Number))} –{" "}
                  {Math.max(...numericVotes.map(Number))}
                </span>
                <span className={styles.statLabel}>Écart</span>
              </div>
            </div>

            {/* Distribution */}
            <div className={styles.distribution}>
              {FIBONACCI_CARDS.map((card) => {
                const count = participants.filter(
                  (p) => p.vote === card,
                ).length;
                if (count === 0) return null;
                return (
                  <div key={card} className={styles.distItem}>
                    <div
                      className={styles.distBar}
                      style={
                        {
                          "--pct": `${(count / participants.length) * 100}%`,
                        } as React.CSSProperties
                      }
                    />
                    <span className={styles.distCard}>{card}</span>
                    <span className={styles.distCount}>{count}</span>
                  </div>
                );
              })}
            </div>

            {isHost && !showNewRound && (
              <button
                className={styles.btnPrimary}
                onClick={() => setShowNewRound(true)}
              >
                → Nouveau tour
              </button>
            )}

            {isHost && showNewRound && (
              <div className={styles.newRoundForm}>
                <input
                  className={styles.topicInput}
                  value={newRoundTopic}
                  onChange={(e) => setNewRoundTopic(e.target.value)}
                  placeholder="Sujet du prochain tour (optionnel)…"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") reset(newRoundTopic || topic);
                  }}
                />
                <div className={styles.topicEditBtns}>
                  <button
                    className={styles.btnPrimary}
                    onClick={() => reset(newRoundTopic || topic)}
                  >
                    Lancer le tour
                  </button>
                  <button
                    className={styles.btnGhost}
                    onClick={() => setShowNewRound(false)}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Voting cards */}
        {!session.revealed && (
          <section className={styles.votingSection}>
            <p className={styles.votingLabel}>Votre estimation</p>
            <div className={styles.cards}>
              {FIBONACCI_CARDS.map((card) => (
                <button
                  key={card}
                  className={`${styles.voteCard} ${myVote === card ? styles.voteCardSelected : ""}`}
                  onClick={() => castVote(card)}
                  title={`Voter ${card}`}
                >
                  {card}
                </button>
              ))}
            </div>

            {isHost && (
              <button
                className={`${styles.revealBtn} ${allVoted ? styles.revealBtnReady : ""}`}
                onClick={reveal}
                disabled={votedCount === 0}
              >
                {allVoted
                  ? "🎯 Révéler les votes"
                  : `Révéler les votes (${votedCount}/${participants.length})`}
              </button>
            )}
            {!isHost && (
              <p className={styles.waitingNote}>
                {myVote
                  ? `Vous avez voté ${myVote} — en attente de la révélation…`
                  : "Choisissez une carte pour voter"}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
