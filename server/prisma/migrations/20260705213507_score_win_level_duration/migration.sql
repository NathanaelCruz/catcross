-- AlterTable
ALTER TABLE "scores" ADD COLUMN     "durationMs" INTEGER,
ADD COLUMN     "level" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "won" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "scores_won_durationMs_idx" ON "scores"("won", "durationMs");
