import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

/**
 * Script de seed complet pour le système RH
 * Crée 56 utilisateurs répartis dans 3 services + pointages journaliers
 */

// Fonction utilitaire pour générer des dates aléatoires
function getRandomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

// Fonction utilitaire pour générer des horaires de travail
function generateWorkingHours(date: Date): { debut: Date; fin: Date; duree: number } {
  const horaires = [
    { debut: 8, fin: 17 },     // 8h-17h (9h de travail)
    { debut: 8.5, fin: 17.5 }, // 8h30-17h30 (9h de travail)  
    { debut: 7.5, fin: 16.5 }, // 7h30-16h30 (9h de travail)
    { debut: 9, fin: 18 },     // 9h-18h (9h de travail)
  ]
  
  const horaire = horaires[Math.floor(Math.random() * horaires.length)]
  
  // Variations aléatoires de +/- 15 minutes
  const variationDebut = (Math.random() - 0.5) * 0.5 // +/- 15 min
  const variationFin = (Math.random() - 0.5) * 0.5   // +/- 15 min
  
  let heureDebut = horaire.debut + variationDebut
  let heureFin = horaire.fin + variationFin
  
  // S'assurer que les heures sont dans des limites raisonnables
  heureDebut = Math.max(6, Math.min(10, heureDebut))   // Entre 6h et 10h
  heureFin = Math.max(15, Math.min(20, heureFin))      // Entre 15h et 20h
  
  // S'assurer qu'il y ait au moins 4h de travail
  if (heureFin - heureDebut < 4) {
    heureFin = heureDebut + 8 // 8h de travail minimum
  }
  
  const dateStr = date.toISOString().split('T')[0]
  
  // Construire les heures et minutes en s'assurant qu'elles sont valides
  const heuresDebut = Math.floor(heureDebut)
  const minutesDebut = Math.min(59, Math.max(0, Math.round((heureDebut % 1) * 60)))
  
  const heuresFin = Math.floor(heureFin)
  const minutesFin = Math.min(59, Math.max(0, Math.round((heureFin % 1) * 60)))
  
  const debut = new Date(`${dateStr}T${String(heuresDebut).padStart(2, '0')}:${String(minutesDebut).padStart(2, '0')}:00Z`)
  const fin = new Date(`${dateStr}T${String(heuresFin).padStart(2, '0')}:${String(minutesFin).padStart(2, '0')}:00Z`)
  
  // Vérifier que les dates sont valides
  if (isNaN(debut.getTime()) || isNaN(fin.getTime()) || fin <= debut) {
    // Fallback sur des heures fixes en cas de problème
    const fallbackDebut = new Date(`${dateStr}T08:00:00Z`)
    const fallbackFin = new Date(`${dateStr}T17:00:00Z`)
    return { 
      debut: fallbackDebut, 
      fin: fallbackFin, 
      duree: 540 // 9h en minutes
    }
  }
  
  const dureeMs = fin.getTime() - debut.getTime()
  const dureeMinutes = Math.round(dureeMs / (1000 * 60))
  
  return { debut, fin, duree: dureeMinutes }
}

// Fonction pour calculer les heures normales et supplémentaires
function calculateHours(dureeMinutes: number) {
  const heuresDecimales = dureeMinutes / 60
  
  if (heuresDecimales <= 10) {
    return {
      heuresNormales: heuresDecimales,
      heuresSupplementaires: 0,
      heuresRecuperation: 0
    }
  } else {
    return {
      heuresNormales: 10,
      heuresSupplementaires: heuresDecimales - 10,
      heuresRecuperation: 0
    }
  }
}

// Fonction pour vérifier si c'est un jour ouvré (Lundi-Vendredi)
function isWorkingDay(date: Date): boolean {
  const dayOfWeek = date.getDay() // 0 = Dimanche, 1 = Lundi, ..., 6 = Samedi
  return dayOfWeek >= 1 && dayOfWeek <= 5 // Lundi à Vendredi
}

async function main() {
  console.log('🌱 Début du seed de la base de données avec 56 utilisateurs...')

  // Mot de passe par défaut pour tous les utilisateurs
  const defaultPassword = await bcrypt.hash('123456', 10)
  
  // ===================
  // ADMINS ET ADMINRH
  // ===================
  
  console.log('👨‍💼 Création des administrateurs...')
  
  // Admin principal
  const admin = await prisma.user.upsert({
    where: { email: 'admin@systeme-rh.com' },
    update: {},
    create: {
      email: 'admin@systeme-rh.com',
      nom: 'Administrateur',
      prenom: 'Principal',
      matricule: 'ADM001',
      role: 'ADMIN',
      password: defaultPassword,
      name: 'Principal Administrateur',
      dateEmbauche: new Date('2019-01-01'),
      poste: 'Directeur Général',
      telephone: '01.23.45.67.00',
      salaire: 8500.00,
    },
  })

  // Admin système
  const adminSysteme = await prisma.user.upsert({
    where: { email: 'admin.systeme@systeme-rh.com' },
    update: {},
    create: {
      email: 'admin.systeme@systeme-rh.com',
      nom: 'Système',
      prenom: 'Admin',
      matricule: 'ADM002',
      role: 'ADMIN',
      password: defaultPassword,
      name: 'Admin Système',
      dateEmbauche: new Date('2020-03-15'),
      poste: 'Administrateur Système',
      telephone: '01.23.45.67.01',
      salaire: 6500.00,
    },
  })

  // AdminRH 1 - Responsable RH
  const adminRH1 = await prisma.user.upsert({
    where: { email: 'marie.dupont@systeme-rh.com' },
    update: {},
    create: {
      email: 'marie.dupont@systeme-rh.com',
      nom: 'Dupont',
      prenom: 'Marie',
      matricule: 'RH001',
      role: 'ADMIN_RH',
      password: defaultPassword,
      name: 'Marie Dupont',
      dateEmbauche: new Date('2020-02-01'),
      poste: 'Responsable RH',
      telephone: '01.23.45.67.10',
      salaire: 5500.00,
    },
  })

  // AdminRH 2 - Assistant RH
  const adminRH2 = await prisma.user.upsert({
    where: { email: 'paul.leroy@systeme-rh.com' },
    update: {},
    create: {
      email: 'paul.leroy@systeme-rh.com',
      nom: 'Leroy',
      prenom: 'Paul',
      matricule: 'RH002',
      role: 'ADMIN_RH',
      password: defaultPassword,
      name: 'Paul Leroy',
      dateEmbauche: new Date('2021-06-01'),
      poste: 'Assistant RH',
      telephone: '01.23.45.67.11',
      salaire: 4200.00,
    },
  })

  // ===================
  // MANAGERS PAR SERVICE
  // ===================
  
  console.log('👔 Création des managers...')

  // Manager Service Technique
  const managerTechnique = await prisma.user.upsert({
    where: { email: 'pierre.martin@systeme-rh.com' },
    update: {},
    create: {
      email: 'pierre.martin@systeme-rh.com',
      nom: 'Martin',
      prenom: 'Pierre',
      matricule: 'TEC000',
      role: 'MANAGER',
      password: defaultPassword,
      name: 'Pierre Martin',
      dateEmbauche: new Date('2020-05-15'),
      poste: 'Chef Service Technique',
      telephone: '01.23.45.67.20',
      salaire: 4800.00,
    },
  })

  // Manager Service Commercial  
  const managerCommercial = await prisma.user.upsert({
    where: { email: 'sophie.bernard@systeme-rh.com' },
    update: {},
    create: {
      email: 'sophie.bernard@systeme-rh.com',
      nom: 'Bernard',
      prenom: 'Sophie',
      matricule: 'COM000',
      role: 'MANAGER',
      password: defaultPassword,
      name: 'Sophie Bernard',
      dateEmbauche: new Date('2020-07-01'),
      poste: 'Chef Service Commercial',
      telephone: '01.23.45.67.30',
      salaire: 4600.00,
    },
  })

  // Manager Service Administratif
  const managerAdministratif = await prisma.user.upsert({
    where: { email: 'laurent.dubois@systeme-rh.com' },
    update: {},
    create: {
      email: 'laurent.dubois@systeme-rh.com',
      nom: 'Dubois',
      prenom: 'Laurent',
      matricule: 'ADM100',
      role: 'MANAGER',
      password: defaultPassword,
      name: 'Laurent Dubois',
      dateEmbauche: new Date('2020-09-01'),
      poste: 'Chef Service Administratif',
      telephone: '01.23.45.67.40',
      salaire: 4400.00,
    },
  })

  // ===================
  // EMPLOYÉS PAR SERVICE
  // ===================

  console.log('👨‍🔧 Création des employés du Service Technique (18 employés)...')

  const prenomsTechnique = ['Jean', 'Marc', 'Julien', 'François', 'Nicolas', 'David', 'Christophe', 'Philippe', 'Thomas', 'Michel', 'Alain', 'Patrick', 'Daniel', 'André', 'Claude', 'Bernard', 'Robert', 'Henri']
  const nomsTechnique = ['Durand', 'Moreau', 'Leroy', 'Simon', 'Michel', 'Garcia', 'David', 'Roux', 'Fournier', 'Girard', 'André', 'Legrand', 'Garnier', 'Faure', 'Mercier', 'Blanc', 'Guerin', 'Boyer']
  const postesTechnique = ['Technicien', 'Technicien Senior', 'Ingénieur', 'Mécanicien', 'Électricien', 'Soudeur', 'Maintenancier']

  const employesTechnique = []
  for (let i = 0; i < 18; i++) {
    const prenom = prenomsTechnique[i]
    const nom = nomsTechnique[i]
    const matricule = `TEC${String(i + 1).padStart(3, '0')}`
    const email = `${prenom.toLowerCase()}.${nom.toLowerCase()}@systeme-rh.com`
    const poste = postesTechnique[Math.floor(Math.random() * postesTechnique.length)]
    const dateEmbauche = getRandomDate(new Date('2020-01-01'), new Date('2024-12-31'))
    const salaire = Math.round((2800 + Math.random() * 1200) * 100) / 100 // Entre 2800€ et 4000€

    const employe = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        nom,
        prenom,
        matricule,
        role: 'EMPLOYE',
        password: defaultPassword,
        name: `${prenom} ${nom}`,
        managerId: managerTechnique.id,
        dateEmbauche,
        poste,
        telephone: `01.23.45.${String(70 + i).padStart(2, '0')}.${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`,
        salaire,
      },
    })
    employesTechnique.push(employe)
  }

  console.log('🛍️ Création des employés du Service Commercial (16 employés)...')

  const prenomsCommercial = ['Camille', 'Julie', 'Sarah', 'Émilie', 'Caroline', 'Isabelle', 'Nathalie', 'Sylvie', 'Valérie', 'Sandrine', 'Céline', 'Martine', 'Catherine', 'Brigitte', 'Monique', 'Françoise']
  const nomsCommercial = ['Petit', 'Morin', 'Rousseau', 'Vincent', 'Muller', 'Lefevre', 'Forestier', 'Rodriguez', 'Joly', 'Riviere', 'Lucas', 'Masson', 'Denis', 'Lemoine', 'Royer', 'Hubert']
  const postesCommercial = ['Commercial', 'Conseiller Commercial', 'Attaché Commercial', 'Chef de Secteur', 'Vendeur', 'Négociateur']

  const employesCommercial = []
  for (let i = 0; i < 16; i++) {
    const prenom = prenomsCommercial[i]
    const nom = nomsCommercial[i]
    const matricule = `COM${String(i + 1).padStart(3, '0')}`
    const email = `${prenom.toLowerCase()}.${nom.toLowerCase()}@systeme-rh.com`
    const poste = postesCommercial[Math.floor(Math.random() * postesCommercial.length)]
    const dateEmbauche = getRandomDate(new Date('2020-01-01'), new Date('2024-12-31'))
    const salaire = Math.round((2500 + Math.random() * 1500) * 100) / 100 // Entre 2500€ et 4000€

    const employe = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        nom,
        prenom,
        matricule,
        role: 'EMPLOYE',
        password: defaultPassword,
        name: `${prenom} ${nom}`,
        managerId: managerCommercial.id,
        dateEmbauche,
        poste,
        telephone: `01.23.45.${String(90 + i).padStart(2, '0')}.${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`,
        salaire,
      },
    })
    employesCommercial.push(employe)
  }

  console.log('📋 Création des employés du Service Administratif (16 employés)...')

  const prenomsAdministratif = ['Antoine', 'Sébastien', 'Guillaume', 'Alexandre', 'Maxime', 'Vincent', 'Jérôme', 'Stéphane', 'Olivier', 'Frédéric', 'Thierry', 'Pascal', 'Éric', 'Didier', 'Gérard', 'Bruno']
  const nomsAdministratif = ['Lemaire', 'Dufour', 'Laurent', 'Mathieu', 'Marchand', 'Noel', 'Meyer', 'Perrin', 'Remy', 'Roy', 'Meunier', 'Leclerc', 'Gautier', 'Brun', 'Caron', 'Renaud']
  const postesAdministratif = ['Assistant Administratif', 'Secrétaire', 'Comptable', 'Gestionnaire', 'Agent Administratif', 'Chargé de Mission']

  const employesAdministratif = []
  for (let i = 0; i < 16; i++) {
    const prenom = prenomsAdministratif[i]
    const nom = nomsAdministratif[i]
    const matricule = `ADM${String(i + 101).padStart(3, '0')}`
    const email = `${prenom.toLowerCase()}.${nom.toLowerCase()}@systeme-rh.com`
    const poste = postesAdministratif[Math.floor(Math.random() * postesAdministratif.length)]
    const dateEmbauche = getRandomDate(new Date('2020-01-01'), new Date('2024-12-31'))
    const salaire = Math.round((2200 + Math.random() * 1300) * 100) / 100 // Entre 2200€ et 3500€

    const employe = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        nom,
        prenom,
        matricule,
        role: 'EMPLOYE',
        password: defaultPassword,
        name: `${prenom} ${nom}`,
        managerId: managerAdministratif.id,
        dateEmbauche,
        poste,
        telephone: `01.23.46.${String(10 + i).padStart(2, '0')}.${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`,
        salaire,
      },
    })
    employesAdministratif.push(employe)
  }

  // ===================
  // GÉNÉRATION DES POINTAGES
  // ===================

  console.log('⏰ Génération des pointages du 1er juin 2025 à aujourd\'hui...')

  const toutsLesEmployes = [...employesTechnique, ...employesCommercial, ...employesAdministratif]
  const dateDebut = new Date('2025-06-01')
  const dateAujourdhui = new Date()
  
  let totalPointages = 0
  const pointagesBatch = []

  // Parcourir tous les jours du 1er juin à aujourd'hui
  for (let date = new Date(dateDebut); date <= dateAujourdhui; date.setDate(date.getDate() + 1)) {
    // Vérifier si c'est un jour ouvré
    if (!isWorkingDay(date)) {
      continue
    }

    // Créer des pointages pour tous les employés ce jour-là
    for (const employe of toutsLesEmployes) {
      // 95% de chance qu'un employé soit présent un jour donné
      if (Math.random() > 0.95) continue

      // Générer les horaires de travail
      const { debut, fin, duree } = generateWorkingHours(new Date(date))
      const { heuresNormales, heuresSupplementaires, heuresRecuperation } = calculateHours(duree)

      // Déterminer le lieu de travail selon le service
      let lieuTravail: 'BUREAU' | 'MER' = 'BUREAU'
      if (employe.matricule.startsWith('TEC') && Math.random() > 0.7) {
        lieuTravail = 'MER' // 30% des techniciens travaillent en mer
      }

      // Déterminer le type de journée
      const typesJournee = ['NORMALE', 'FORMATION', 'CHANTIER']
      const probabilites = lieuTravail === 'MER' ? [0.3, 0.1, 0.6] : [0.8, 0.15, 0.05]
      let typeJournee: 'NORMALE' | 'FORMATION' | 'CHANTIER' = 'NORMALE'
      
      const rand = Math.random()
      if (rand < probabilites[0]) typeJournee = 'NORMALE'
      else if (rand < probabilites[0] + probabilites[1]) typeJournee = 'FORMATION'
      else typeJournee = 'CHANTIER'

      // Déterminer le type de mission
      const typeMission = Math.random() > 0.9 ? 'STANDARD' : 'LOCAL'

      // ===== LOGIQUE TEMPORELLE INTELLIGENTE =====
      const maintenant = new Date()
      const aujourdhui = new Date()
      aujourdhui.setHours(0, 0, 0, 0) // Minuit aujourd'hui
      
      const datePointage = new Date(date)
      datePointage.setHours(0, 0, 0, 0) // Minuit du jour de pointage
      
      let statut: 'EN_COURS' | 'CLOTURE' | 'VALIDE' = 'CLOTURE'
      let heureFin: Date | null = fin
      let dureeMinutes = duree
      let heuresNormalesCalculees = heuresNormales
      let heuresSupplementairesCalculees = heuresSupplementaires

      if (datePointage.getTime() < aujourdhui.getTime()) {
        // JOURS PASSÉS : Statut "CLOTURE" ou "VALIDE"
        statut = Math.random() > 0.8 ? 'VALIDE' : 'CLOTURE'
        
      } else if (datePointage.getTime() === aujourdhui.getTime()) {
        // AUJOURD'HUI : Logique selon l'heure actuelle
        const heureActuelle = maintenant.getHours() + maintenant.getMinutes() / 60
        const heureDebutDecimale = debut.getHours() + debut.getMinutes() / 60
        const heureFinDecimale = fin.getHours() + fin.getMinutes() / 60
        
        if (heureActuelle < heureDebutDecimale) {
          // Pas encore arrivé : on ne génère pas ce pointage
          continue
          
        } else if (heureActuelle >= heureDebutDecimale && heureActuelle < heureFinDecimale) {
          // EN COURS : l'employé a pointé le début mais pas la fin
          statut = 'EN_COURS'
          heureFin = null // Pas encore fini
          
          // IMPORTANT : Ne pas stocker dureeMinutes pour les pointages EN_COURS
          // Le calcul sera fait dynamiquement côté application
          dureeMinutes = null // Sera calculé en temps réel
          heuresNormalesCalculees = null // Sera calculé en temps réel
          heuresSupplementairesCalculees = null // Sera calculé en temps réel
          
        } else {
          // TERMINÉ AUJOURD'HUI : l'employé a fini sa journée
          statut = Math.random() > 0.9 ? 'VALIDE' : 'CLOTURE'
        }
        
      } else {
        // JOURS FUTURS : on ne génère pas de pointages
        continue
      }

      // Calculer si c'est un retard (arrivée après 8h30)
      const heureArrivee = debut.getHours() + debut.getMinutes() / 60
      const retard = heureArrivee > 8.5

      pointagesBatch.push({
        userId: employe.id,
        date: new Date(date),
        heureDebut: debut,
        heureFin: heureFin,
        statut,
        lieuTravail,
        typeJournee,
        typeMission,
        dureeMinutes: statut === 'EN_COURS' ? null : duree, // null pour EN_COURS
        heuresNormales: heuresNormalesCalculees, // null pour EN_COURS
        heuresSupplementaires: heuresSupplementairesCalculees, // null pour EN_COURS
        heuresRecuperation: statut === 'EN_COURS' ? null : (lieuTravail === 'MER' ? Math.round(duree / 60 * 0.4 * 100) / 100 : 0),
        retard,
      })

      totalPointages++
    }
  }

  // Insérer les pointages par batch de 1000 pour éviter les timeouts
  console.log(`📊 Insertion de ${totalPointages} pointages en base...`)
  
  for (let i = 0; i < pointagesBatch.length; i += 1000) {
    const batch = pointagesBatch.slice(i, i + 1000)
    await prisma.pointage.createMany({
      data: batch,
      skipDuplicates: true,
    })
    console.log(`   ✓ ${Math.min(i + 1000, pointagesBatch.length)}/${pointagesBatch.length} pointages insérés`)
  }

  // ===================
  // DEMANDES DE CONGÉS
  // ===================

  console.log('🏖️ Création de quelques demandes de congés...')

  // Créer 10 demandes de congés aléatoires
  const typesConges = ['Congés payés', 'RTT', 'Congé maladie', 'Congé formation', 'Congé maternité/paternité']
  const statutsConges = ['EN_ATTENTE', 'VALIDE_MANAGER', 'VALIDE_RH', 'REJETE']

  for (let i = 0; i < 10; i++) {
    const employe = toutsLesEmployes[Math.floor(Math.random() * toutsLesEmployes.length)]
    const typeConge = typesConges[Math.floor(Math.random() * typesConges.length)]
    const dateDebut = getRandomDate(new Date('2025-09-01'), new Date('2025-12-31'))
    const nbJours = Math.floor(Math.random() * 10) + 1 // 1 à 10 jours
    const dateFin = new Date(dateDebut)
    dateFin.setDate(dateFin.getDate() + nbJours - 1)
    const statut = statutsConges[Math.floor(Math.random() * statutsConges.length)]

    await prisma.conge.create({
      data: {
        userId: employe.id,
        typeConge,
        dateDebut,
        dateFin,
        nbJours,
        motif: `Demande de ${typeConge.toLowerCase()}`,
        statut: statut as any,
      },
    })
  }

  // ===================
  // RÉCAPITULATIF
  // ===================

  console.log('\n✅ Seed terminé avec succès!')
  console.log('\n📊 Récapitulatif:')
  console.log(`   • ${2} Admins`)
  console.log(`   • ${2} AdminRH`)
  console.log(`   • ${3} Managers`)
  console.log(`   • ${50} Employés`)
  console.log(`   • ${totalPointages} Pointages`)
  console.log(`   • ${10} Demandes de congés`)
  
  console.log('\n👤 Comptes administratifs:')
  console.log('   • Admin Principal: admin@systeme-rh.com / 123456')
  console.log('   • Admin Système: admin.systeme@systeme-rh.com / 123456')
  console.log('   • AdminRH 1: marie.dupont@systeme-rh.com / 123456')
  console.log('   • AdminRH 2: paul.leroy@systeme-rh.com / 123456')
  
  console.log('\n👔 Managers:')
  console.log('   • Service Technique: pierre.martin@systeme-rh.com / 123456')
  console.log('   • Service Commercial: sophie.bernard@systeme-rh.com / 123456')
  console.log('   • Service Administratif: laurent.dubois@systeme-rh.com / 123456')

  console.log('\n🏢 Services:')
  console.log('   • Service Technique: 18 employés')
  console.log('   • Service Commercial: 16 employés')
  console.log('   • Service Administratif: 16 employés')
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })