BEGIN;

/*
  Warnings:

  - A unique constraint covering the columns `[matchId,position]` on the table `GameQuestion` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[matchId,questionId]` on the table `GameQuestion` will be added. If there are existing duplicate values, this will fail.

*/

-- Preserve existing game history
INSERT INTO "GameMatch" (
    "id",
    "roomId",
    "number",
    "status",
    "startedAt",
    "finishedAt",
    "createdAt"
)
SELECT
    gen_random_uuid()::text,
    r."id",
    1,
    r."status",
    r."startedAt",
    r."finishedAt",
    r."createdAt"
FROM "GameRoom" r
WHERE EXISTS (
    SELECT 1
    FROM "GameQuestion" q
    WHERE q."roomId" = r."id"
)
OR r."status" = 'FINISHED';

-- Associate existing questions with their match
UPDATE "GameQuestion" q
SET "matchId" = m."id"
FROM "GameMatch" m
WHERE q."roomId" = m."roomId"
  AND m."number" = 1
  AND q."matchId" IS NULL;

-- Preserve completed match results
INSERT INTO "GameMatchResult" (
    "id",
    "matchId",
    "playerId",
    "nickname",
    "playerType",
    "score",
    "rank",
    "correctAnswers",
    "incorrectAnswers",
    "averageReactionTimeMs"
)
SELECT
    gen_random_uuid()::text,
    m."id",
    p."id",
    p."nickname",
    p."type",
    p."score",
    RANK() OVER (
        PARTITION BY m."id"
        ORDER BY p."score" DESC
    )::integer,
    COUNT(a."id") FILTER (
        WHERE a."isCorrect" = true
    )::integer,
    COUNT(a."id") FILTER (
        WHERE a."isCorrect" = false
    )::integer,
    AVG(a."reactionTimeMs")::double precision
FROM "GameMatch" m
JOIN "Player" p
    ON p."roomId" = m."roomId"
LEFT JOIN "GameQuestion" q
    ON q."matchId" = m."id"
LEFT JOIN "PlayerAnswer" a
    ON a."gameQuestionId" = q."id"
    AND a."playerId" = p."id"
WHERE m."status" = 'FINISHED'
GROUP BY
    m."id",
    p."id",
    p."nickname",
    p."type",
    p."score";

-- DropIndex
DROP INDEX "GameQuestion_roomId_position_key";

-- DropIndex
DROP INDEX "GameQuestion_roomId_questionId_key";

-- CreateIndex
CREATE INDEX "GameQuestion_roomId_idx" ON "GameQuestion"("roomId");

-- CreateIndex
CREATE UNIQUE INDEX "GameQuestion_matchId_position_key" ON "GameQuestion"("matchId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "GameQuestion_matchId_questionId_key" ON "GameQuestion"("matchId", "questionId");

COMMIT;
