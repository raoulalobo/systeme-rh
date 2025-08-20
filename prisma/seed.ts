import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

/**
 * Script de seed pour créer les utilisateurs de test du système RH
 * Crée un utilisateur pour chaque rôle : ADMIN, ADMIN_RH, MANAGER, EMPLOYE
 */

async function main() {
  console.log('🌱 Début du seed de la base de données...')

  // Mot de passe par défaut pour tous les utilisateurs de test
  const defaultPassword = await bcrypt.hash('123456', 10)

  // Création de l'administrateur système
  const admin = await prisma.user.upsert({
    where: { email: 'admin@systeme-rh.com' },
    update: {},
    create: {
      email: 'admin@systeme-rh.com',
      nom: 'Admin',
      prenom: 'Système',
      matricule: 'ADM001',
      role: 'ADMIN',
      password: defaultPassword,
      name: 'Admin Système',
      dateEmbauche: new Date('2020-01-01'),
      poste: 'Administrateur Système',
    },
  })

  // Création de l'administrateur RH
  const adminRH = await prisma.user.upsert({
    where: { email: 'admin.rh@systeme-rh.com' },
    update: {},
    create: {
      email: 'admin.rh@systeme-rh.com',
      nom: 'Dupont',
      prenom: 'Marie',
      matricule: 'RH001',
      role: 'ADMIN_RH',
      password: defaultPassword,
      name: 'Marie Dupont',
      dateEmbauche: new Date('2020-02-01'),
      poste: 'Responsable RH',
      telephone: '01.23.45.67.89',
    },
  })

  // Création d'un manager
  const manager = await prisma.user.upsert({
    where: { email: 'manager@systeme-rh.com' },
    update: {},
    create: {
      email: 'manager@systeme-rh.com',
      nom: 'Martin',
      prenom: 'Pierre',
      matricule: 'MAN001',
      role: 'MANAGER',
      password: defaultPassword,
      name: 'Pierre Martin',
      dateEmbauche: new Date('2021-01-15'),
      poste: 'Chef d\'équipe',
      telephone: '01.23.45.67.90',
    },
  })

  // Création d'employés sous le manager
  const employe1 = await prisma.user.upsert({
    where: { email: 'employe1@systeme-rh.com' },
    update: {},
    create: {
      email: 'employe1@systeme-rh.com',
      nom: 'Durand',
      prenom: 'Jean',
      matricule: 'EMP001',
      role: 'EMPLOYE',
      password: defaultPassword,
      name: 'Jean Durand',
      managerId: manager.id,
      dateEmbauche: new Date('2022-03-01'),
      poste: 'Technicien',
      telephone: '01.23.45.67.91',
    },
  })

  const employe2 = await prisma.user.upsert({
    where: { email: 'employe2@systeme-rh.com' },
    update: {},
    create: {
      email: 'employe2@systeme-rh.com',
      nom: 'Bernard',
      prenom: 'Sophie',
      matricule: 'EMP002',
      role: 'EMPLOYE',
      password: defaultPassword,
      name: 'Sophie Bernard',
      managerId: manager.id,
      dateEmbauche: new Date('2022-06-15'),
      poste: 'Technicienne',
      telephone: '01.23.45.67.92',
    },
  })

  // Création de quelques pointages de test
  const aujourd_hui = new Date()
  const hier = new Date(aujourd_hui)
  hier.setDate(hier.getDate() - 1)

  await prisma.pointage.createMany({
    data: [
      {
        userId: employe1.id,
        date: hier,
        heureDebut: new Date(`${hier.toISOString().split('T')[0]}T08:00:00Z`),
        heureFin: new Date(`${hier.toISOString().split('T')[0]}T17:30:00Z`),
        statut: 'CLOTURE',
        lieuTravail: 'SITE',
        typeJournee: 'NORMALE',
        typeMission: 'LOCAL',
        dureeMinutes: 510, // 8h30
        heuresNormales: 8.5,
        heuresSupplementaires: 0,
      },
      {
        userId: employe2.id,
        date: hier,
        heureDebut: new Date(`${hier.toISOString().split('T')[0]}T08:15:00Z`),
        heureFin: new Date(`${hier.toISOString().split('T')[0]}T19:00:00Z`),
        statut: 'CLOTURE',
        lieuTravail: 'MER',
        typeJournee: 'CHANTIER',
        typeMission: 'LOCAL',
        dureeMinutes: 645, // 10h45
        heuresNormales: 10,
        heuresSupplementaires: 0.75,
        heuresRecuperation: 4, // Spécial mer : 4h de récupération
      },
    ],
    skipDuplicates: true,
  })

  // Création d'une demande de congé de test
  await prisma.conge.create({
    data: {
      userId: employe1.id,
      typeConge: 'Congés payés',
      dateDebut: new Date('2024-09-01'),
      dateFin: new Date('2024-09-07'),
      nbJours: 5,
      motif: 'Vacances d\'été',
      statut: 'EN_ATTENTE',
    },
  })

  console.log('✅ Seed terminé avec succès!')
  console.log('\n📧 Comptes créés:')
  console.log('Admin: admin@systeme-rh.com / 123456')
  console.log('AdminRH: admin.rh@systeme-rh.com / 123456')
  console.log('Manager: manager@systeme-rh.com / 123456')
  console.log('Employé 1: employe1@systeme-rh.com / 123456')
  console.log('Employé 2: employe2@systeme-rh.com / 123456')
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })