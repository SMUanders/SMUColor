// Statusmodel for matches. Status kommunikeres ALTID med tekst + badge + ikon
// — aldrig kun med farve (opgavens §9). Rød er kun til fejl/afvist.
import type { MatchStatus } from './types'

export interface StatusMeta {
  label: string
  badgeClass: string
  /** Lucide-ikonnavn — importeres i komponenten. */
  icon: 'CircleDashed' | 'FlaskConical' | 'CheckCircle2' | 'XCircle'
  hint: string
}

export const STATUS_META: Record<MatchStatus, StatusMeta> = {
  forslag: {
    label: 'Forslag',
    badgeClass: 'smu-badge-grey',
    icon: 'CircleDashed',
    hint: 'Ikke verificeret. Et forslag — ikke Signmeups godkendte match.',
  },
  under_test: {
    label: 'Under test',
    badgeClass: 'smu-badge-orange',
    icon: 'FlaskConical',
    hint: 'Under afprøvning. Endnu ikke godkendt.',
  },
  verificeret: {
    label: 'Verificeret',
    badgeClass: 'smu-badge-green',
    icon: 'CheckCircle2',
    hint: 'Godkendt af Signmeup mod fysisk reference.',
  },
  afvist: {
    label: 'Afvist',
    badgeClass: 'smu-badge-red',
    icon: 'XCircle',
    hint: 'Afvist — brug ikke dette match.',
  },
}

export const STATUS_ORDER: MatchStatus[] = ['verificeret', 'under_test', 'forslag', 'afvist']

/** Verifikationsmetode for matches/opskrifter, der verificeres ved oprettelsen (TR-126). */
export const DIREKTE_METODE = 'Oprettet i SMU Color'

/**
 * Status ved oprettelse (TR-126, 14. dec. 2026): forslagstrinnet er afskaffet — når en
 * redaktør+ opretter et farvematch eller en printopskrift, er det verificeret med det samme.
 * DB tillader kun redaktør+ at verificere, så en ren `bruger` opretter fortsat et forslag.
 */
export function oprettelsesStatus(erRedaktoer: boolean): { status: MatchStatus; verification_method: string | null } {
  return erRedaktoer ? { status: 'verificeret', verification_method: DIREKTE_METODE } : { status: 'forslag', verification_method: null }
}

/** Knaptekst + statuslinje i oprettelsesformularer, afhængigt af hvad der gemmes. */
export function gemTekster(erRedaktoer: boolean, hvad: 'farvematch' | 'printopskrift'): { knap: string; note: string } {
  return erRedaktoer
    ? { knap: `Gem ${hvad}`, note: 'Gemmes som verificeret' }
    : { knap: 'Gem som forslag', note: 'Gemmes som forslag — ikke verificeret' }
}

/**
 * Kan et farvematch fjernes? Alt undtagen afviste (TR-126). Verificerede kræver redaktør+
 * (DB: kun redaktør ændrer verificerede). Afviste bliver stående som advarsel. Håndhæves også
 * i databasen (farve_relation_slet_vagt); dette er kun visningen.
 */
export function kanFjernes(s: MatchStatus, erRedaktoer: boolean): boolean {
  if (s === 'afvist') return false
  if (s === 'verificeret') return erRedaktoer
  return true
}

export function statusLabel(s: MatchStatus): string {
  return STATUS_META[s].label
}
