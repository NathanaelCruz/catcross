import { api } from "./client";

// Formato de um score vindo da API (espelha o model Score do Prisma).
export type Score = {
  id: number;
  player: string;
  points: number;
  level: number;
  wave: number;
  won: boolean;
  durationMs: number | null;
  createdAt: string;
};

// Dados enviados ao salvar um placar.
export type ScoreInput = {
  player: string;
  points: number;
  level: number;
  wave: number;
  won: boolean;
  durationMs: number | null;
};

// GET /ranking
export function getRanking(limit = 10): Promise<Score[]> {
  return api<Score[]>(`/ranking?limit=${limit}`);
}

// POST /scores
export function postScore(input: ScoreInput): Promise<Score> {
  return api<Score>("/scores", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
