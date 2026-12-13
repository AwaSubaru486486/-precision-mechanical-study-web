import { createContext, useContext, useState, type ReactNode } from "react";
import type { ChapterData } from "../course/data";

export type Card = {
  title: string;
  path: string;
  check: NonNullable<ChapterData["sections"][number]["learning"]>["check"];
};

export type RoundState = { deck: Card[]; answers: number[]; index: number };
type ReturnPoint = RoundState & {
  chapterId: string;
  origin: string;
  lesson: string;
  offset: number;
};

type Session = { saved?: ReturnPoint; save: (point?: ReturnPoint) => void };
const Context = createContext<Session | null>(null);

// Only cross-page review needs a snapshot. A refresh, closing the round or
// starting another deck discards it. Permanent mistakes live in progress.ts.
export function RoundSession({ children }: { children: ReactNode }) {
  const [saved, save] = useState<ReturnPoint>();
  return <Context.Provider value={{saved, save}}>{children}</Context.Provider>;
}

export function useRoundSession() {
  const session = useContext(Context);
  if (!session) throw new Error("快测需要学习会话");
  return session;
}
