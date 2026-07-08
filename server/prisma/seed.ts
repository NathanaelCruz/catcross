// Seed = popular o banco com dados de exemplo pra desenvolvimento.
// Rode com: npm run db:seed
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Limpa scores antigos pra o seed ser repetível.
  await prisma.score.deleteMany();

  await prisma.score.createMany({
    data: [
      { player: "Frajola", points: 1200, wave: 5 },
      { player: "Mia", points: 950, wave: 4 },
      { player: "Preta", points: 700, wave: 3 },
      { player: "Branca", points: 420, wave: 2 },
    ],
  });

  const total = await prisma.score.count();
  console.log(`Seed concluído. ${total} scores no banco.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
