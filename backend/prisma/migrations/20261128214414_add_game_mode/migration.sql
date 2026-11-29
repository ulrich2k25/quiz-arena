-- CreateEnum
CREATE TYPE "GameMode" AS ENUM ('LOCAL', 'ONLINE');

-- AlterTable
ALTER TABLE "GameRoom" ADD COLUMN     "mode" "GameMode" NOT NULL DEFAULT 'LOCAL';
