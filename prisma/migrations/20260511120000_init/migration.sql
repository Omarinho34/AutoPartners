-- CreateEnum
CREATE TYPE "PropositionStatus" AS ENUM ('vote', 'accepted', 'rejected');

-- CreateEnum
CREATE TYPE "ProjectState" AS ENUM ('repair', 'ready', 'listed', 'sold');

-- CreateEnum
CREATE TYPE "ProjectPhotoPhase" AS ENUM ('before', 'after', 'listing');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('proposition', 'vote', 'task', 'expense', 'listing', 'sold', 'comment');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'associé',
    "avatar_url" TEXT,
    "joined_at" DATE NOT NULL DEFAULT CURRENT_DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "propositions" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "km" INTEGER NOT NULL,
    "ask_price" INTEGER NOT NULL,
    "location" TEXT,
    "source" TEXT NOT NULL DEFAULT 'Leboncoin',
    "listing_url" TEXT,
    "posted_by" TEXT NOT NULL,
    "notes" TEXT,
    "status" "PropositionStatus" NOT NULL DEFAULT 'vote',
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "propositions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proposition_votes" (
    "proposition_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "vote_in" BOOLEAN,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "voted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "proposition_votes_pkey" PRIMARY KEY ("proposition_id","user_id")
);

-- CreateTable
CREATE TABLE "proposition_comments" (
    "id" BIGSERIAL NOT NULL,
    "proposition_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proposition_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proposition_photos" (
    "id" BIGSERIAL NOT NULL,
    "proposition_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "label" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proposition_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "proposition_id" TEXT,
    "title" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "km" INTEGER NOT NULL,
    "state" "ProjectState" NOT NULL DEFAULT 'repair',
    "ask_price" INTEGER NOT NULL,
    "bought_price" INTEGER NOT NULL,
    "target_sell" INTEGER,
    "sold_price" INTEGER,
    "bought_at" DATE NOT NULL,
    "listed_at" DATE,
    "sold_at" DATE,
    "listing_views" INTEGER NOT NULL DEFAULT 0,
    "listing_messages" INTEGER NOT NULL DEFAULT 0,
    "listing_favs" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_investments" (
    "project_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_investments_pkey" PRIMARY KEY ("project_id","user_id")
);

-- CreateTable
CREATE TABLE "project_expenses" (
    "id" BIGSERIAL NOT NULL,
    "project_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "done_at" DATE,
    "by_user_id" TEXT,
    "notes" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_photos" (
    "id" BIGSERIAL NOT NULL,
    "project_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "label" TEXT,
    "phase" "ProjectPhotoPhase",
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" BIGSERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL,
    "item_label" TEXT NOT NULL,
    "proposition_id" TEXT,
    "project_id" TEXT,
    "expense_id" BIGINT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "propositions_status_idx" ON "propositions"("status");

-- CreateIndex
CREATE INDEX "propositions_posted_by_idx" ON "propositions"("posted_by");

-- CreateIndex
CREATE INDEX "proposition_votes_user_id_idx" ON "proposition_votes"("user_id");

-- CreateIndex
CREATE INDEX "proposition_comments_proposition_id_created_at_idx" ON "proposition_comments"("proposition_id", "created_at");

-- CreateIndex
CREATE INDEX "proposition_photos_proposition_id_position_idx" ON "proposition_photos"("proposition_id", "position");

-- CreateIndex
CREATE INDEX "projects_state_idx" ON "projects"("state");

-- CreateIndex
CREATE INDEX "projects_bought_at_idx" ON "projects"("bought_at");

-- CreateIndex
CREATE INDEX "projects_sold_at_idx" ON "projects"("sold_at");

-- CreateIndex
CREATE INDEX "projects_proposition_id_idx" ON "projects"("proposition_id");

-- CreateIndex
CREATE INDEX "project_investments_user_id_idx" ON "project_investments"("user_id");

-- CreateIndex
CREATE INDEX "project_expenses_project_id_position_idx" ON "project_expenses"("project_id", "position");

-- CreateIndex
CREATE INDEX "project_photos_project_id_position_idx" ON "project_photos"("project_id", "position");

-- CreateIndex
CREATE INDEX "activities_created_at_idx" ON "activities"("created_at" DESC);

-- CreateIndex
CREATE INDEX "activities_user_id_created_at_idx" ON "activities"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "activities_type_created_at_idx" ON "activities"("type", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "propositions" ADD CONSTRAINT "propositions_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposition_votes" ADD CONSTRAINT "proposition_votes_proposition_id_fkey" FOREIGN KEY ("proposition_id") REFERENCES "propositions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposition_votes" ADD CONSTRAINT "proposition_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposition_comments" ADD CONSTRAINT "proposition_comments_proposition_id_fkey" FOREIGN KEY ("proposition_id") REFERENCES "propositions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposition_comments" ADD CONSTRAINT "proposition_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposition_photos" ADD CONSTRAINT "proposition_photos_proposition_id_fkey" FOREIGN KEY ("proposition_id") REFERENCES "propositions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_proposition_id_fkey" FOREIGN KEY ("proposition_id") REFERENCES "propositions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_investments" ADD CONSTRAINT "project_investments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_investments" ADD CONSTRAINT "project_investments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_by_user_id_fkey" FOREIGN KEY ("by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_photos" ADD CONSTRAINT "project_photos_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_proposition_id_fkey" FOREIGN KEY ("proposition_id") REFERENCES "propositions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_expense_id_fkey" FOREIGN KEY ("expense_id") REFERENCES "project_expenses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
