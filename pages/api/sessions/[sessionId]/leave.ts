import { channelName, getPusher } from "@/lib/pusher-server";
import { getSession, updateSession } from "@/lib/store";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const { participantId } = req.body;

  const session = await getSession(sessionId);
  if (!session) return res.status(200).json({ ok: true });

  await updateSession(sessionId, (s) => {
    const participants = { ...s.participants };
    delete participants[participantId];
    return { ...s, participants };
  });

  const updated = await getSession(sessionId);

  await getPusher().trigger(channelName(sessionId), "session-update", {
    type: "participant-left",
    participantId,
    session: updated,
  });

  return res.status(200).json({ ok: true });
}
