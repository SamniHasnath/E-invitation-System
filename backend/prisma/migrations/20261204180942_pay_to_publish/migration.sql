-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "paid_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "templates" ADD COLUMN     "price" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "invitation_id" UUID,
    "customer_id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "method" VARCHAR(20) NOT NULL DEFAULT 'DEMO_CARD',
    "status" VARCHAR(20) NOT NULL DEFAULT 'SUCCEEDED',
    "reference" VARCHAR(40) NOT NULL,
    "card_last4" VARCHAR(4),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payments_reference_key" ON "payments"("reference");

-- CreateIndex
CREATE INDEX "payments_customer_id_created_at_idx" ON "payments"("customer_id", "created_at");

-- CreateIndex
CREATE INDEX "payments_created_at_idx" ON "payments"("created_at");

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Data: websites that were already live (or once live) before pay-to-publish stay working.
UPDATE "invitations" SET "paid_at" = COALESCE("published_at", CURRENT_TIMESTAMP)
WHERE "published_at" IS NOT NULL OR "status" <> 'DRAFT';

-- Data: starting prices for existing templates by category (admins can change them).
UPDATE "templates" t SET "price" = CASE c."slug"
    WHEN 'wedding' THEN 1499
    WHEN 'engagement' THEN 999
    WHEN 'anniversary' THEN 799
    WHEN 'corporate' THEN 1999
    WHEN 'birthday' THEN 499
    ELSE 999 END
FROM "categories" c WHERE t."category_id" = c."id" AND t."price" = 0;
