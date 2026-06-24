import { channelName, getPusher } from "@/lib/pusher-server";
import { getSession, updateSession } from "@/lib/store";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const { participantId, topic } = req.body;

  const session = await getSession(sessionId);
  if (!session) return res.status(404).json({ error: "Session not found" });
  if (!session.participants[participantId]?.isHost)
    return res.status(403).json({ error: "Only host can reset" });

  await updateSession(sessionId, (s) => ({
    ...s,
    revealed: false,
    topic: topic ?? s.topic,
    participants: Object.fromEntries(
      Object.entries(s.participants).map(([id, p]) => [
        id,
        { ...p, vote: null },
      ]),
    ),
  }));

  const updated = await getSession(sessionId);

  await getPusher().trigger(channelName(sessionId), "session-update", {
    type: "round-reset",
    session: updated,
  });

  return res.status(200).json({ ok: true });
}
