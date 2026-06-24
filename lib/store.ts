import { Session } from './types';

// In-memory store — resets on cold start, fine for free Vercel tier
// For production persistence, replace with Redis or Upstash
const sessions: Record<string, Session> = {};

export function getSession(id: string): Session | undefined {
  return sessions[id];
}

export function createSession(id: string, name: string, hostId: string, hostName: string): Session {
  const session: Session = {
    id,
    name,
    topic: '',
    revealed: false,
    participants: {
      [hostId]: {
        id: hostId,
        name: hostName,
        vote: null,
        isHost: true,
      },
    },
    createdAt: Date.now(),
  };
  sessions[id] = session;
  return session;
}

export function updateSession(id: string, updater: (s: Session) => Session): Session | null {
  const session = sessions[id];
  if (!session) return null;
  sessions[id] = updater(session);
  return sessions[id];
}

export function deleteSession(id: string) {
  delete sessions[id];
}

// Clean sessions older than 24h
export function cleanOldSessions() {
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;
  for (const id in sessions) {
    if (now - sessions[id].createdAt > oneDayMs) {
      delete sessions[id];
    }
  }
}
