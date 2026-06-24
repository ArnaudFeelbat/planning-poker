import { Redis } from '@upstash/redis';
import { Session } from './types';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const TTL = 60 * 60 * 24; // 24h en secondes
const key = (id: string) => `pp:session:${id}`;

export async function getSession(id: string): Promise<Session | null> {
  return await redis.get<Session>(key(id));
}

export async function createSession(
  id: string,
  name: string,
  hostId: string,
  hostName: string
): Promise<Session> {
  const session: Session = {
    id,
    name,
    topic: '',
    revealed: false,
    participants: {
      [hostId]: { id: hostId, name: hostName, vote: null, isHost: true },
    },
    createdAt: Date.now(),
  };
  await redis.set(key(id), session, { ex: TTL });
  return session;
}

export async function updateSession(
  id: string,
  updater: (s: Session) => Session
): Promise<Session | null> {
  const session = await getSession(id);
  if (!session) return null;
  const updated = updater(session);
  await redis.set(key(id), updated, { ex: TTL });
  return updated;
}

export async function deleteSession(id: string) {
  await redis.del(key(id));
}

// No-op : TTL Redis gère l'expiration automatiquement
export function cleanOldSessions() {}
