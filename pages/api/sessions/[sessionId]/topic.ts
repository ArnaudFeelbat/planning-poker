import type { NextApiRequest, NextApiResponse } from 'next';
import { getSession, updateSession } from '../../../lib/store';
import { getPusher, channelName } from '../../../lib/pusher-server';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const { participantId, topic } = req.body;

  const session = getSession(sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!session.participants[participantId]?.isHost) return res.status(403).json({ error: 'Only host can set topic' });

  updateSession(sessionId, (s) => ({ ...s, topic: topic ?? '' }));

  await getPusher().trigger(channelName(sessionId), 'session-update', {
    type: 'topic-changed',
    topic,
    session: getSession(sessionId),
  });

  return res.status(200).json({ ok: true });
}
