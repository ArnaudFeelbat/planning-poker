import type { NextApiRequest, NextApiResponse } from 'next';
import { getSession, updateSession } from '../../../lib/store';
import { getPusher, channelName } from '../../../lib/pusher-server';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const { participantId } = req.body;

  const session = getSession(sessionId);
  if (!session) return res.status(200).json({ ok: true });

  updateSession(sessionId, (s) => {
    const participants = { ...s.participants };
    delete participants[participantId];
    return { ...s, participants };
  });

  await getPusher().trigger(channelName(sessionId), 'session-update', {
    type: 'participant-left',
    participantId,
    session: getSession(sessionId),
  });

  return res.status(200).json({ ok: true });
}
