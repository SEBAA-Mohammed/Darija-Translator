import type { Translation } from "./api";

export type HistoryEntry = Translation & {
  id: string;
  createdAt: number;
};
