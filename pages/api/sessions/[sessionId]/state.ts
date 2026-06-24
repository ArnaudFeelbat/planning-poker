import { getSession } from "@/lib/store";
import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") return res.status(405).end();

  const { sessionId } = req.query as { sessionId: string };
  const session = getSession(sessionId);

  if (!session) return res.status(404).json({ error: "Session not found" });

  return res.status(200).json({ session });
}
