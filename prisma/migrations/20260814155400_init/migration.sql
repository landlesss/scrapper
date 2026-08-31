-- CreateTable
CREATE TABLE "SeenVacancy" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "source" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "title" TEXT,
    "company" TEXT,
    "url" TEXT,
    "salaryRaw" TEXT,
    "publishedAt" DATETIME,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isRelevant" BOOLEAN,
    "relevanceScore" INTEGER,
    "relevanceReason" TEXT,
    "notified" BOOLEAN NOT NULL DEFAULT false,
    "notifiedAt" DATETIME
);

-- CreateTable
CREATE TABLE "Subscriber" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "chatId" BIGINT NOT NULL,
    "registeredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateIndex
CREATE UNIQUE INDEX "SeenVacancy_source_externalId_key" ON "SeenVacancy"("source", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscriber_chatId_key" ON "Subscriber"("chatId");
