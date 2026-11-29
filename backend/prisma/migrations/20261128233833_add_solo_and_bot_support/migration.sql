-- CreateEnum
CREATE TYPE "PlayerType" AS ENUM ('HUMAN', 'BOT');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "GameMode" ADD VALUE 'SOLO_TRAINING';
ALTER TYPE "GameMode" ADD VALUE 'SOLO_BATTLE';
ALTER TYPE "GameMode" ADD VALUE 'HYBRID';

-- AlterTable
ALTER TABLE "GameRoom" ADD COLUMN     "botCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "botProfileIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "botProfileId" TEXT,
ADD COLUMN     "type" "PlayerType" NOT NULL DEFAULT 'HUMAN',
ALTER COLUMN "sessionTokenHash" DROP NOT NULL;
