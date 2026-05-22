/**
 * ==========================================
 * DATEI: services/landlordStorage.ts
 * ZWECK: Vermieterdaten dauerhaft im localStorage speichern und laden
 * ==========================================
 */
import type { CoverPage } from '../types'

const STORAGE_KEY = 'vermieter_profil'

/**
 * Speichert Vermietername, -adresse, -bezeichnung und Vertragstyp im localStorage.
 * Mieter-Daten werden nicht gespeichert (vertragsspezifisch).
 */
export function saveLandlordProfile(coverPage: CoverPage): void {
  try {
    const profile = {
      contractType: coverPage.contractType,
      landlordName: coverPage.landlordName,
      landlordAddress: coverPage.landlordAddress,
      landlordLabel: coverPage.landlordLabel,
      contractTitle: coverPage.contractTitle,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
    console.log(`Vermieter-Profil gespeichert: "${profile.landlordName}"`)
  } catch (e) {
    console.error(`Fehler beim Speichern des Vermieter-Profils: ${e instanceof Error ? e.message : e}`)
  }
}

/**
 * Lädt gespeicherte Vermieterdaten aus dem localStorage.
 * Gibt null zurück wenn kein Profil vorhanden ist.
 */
export function loadLandlordProfile(): Pick<CoverPage, 'contractType' | 'landlordName' | 'landlordAddress' | 'landlordLabel' | 'contractTitle'> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Pick<CoverPage, 'contractType' | 'landlordName' | 'landlordAddress' | 'landlordLabel' | 'contractTitle'>
  } catch (e) {
    console.error(`Fehler beim Laden des Vermieter-Profils: ${e instanceof Error ? e.message : e}`)
    return null
  }
}

/**
 * Löscht das gespeicherte Vermieter-Profil.
 */
export function clearLandlordProfile(): void {
  localStorage.removeItem(STORAGE_KEY)
}
