-- Platform sounds move from the single-audio `app_sounds` table to
-- `sound_events` (one slot per catalog entry) + `sound_event_clips`
-- (alternate recordings). The four existing slots are carried over: a bound
-- audio becomes the first clip, the fallback text becomes ttsText.

-- CreateTable
CREATE TABLE "sound_events" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "ttsText" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "volume" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sound_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sound_event_clips" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sound_event_clips_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sound_events_key_key" ON "sound_events"("key");

-- CreateIndex
CREATE UNIQUE INDEX "sound_event_clips_assetId_key" ON "sound_event_clips"("assetId");

-- CreateIndex
CREATE INDEX "sound_event_clips_eventId_idx" ON "sound_event_clips"("eventId");

-- AddForeignKey
ALTER TABLE "sound_event_clips" ADD CONSTRAINT "sound_event_clips_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "sound_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sound_event_clips" ADD CONSTRAINT "sound_event_clips_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Carry over the old slots (only when this migration runs on a database that
-- still has them; reruns and fresh databases skip the copy).
DO $$
BEGIN
  IF to_regclass('public.app_sounds') IS NOT NULL THEN
    INSERT INTO "sound_events" ("id", "key", "group", "label", "description", "ttsText", "enabled", "volume", "createdAt", "updatedAt")
    SELECT
      "id",
      "key",
      CASE "key"
        WHEN 'WELCOME' THEN 'navigation'
        WHEN 'CELEBRATION_CORRECT' THEN 'feedback'
        WHEN 'ENCOURAGEMENT_RETRY' THEN 'feedback'
        WHEN 'STAGE_COMPLETE' THEN 'feedback'
        ELSE 'system'
      END,
      "label",
      '',
      "textFallback",
      TRUE,
      100,
      NOW(),
      NOW()
    FROM "app_sounds";

    INSERT INTO "sound_event_clips" ("id", "eventId", "assetId", "createdAt")
    SELECT gen_random_uuid()::text, "id", "assetId", NOW()
    FROM "app_sounds"
    WHERE "assetId" IS NOT NULL;

    UPDATE "sound_events" SET
      "label" = v.label,
      "description" = v.description
    FROM (VALUES
      ('WELCOME', 'Welcome', 'When a child''s library opens after picking a profile'),
      ('CELEBRATION_CORRECT', 'Correct answer', 'On a correct answer, with the celebration'),
      ('ENCOURAGEMENT_RETRY', 'Try again', 'Gently, when the answer was not correct'),
      ('STAGE_COMPLETE', 'Stage complete', 'When every activity in a stage is completed')
    ) AS v("key", "label", "description")
    WHERE "sound_events"."key" = v."key";

    DROP TABLE "app_sounds";
  END IF;
END
$$;
