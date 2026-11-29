-- CreateTable
CREATE TABLE "GameRoomCategory" (
    "roomId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "GameRoomCategory_pkey" PRIMARY KEY ("roomId","categoryId")
);

-- CreateIndex
CREATE INDEX "GameRoomCategory_categoryId_idx" ON "GameRoomCategory"("categoryId");

-- AddForeignKey
ALTER TABLE "GameRoomCategory" ADD CONSTRAINT "GameRoomCategory_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "GameRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameRoomCategory" ADD CONSTRAINT "GameRoomCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
