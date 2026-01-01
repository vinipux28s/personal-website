-- Create Comments table
CREATE TABLE "Comments" (
    "Id" SERIAL PRIMARY KEY,
    "AuthorName" TEXT NOT NULL,
    "AuthorEmail" TEXT,
    "Content" TEXT NOT NULL,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Create Reactions table
CREATE TABLE "Reactions" (
    "Id" SERIAL PRIMARY KEY,
    "CommentId" INTEGER NOT NULL REFERENCES "Comments"("Id") ON DELETE CASCADE,
    "Emoji" TEXT NOT NULL,
    "ReactorName" TEXT,
    "CreatedAt" TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Create index for Reactions
CREATE INDEX "IX_Reactions_CommentId" ON "Reactions" ("CommentId");

-- Record migrations as applied
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion") 
VALUES ('20260101000000_AddGuestbookTables', '9.0.0'), ('20260101201411_AddComment', '9.0.0');
