import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import * as XLSX from 'xlsx'

/**
 * API pour exporter les pointages de validation au format Excel
 * GET /api/validations/pointages/export
 * 
 * Query params:
 * - statut: CLOTURE | VALIDE | REJETE
 * - dateDebut: Date de début du filtre
 * - dateFin: Date de fin du filtre
 * - employeId: ID de l'employé pour filtrer
 * - lieu: Lieu de travail pour filtrer
 * - typeJournee: Type de journée pour filtrer
 * - retard: true/false pour filtrer les retards
 */
export async function GET(request: NextRequest) {
  try {
    // Vérification de l'authentification et des permissions
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Non authentifié' },
        { status: 401 }
      )
    }

    // Vérifier que l'utilisateur a les permissions pour exporter les pointages
    const userRole = session.user.role
    if (!['MANAGER', 'ADMIN_RH', 'ADMIN'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Permissions insuffisantes pour exporter les pointages' },
        { status: 403 }
      )
    }

    // Récupération des paramètres de requête
    const searchParams = request.nextUrl.searchParams
    const statut = searchParams.get('statut') || 'CLOTURE'
    const dateDebut = searchParams.get('dateDebut')
    const dateFin = searchParams.get('dateFin')
    const employeId = searchParams.get('employeId')
    const lieu = searchParams.get('lieu')
    const typeJournee = searchParams.get('typeJournee')
    const retard = searchParams.get('retard')

    // Construction des filtres pour la requête
    const filters: any = {
      statut: statut as 'CLOTURE' | 'VALIDE' | 'REJETE'
    }

    // Filtre par date
    if (dateDebut && dateFin) {
      filters.date = {
        gte: new Date(dateDebut),
        lte: new Date(dateFin)
      }
    } else if (dateDebut) {
      filters.date = {
        gte: new Date(dateDebut)
      }
    } else if (dateFin) {
      filters.date = {
        lte: new Date(dateFin)
      }
    } else {
      // Par défaut, derniers 30 jours
      const now = new Date()
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      filters.date = {
        gte: thirtyDaysAgo,
        lte: now
      }
    }

    // Filtres additionnels
    if (lieu) filters.lieuTravail = lieu
    if (typeJournee) filters.typeJournee = typeJournee
    if (retard) filters.retard = retard === 'true'

    // Requête en fonction du rôle
    let whereClause = filters
    if (userRole === 'MANAGER') {
      // Les managers ne voient que leur équipe
      whereClause = {
        ...filters,
        user: {
          managerId: session.user.id
        }
      }
    }

    // Filtrer par employé spécifique si fourni
    if (employeId) {
      if (userRole === 'MANAGER') {
        // Vérifier que l'employé est dans l'équipe du manager
        whereClause.user = {
          ...whereClause.user,
          id: employeId
        }
      } else {
        whereClause.userId = employeId
      }
    }

    // Récupération des pointages
    const pointages = await prisma.pointage.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            matricule: true,
            poste: true
          }
        },
        valideParManager: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: [
        { date: 'desc' },
        { createdAt: 'desc' }
      ]
    })

    if (pointages.length === 0) {
      return NextResponse.json(
        { error: 'Aucun pointage trouvé avec ces critères' },
        { status: 404 }
      )
    }

    // Formatage des données pour l'export
    const donneesExport = pointages.map(pointage => {
      // Calcul des heures
      const dureeMinutes = pointage.dureeMinutes || 0
      const heuresNormales = pointage.heuresNormales || 0
      const heuresSupplementaires = pointage.heuresSupplementaires || 0

      return {
        'Employé': pointage.user.name,
        'Matricule': pointage.user.matricule || 'N/A',
        'Poste': pointage.user.poste || 'N/A',
        'Date': pointage.date.toLocaleDateString('fr-FR'),
        'Heure début': pointage.heureDebut.substring(0, 5),
        'Heure fin': pointage.heureFin ? pointage.heureFin.substring(0, 5) : 'En cours',
        'Temps travaillé': `${Math.floor(dureeMinutes / 60)}h${(dureeMinutes % 60).toString().padStart(2, '0')}`,
        'Heures normales': `${Math.floor(heuresNormales / 60)}h${(heuresNormales % 60).toString().padStart(2, '0')}`,
        'Heures supplémentaires': `${Math.floor(heuresSupplementaires / 60)}h${(heuresSupplementaires % 60).toString().padStart(2, '0')}`,
        'Lieu de travail': pointage.lieuTravail,
        'Type journée': pointage.typeJournee,
        'Type mission': pointage.typeMission,
        'Retard': pointage.retard ? 'Oui' : 'Non',
        'Statut': pointage.statut,
        'Validé par': pointage.valideParManager?.name || 'N/A',
        'Date validation': pointage.dateValidation ? new Date(pointage.dateValidation).toLocaleDateString('fr-FR') : 'N/A',
        'Commentaire': pointage.commentaireValidation || 'N/A',
        'Description': pointage.description || 'N/A'
      }
    })

    // Création du workbook Excel
    const workbook = XLSX.utils.book_new()
    
    // Feuille principale avec les données
    const worksheet = XLSX.utils.json_to_sheet(donneesExport)
    
    // Ajustement des largeurs de colonnes
    const columnWidths = [
      { wch: 20 }, { wch: 12 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 15 },
      { wch: 15 }, { wch: 15 }, { wch: 8 }, { wch: 12 }, { wch: 20 },
      { wch: 15 }, { wch: 30 }, { wch: 30 }
    ]
    worksheet['!cols'] = columnWidths

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pointages')

    // Feuille de résumé
    const resumeData = [
      ['Rapport d\'export des pointages'],
      [''],
      ['Date d\'export', new Date().toLocaleDateString('fr-FR') + ' ' + new Date().toLocaleTimeString('fr-FR')],
      ['Exporté par', session.user.name],
      ['Rôle', session.user.role],
      ['Statut exporté', statut],
      ['Nombre d\'enregistrements', pointages.length.toString()],
      [''],
      ['Filtres appliqués'],
      ['Date début', dateDebut || 'Non défini'],
      ['Date fin', dateFin || 'Non défini'],
      ['Employé', employeId || 'Tous'],
      ['Lieu', lieu || 'Tous'],
      ['Type journée', typeJournee || 'Tous'],
      ['Retard seulement', retard || 'Non']
    ]
    
    const resumeWorksheet = XLSX.utils.aoa_to_sheet(resumeData)
    resumeWorksheet['!cols'] = [{ wch: 25 }, { wch: 30 }]
    XLSX.utils.book_append_sheet(workbook, resumeWorksheet, 'Résumé')

    // Génération du fichier Excel en buffer
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })

    // Génération du nom de fichier
    const now = new Date()
    const dateStr = now.toISOString().split('T')[0]
    const heureStr = now.toTimeString().split(' ')[0].replace(/:/g, '')
    const statutLabel = {
      'CLOTURE': 'en_attente',
      'VALIDE': 'valides', 
      'REJETE': 'rejetes'
    }[statut] || statut.toLowerCase()
    
    const nomFichier = `validation_pointages_${statutLabel}_${dateStr}_${heureStr}.xlsx`

    // Retour du fichier Excel
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${nomFichier}"`,
        'Content-Length': excelBuffer.length.toString()
      }
    })

  } catch (error) {
    console.error('Erreur API export pointages:', error)
    return NextResponse.json(
      { error: 'Erreur serveur lors de l\'export' },
      { status: 500 }
    )
  }
}