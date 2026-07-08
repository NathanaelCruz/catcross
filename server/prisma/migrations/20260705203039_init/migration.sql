-- CreateTable
CREATE TABLE "scores" (
    "id" SERIAL NOT NULL,
    "player" VARCHAR(30) NOT NULL,
    "points" INTEGER NOT NULL,
    "wave" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "scores_points_idx" ON "scores"("points");
