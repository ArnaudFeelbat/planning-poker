import { channelName, getPusher } from "@/lib/pusher-server";
import { getSession, updateSession } from "@/lib/store";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const { participantId, vote } = req.body;

  const session = await getSession(sessionId);
  if (!session) return res.status(404).json({ error: "Session not found" });
  if (session.revealed)
    return res.status(400).json({ error: "Votes already revealed" });
  if (!session.participants[participantId])
    return res.status(403).json({ error: "Not in session" });

  await updateSession(sessionId, (s) => ({
    ...s,
    participants: {
      ...s.participants,
      [participantId]: { ...s.participants[participantId], vote },
    },
  }));

  const updated = await getSession(sessionId);

  await getPusher().trigger(channelName(sessionId), "session-update", {
    type: "vote-cast",
    participantId,
    hasVoted: vote !== null,
    session: updated,
  });

  return res.status(200).json({ ok: true });
}
