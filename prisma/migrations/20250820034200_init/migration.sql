-- CreateEnum
CREATE TYPE "public"."Role" AS ENUM ('EMPLOYE', 'MANAGER', 'ADMIN_RH', 'ADMIN');

-- CreateEnum
CREATE TYPE "public"."LieuTravail" AS ENUM ('SITE', 'MER');

-- CreateEnum
CREATE TYPE "public"."TypeJournee" AS ENUM ('NORMALE', 'FORMATION', 'CHANTIER');

-- CreateEnum
CREATE TYPE "public"."TypeMission" AS ENUM ('LOCAL', 'ETRANGER');

-- CreateEnum
CREATE TYPE "public"."StatutPointage" AS ENUM ('EN_COURS', 'CLOTURE', 'VALIDE', 'REJETE');

-- CreateEnum
CREATE TYPE "public"."StatutConge" AS ENUM ('EN_ATTENTE', 'VALIDE_MANAGER', 'VALIDE_RH', 'REJETE', 'ANNULE');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "matricule" TEXT NOT NULL,
    "role" "public"."Role" NOT NULL DEFAULT 'EMPLOYE',
    "managerId" TEXT,
    "name" TEXT,
    "image" TEXT,
    "emailVerified" TIMESTAMP(3),
    "dateEmbauche" TIMESTAMP(3) NOT NULL,
    "dateNaissance" TIMESTAMP(3),
    "telephone" TEXT,
    "adresse" TEXT,
    "poste" TEXT,
    "salaire" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."pointages" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "heureDebut" TIMESTAMP(3) NOT NULL,
    "heureFin" TIMESTAMP(3),
    "statut" "public"."StatutPointage" NOT NULL DEFAULT 'EN_COURS',
    "lieuTravail" "public"."LieuTravail" NOT NULL,
    "typeJournee" "public"."TypeJournee" NOT NULL,
    "typeMission" "public"."TypeMission" NOT NULL,
    "description" TEXT,
    "dureeMinutes" INTEGER,
    "heuresNormales" DECIMAL(4,2),
    "heuresSupplementaires" DECIMAL(4,2),
    "heuresRecuperation" DECIMAL(4,2),
    "valideParManagerId" TEXT,
    "dateValidation" TIMESTAMP(3),
    "commentaireValidation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pointages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."conges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "typeConge" TEXT NOT NULL,
    "dateDebut" DATE NOT NULL,
    "dateFin" DATE NOT NULL,
    "nbJours" INTEGER NOT NULL,
    "motif" TEXT,
    "statut" "public"."StatutConge" NOT NULL DEFAULT 'EN_ATTENTE',
    "valideParManagerId" TEXT,
    "dateValidationManager" TIMESTAMP(3),
    "commentaireManager" TEXT,
    "valideParRHId" TEXT,
    "dateValidationRH" TIMESTAMP(3),
    "commentaireRH" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."provisions_conges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "annee" INTEGER NOT NULL,
    "joursAcquis" DECIMAL(5,2) NOT NULL,
    "joursPris" DECIMAL(5,2) NOT NULL,
    "joursRestants" DECIMAL(5,2) NOT NULL,
    "provisionEuros" DECIMAL(10,2) NOT NULL,
    "dateCalcul" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provisions_conges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."documents_rh" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "typeDocument" TEXT NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "cheminFichier" TEXT NOT NULL,
    "tailleFichier" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "description" TEXT,
    "dateDocument" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "documents_rh_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."sessions" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."verificationtokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_matricule_key" ON "public"."users"("matricule");

-- CreateIndex
CREATE UNIQUE INDEX "pointages_userId_date_key" ON "public"."pointages"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "provisions_conges_userId_annee_key" ON "public"."provisions_conges"("userId", "annee");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON "public"."accounts"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_sessionToken_key" ON "public"."sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "verificationtokens_token_key" ON "public"."verificationtokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verificationtokens_identifier_token_key" ON "public"."verificationtokens"("identifier", "token");

-- AddForeignKey
ALTER TABLE "public"."users" ADD CONSTRAINT "users_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pointages" ADD CONSTRAINT "pointages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pointages" ADD CONSTRAINT "pointages_valideParManagerId_fkey" FOREIGN KEY ("valideParManagerId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."conges" ADD CONSTRAINT "conges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."conges" ADD CONSTRAINT "conges_valideParManagerId_fkey" FOREIGN KEY ("valideParManagerId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."provisions_conges" ADD CONSTRAINT "provisions_conges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents_rh" ADD CONSTRAINT "documents_rh_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
