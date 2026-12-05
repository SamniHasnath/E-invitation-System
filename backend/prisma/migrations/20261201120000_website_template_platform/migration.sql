-- =============================================================================
-- Website-template platform
--   * Templates become structured websites: sections + field definitions + theme.
--   * Customer requests become TemplateRequests with an approval workflow.
--   * Each approved request becomes an Event + an independent Invitation instance.
--   * RSVP history, media metadata, guest groups / sent status.
--
-- Existing data is migrated, not dropped:
--   events (old request workflow) -> template_requests (same id) + invitations for
--   delivered ones; event_activities -> request_activities; answered guests ->
--   rsvp_responses; old template design/colours -> template theme.
-- =============================================================================

-- ---------------------------------------------------------------- new enums
CREATE TYPE "TemplateStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'INACTIVE', 'ARCHIVED');
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'NEEDS_INFORMATION', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "InvitationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'UNPUBLISHED');
CREATE TYPE "RsvpSource" AS ENUM ('GUEST_LINK', 'OPEN_RSVP', 'HOST');
CREATE TYPE "MediaScope" AS ENUM ('TEMPLATE', 'LIBRARY', 'EVENT', 'PROFILE');
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'NOTE';

-- ---------------------------------------------------------------- categories
ALTER TABLE "categories"
  ADD COLUMN "display" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN "is_system" BOOLEAN NOT NULL DEFAULT false;

-- The five predefined categories (protected). Existing rows with these slugs are kept and flagged.
INSERT INTO "categories" ("id", "name", "slug", "description", "is_active", "is_system", "sort_order", "display", "created_at", "updated_at") VALUES
  (gen_random_uuid(), 'Wedding',     'wedding',     'Ceremonies, receptions and homecomings',          true, true, 1, '{"accent":"#B8894D","icon":"rings","tagline":"Begin your forever"}',        now(), now()),
  (gen_random_uuid(), 'Birthday',    'birthday',    'Kids parties, milestones and surprise birthdays', true, true, 2, '{"accent":"#E0607E","icon":"cake","tagline":"Make a wish"}',               now(), now()),
  (gen_random_uuid(), 'Engagement',  'engagement',  'Proposals and engagement celebrations',           true, true, 3, '{"accent":"#C98D91","icon":"ring","tagline":"She said yes"}',              now(), now()),
  (gen_random_uuid(), 'Anniversary', 'anniversary', 'Silver, golden and milestone anniversaries',      true, true, 4, '{"accent":"#9C7F57","icon":"heart","tagline":"Years of love"}',            now(), now()),
  (gen_random_uuid(), 'Corporate',   'corporate',   'Conferences, launches, galas and award nights',   true, true, 5, '{"accent":"#2F5D8A","icon":"briefcase","tagline":"Events that mean business"}', now(), now())
ON CONFLICT ("slug") DO UPDATE SET "is_system" = true, "is_active" = true, "display" = EXCLUDED."display";

-- ---------------------------------------------------------------- templates
ALTER TABLE "templates"
  ADD COLUMN "published_at" TIMESTAMP(3),
  ADD COLUMN "sample_data" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN "settings" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN "style" VARCHAR(60),
  ADD COLUMN "theme" JSONB,
  ADD COLUMN "thumbnail_url" VARCHAR(500),
  ALTER COLUMN "description" SET DATA TYPE VARCHAR(500);

-- Old built-in card designs map onto theme presets of the new website renderer.
UPDATE "templates" SET
  "theme" = "default_theme" || jsonb_build_object(
    'preset',      CASE "design" WHEN 'FLORAL' THEN 'floral' WHEN 'NIKAH' THEN 'royal' WHEN 'MINIMAL' THEN 'minimal' ELSE 'classic' END,
    'decoration',  CASE "design" WHEN 'FLORAL' THEN 'florals' WHEN 'NIKAH' THEN 'geometric' WHEN 'MINIMAL' THEN 'none' ELSE 'gold-frame' END,
    'heroLayout',  CASE "design" WHEN 'MINIMAL' THEN 'split' WHEN 'CLASSIC' THEN 'arch' ELSE 'centered' END,
    'opening',     CASE "design" WHEN 'MINIMAL' THEN 'fade' ELSE 'envelope' END),
  "style" = CASE "design" WHEN 'FLORAL' THEN 'Floral' WHEN 'NIKAH' THEN 'Traditional' WHEN 'MINIMAL' THEN 'Minimal' ELSE 'Classic' END,
  "status" = CASE WHEN "is_published" THEN 'PUBLISHED'::"TemplateStatus" ELSE 'DRAFT'::"TemplateStatus" END,
  "published_at" = CASE WHEN "is_published" THEN "updated_at" END;

ALTER TABLE "templates" ALTER COLUMN "theme" SET NOT NULL;
DROP INDEX IF EXISTS "templates_is_published_sort_order_idx";
ALTER TABLE "templates" DROP COLUMN "default_theme", DROP COLUMN "design", DROP COLUMN "is_published";

-- ---------------------------------------------------------------- new tables
CREATE TABLE "template_sections" (
    "id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "type" VARCHAR(30) NOT NULL,
    "title" VARCHAR(150),
    "subtitle" VARCHAR(300),
    "body" VARCHAR(2000),
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "customer_can_hide" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "config" JSONB NOT NULL DEFAULT '{}',
    "style" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "template_sections_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "template_fields" (
    "id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "key" VARCHAR(50) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "group_name" VARCHAR(50),
    "help_text" VARCHAR(200),
    "placeholder" VARCHAR(150),
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "is_editable" BOOLEAN NOT NULL DEFAULT true,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "default_value" JSONB,
    "validation" JSONB NOT NULL DEFAULT '{}',
    "options" JSONB NOT NULL DEFAULT '[]',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "template_fields_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "template_requests" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "event_title" VARCHAR(150) NOT NULL,
    "event_date" TIMESTAMP(3),
    "venue" VARCHAR(200),
    "venue_address" VARCHAR(300),
    "guest_estimate" INTEGER,
    "contact_name" VARCHAR(100),
    "contact_email" VARCHAR(254),
    "contact_phone" VARCHAR(30),
    "message" VARCHAR(1000),
    "special_requirements" VARCHAR(1000),
    "photo_preferences" VARCHAR(500),
    "details" JSONB NOT NULL DEFAULT '{}',
    "response_note" VARCHAR(1000),
    "reviewed_by_name" VARCHAR(100),
    "reviewed_at" TIMESTAMP(3),
    "event_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "template_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "request_activities" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "actor_role" "Role" NOT NULL,
    "actor_name" VARCHAR(100) NOT NULL,
    "type" "ActivityType" NOT NULL,
    "status" "RequestStatus",
    "message" VARCHAR(1000),
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "request_activities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "invitations" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'DRAFT',
    "content" JSONB NOT NULL DEFAULT '{}',
    "theme" JSONB NOT NULL DEFAULT '{}',
    "section_overrides" JSONB NOT NULL DEFAULT '{}',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "published_at" TIMESTAMP(3),
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "rsvp_responses" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "status" "RsvpStatus" NOT NULL,
    "attending_count" INTEGER,
    "dietary" VARCHAR(300),
    "message" VARCHAR(500),
    "source" "RsvpSource" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "rsvp_responses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "media" (
    "id" UUID NOT NULL,
    "owner_id" UUID,
    "scope" "MediaScope" NOT NULL,
    "template_id" UUID,
    "event_id" UUID,
    "url" VARCHAR(500) NOT NULL,
    "storage_key" VARCHAR(300) NOT NULL,
    "driver" VARCHAR(20) NOT NULL,
    "mime_type" VARCHAR(50) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "original_name" VARCHAR(200),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- ---------------------------------------------------------------- data migration: requests
-- Each legacy event that had a template becomes a request with the SAME id.
INSERT INTO "template_requests" (
  "id", "customer_id", "template_id", "status", "event_title", "event_date", "venue", "venue_address",
  "message", "special_requirements", "details", "event_id", "reviewed_at", "created_at", "updated_at")
SELECT e."id", e."owner_id", e."template_id",
       (CASE e."status"::text
          WHEN 'READY' THEN 'APPROVED' WHEN 'CHANGES_REQUESTED' THEN 'APPROVED'
          WHEN 'ARCHIVED' THEN 'CANCELLED' ELSE 'PENDING' END)::"RequestStatus",
       e."title", e."event_date", e."venue", e."venue_address",
       e."message", e."customer_notes",
       CASE WHEN e."host_names" IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('hostNames', e."host_names") END,
       e."id", e."delivered_at", e."created_at", e."updated_at"
FROM "events" e
WHERE e."template_id" IS NOT NULL;

INSERT INTO "request_activities" ("id", "request_id", "actor_role", "actor_name", "type", "status", "message", "created_at")
SELECT a."id", a."event_id", a."actor_role", a."actor_name", a."type",
       (CASE
          WHEN a."status" IS NULL THEN NULL
          WHEN a."status"::text IN ('READY', 'CHANGES_REQUESTED') THEN 'APPROVED'
          WHEN a."status"::text = 'ARCHIVED' THEN 'CANCELLED' ELSE 'PENDING' END)::"RequestStatus",
       a."message", a."created_at"
FROM "event_activities" a
JOIN "template_requests" r ON r."id" = a."event_id";

-- Delivered legacy invitations become published invitation websites.
INSERT INTO "invitations" ("id", "event_id", "template_id", "slug", "status", "theme", "published_at", "created_at", "updated_at")
SELECT gen_random_uuid(), e."id", e."template_id",
       coalesce(nullif(trim(both '-' from left(regexp_replace(lower(e."title"), '[^a-z0-9]+', '-', 'g'), 60)), ''), 'invitation') || '-' || left(e."id"::text, 6),
       'PUBLISHED', coalesce(e."theme", '{}'::jsonb), coalesce(e."delivered_at", e."updated_at"), e."created_at", now()
FROM "events" e
WHERE e."template_id" IS NOT NULL AND e."status"::text IN ('READY', 'CHANGES_REQUESTED');

-- ---------------------------------------------------------------- events
DROP TABLE "event_activities";

CREATE TYPE "EventStatus_new" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');
ALTER TABLE "events" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "events" ALTER COLUMN "status" TYPE "EventStatus_new"
  USING (CASE WHEN "status"::text = 'ARCHIVED' THEN 'CANCELLED' ELSE 'ACTIVE' END)::"EventStatus_new";
ALTER TYPE "EventStatus" RENAME TO "EventStatus_old";
ALTER TYPE "EventStatus_new" RENAME TO "EventStatus";
DROP TYPE "EventStatus_old";
ALTER TABLE "events" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

ALTER TABLE "events" DROP CONSTRAINT "events_template_id_fkey";
ALTER TABLE "events"
  DROP COLUMN "customer_notes",
  DROP COLUMN "delivered_at",
  DROP COLUMN "template_id",
  DROP COLUMN "theme",
  ADD COLUMN "end_date" TIMESTAMP(3),
  ALTER COLUMN "message" SET DATA TYPE VARCHAR(2000),
  ALTER COLUMN "cover_image_url" SET DATA TYPE VARCHAR(500);

-- ---------------------------------------------------------------- guests + RSVP history
ALTER TABLE "guests"
  ADD COLUMN "dietary" VARCHAR(300),
  ADD COLUMN "group_name" VARCHAR(60),
  ADD COLUMN "sent_at" TIMESTAMP(3),
  ADD COLUMN "source" "RsvpSource" NOT NULL DEFAULT 'HOST';

INSERT INTO "rsvp_responses" ("id", "event_id", "guest_id", "status", "attending_count", "message", "source", "created_at")
SELECT gen_random_uuid(), g."event_id", g."id", g."rsvp_status", g."attending_count", g."rsvp_message", 'GUEST_LINK', g."responded_at"
FROM "guests" g
WHERE g."responded_at" IS NOT NULL AND g."rsvp_status" <> 'PENDING';

-- ---------------------------------------------------------------- indexes
CREATE INDEX "template_sections_template_id_sort_order_idx" ON "template_sections"("template_id", "sort_order");
CREATE UNIQUE INDEX "template_fields_template_id_key_key" ON "template_fields"("template_id", "key");
CREATE UNIQUE INDEX "template_requests_event_id_key" ON "template_requests"("event_id");
CREATE INDEX "template_requests_customer_id_idx" ON "template_requests"("customer_id");
CREATE INDEX "template_requests_status_created_at_idx" ON "template_requests"("status", "created_at");
CREATE INDEX "template_requests_template_id_idx" ON "template_requests"("template_id");
CREATE INDEX "request_activities_request_id_created_at_idx" ON "request_activities"("request_id", "created_at");
CREATE UNIQUE INDEX "invitations_event_id_key" ON "invitations"("event_id");
CREATE UNIQUE INDEX "invitations_slug_key" ON "invitations"("slug");
CREATE INDEX "invitations_template_id_idx" ON "invitations"("template_id");
CREATE INDEX "invitations_status_idx" ON "invitations"("status");
CREATE INDEX "rsvp_responses_event_id_created_at_idx" ON "rsvp_responses"("event_id", "created_at");
CREATE INDEX "rsvp_responses_guest_id_idx" ON "rsvp_responses"("guest_id");
CREATE INDEX "media_event_id_idx" ON "media"("event_id");
CREATE INDEX "media_template_id_idx" ON "media"("template_id");
CREATE INDEX "media_scope_idx" ON "media"("scope");
CREATE INDEX "media_url_idx" ON "media"("url");
CREATE INDEX "templates_status_sort_order_idx" ON "templates"("status", "sort_order");
CREATE INDEX "templates_category_id_idx" ON "templates"("category_id");
CREATE INDEX "guests_event_id_email_idx" ON "guests"("event_id", "email");

-- ---------------------------------------------------------------- foreign keys
ALTER TABLE "template_sections" ADD CONSTRAINT "template_sections_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "template_fields" ADD CONSTRAINT "template_fields_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "template_requests" ADD CONSTRAINT "template_requests_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "template_requests" ADD CONSTRAINT "template_requests_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "template_requests" ADD CONSTRAINT "template_requests_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "request_activities" ADD CONSTRAINT "request_activities_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "template_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rsvp_responses" ADD CONSTRAINT "rsvp_responses_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rsvp_responses" ADD CONSTRAINT "rsvp_responses_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "guests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "media" ADD CONSTRAINT "media_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "media" ADD CONSTRAINT "media_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "media" ADD CONSTRAINT "media_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Sanity constraints
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_view_count_nonneg" CHECK ("view_count" >= 0);
ALTER TABLE "guests" ADD CONSTRAINT "guests_party_size_range" CHECK ("party_size" BETWEEN 1 AND 50);
ALTER TABLE "template_requests" ADD CONSTRAINT "template_requests_guest_estimate_range" CHECK ("guest_estimate" IS NULL OR "guest_estimate" BETWEEN 1 AND 100000);
