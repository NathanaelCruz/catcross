// ============================================================================
// API do Catcross — Fastify + Prisma
// ----------------------------------------------------------------------------
// Sobe um servidor HTTP com rotas para salvar e listar placares (scores).
// O navegador (jogo) chama estas rotas; elas falam com o Postgres via Prisma.
// ============================================================================
import Fastify from "fastify";
import cors from "@fastify/cors";
import { prisma } from "./prisma.js";

const app = Fastify({ logger: true });

// CORS: libera o front (Vite roda em outra porta, ex.: 5173) a chamar a API.
await app.register(cors, { origin: true });

// Rota de saúde — útil pra checar se o servidor está de pé.
app.get("/health", async () => {
  return { status: "ok" };
});

// GET /ranking?limit=10 -> o ranking.
// Ordem: quem VENCEU (chegou ao nível 50) vem primeiro; entre os vencedores, o
// mais RÁPIDO (menor durationMs) na frente; o resto é ordenado por pontos.
app.get("/ranking", async (request) => {
  const { limit } = request.query as { limit?: string };
  const take = Math.min(Number(limit) || 10, 50);

  const scores = await prisma.score.findMany({
    orderBy: [{ won: "desc" }, { durationMs: "asc" }, { points: "desc" }],
    take,
  });
  return scores;
});

// POST /scores -> salva um novo placar.
// Corpo: { player, points, level?, wave?, won?, durationMs? }
app.post("/scores", async (request, reply) => {
  const body = request.body as {
    player?: string;
    points?: number;
    level?: number;
    wave?: number;
    won?: boolean;
    durationMs?: number | null;
  };

  // Validação mínima (bem simples, dá pra melhorar depois).
  if (!body.player || typeof body.points !== "number") {
    return reply.status(400).send({ error: "player e points são obrigatórios" });
  }

  const score = await prisma.score.create({
    data: {
      player: body.player.slice(0, 30),
      points: body.points,
      level: body.level ?? 1,
      wave: body.wave ?? 1,
      won: body.won ?? false,
      durationMs: body.won ? (body.durationMs ?? null) : null,
    },
  });
  return reply.status(201).send(score);
});

// Sobe o servidor.
const port = Number(process.env.PORT) || 3333;
app
  .listen({ port, host: "0.0.0.0" })
  .then(() => app.log.info(`API do Catcross rodando em http://localhost:${port}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
