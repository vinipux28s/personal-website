-- Add new columns to Comments table for issue-like functionality
ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Label" TEXT NOT NULL DEFAULT 'feedback';
ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Status" TEXT NOT NULL DEFAULT 'open';
ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "ParentId" INTEGER REFERENCES "Comments"("Id") ON DELETE CASCADE;
ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "IpAddress" TEXT;
ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "Location" TEXT;
ALTER TABLE "Comments" ADD COLUMN IF NOT EXISTS "UserAgent" TEXT;

-- Create index for faster parent-child lookups
CREATE INDEX IF NOT EXISTS "IX_Comments_ParentId" ON "Comments" ("ParentId");

-- Create index for label/status filtering
CREATE INDEX IF NOT EXISTS "IX_Comments_Label" ON "Comments" ("Label");
CREATE INDEX IF NOT EXISTS "IX_Comments_Status" ON "Comments" ("Status");
