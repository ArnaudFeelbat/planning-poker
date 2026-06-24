export const FIBONACCI_CARDS = ['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕'];

export type VoteValue = string | null;

export interface Participant {
  id: string;
  name: string;
  vote: VoteValue;
  isHost: boolean;
}

export interface Session {
  id: string;
  name: string;
  topic: string;
  revealed: boolean;
  participants: Record<string, Participant>;
  createdAt: number;
}

export interface SessionState {
  session: Session;
  myId: string;
}

export type PusherEvent =
  | { type: 'session-update'; session: Session }
  | { type: 'participant-joined'; participant: Participant }
  | { type: 'participant-left'; participantId: string }
  | { type: 'vote-cast'; participantId: string; hasVoted: boolean }
  | { type: 'votes-revealed'; participants: Record<string, Participant> }
  | { type: 'round-reset'; session: Session }
  | { type: 'topic-changed'; topic: string };
