import type { NextApiRequest, NextApiResponse } from 'next';
import { v4 as uuidv4 } from 'uuid';
import { getSession, updateSession } from '../../../lib/store';
import { getPusher, channelName } from '../../../lib/pusher-server';
import { Participant } from '../../../lib/types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const { name } = req.body;

  if (!name?.trim()) return res.status(400).json({ error: 'name is required' });

  const session = getSession(sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const participantId = uuidv4();
  const participant: Participant = {
    id: participantId,
    name: name.trim(),
    vote: null,
    isHost: false,
  };

  updateSession(sessionId, (s) => ({
    ...s,
    participants: { ...s.participants, [participantId]: participant },
  }));

  await getPusher().trigger(channelName(sessionId), 'session-update', {
    type: 'participant-joined',
    participant,
    session: getSession(sessionId),
  });

  return res.status(200).json({ myId: participantId, session: getSession(sessionId) });
}
