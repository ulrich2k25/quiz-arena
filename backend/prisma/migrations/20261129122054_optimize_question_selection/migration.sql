-- CreateIndex
CREATE INDEX "GameQuestion_roomId_questionId_idx" ON "GameQuestion"("roomId", "questionId");

-- CreateIndex
CREATE INDEX "Question_language_status_difficulty_categoryId_idx" ON "Question"("language", "status", "difficulty", "categoryId");
