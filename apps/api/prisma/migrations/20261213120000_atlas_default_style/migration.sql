ALTER TABLE "app_settings" ALTER COLUMN "style_id" SET DEFAULT 'atlas';

UPDATE "app_settings" SET "style_id" = 'atlas';
