import { cleanOldSessions, createSession } from "@/lib/store";
import type { NextApiRequest, NextApiResponse } from "next";
import { v4 as uuidv4 } from "uuid";
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  const { sessionName, hostName } = req.body;
  if (!sessionName?.trim() || !hostName?.trim()) {
    return res
      .status(400)
      .json({ error: "sessionName and hostName are required" });
  }

  cleanOldSessions();

  const sessionId = uuidv4().slice(0, 8).toUpperCase();
  const hostId = uuidv4();
  const session = createSession(
    sessionId,
    sessionName.trim(),
    hostId,
    hostName.trim(),
  );

  return res.status(201).json({ sessionId: session.id, myId: hostId });
}
