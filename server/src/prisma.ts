// Cliente do Prisma — a lib TS gerada a partir do schema.
// Criamos UMA instância e reaproveitamos em todo o servidor.
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient({
  // Mostra no console o SQL que o Prisma dispara — ótimo pra aprender.
  log: ["query", "warn", "error"],
});
