/**
 * ==========================================
 * DATEI: store/actions.ts
 * ZWECK: Action-Typen und Creator-Funktionen für den App-Reducer
 * ==========================================
 */
import type { Template, DocumentDraft } from '../types'

export const ACTION_TYPES = {
  // Templates
  SET_ACTIVE_TEMPLATE: 'SET_ACTIVE_TEMPLATE',
  CLEAR_ACTIVE_TEMPLATE: 'CLEAR_ACTIVE_TEMPLATE',
  // Drafts
  SET_ACTIVE_DRAFT: 'SET_ACTIVE_DRAFT',
  CLEAR_ACTIVE_DRAFT: 'CLEAR_ACTIVE_DRAFT',
  UPDATE_DRAFT_VALUES: 'UPDATE_DRAFT_VALUES',
  UPDATE_DRAFT_SECTIONS: 'UPDATE_DRAFT_SECTIONS',
  UPDATE_DRAFT_PARAGRAPHS: 'UPDATE_DRAFT_PARAGRAPHS',
  // UI
  SET_LOADING: 'SET_LOADING',
  CLEAR_LOADING: 'CLEAR_LOADING',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  SET_SUCCESS: 'SET_SUCCESS',
  CLEAR_SUCCESS: 'CLEAR_SUCCESS',
} as const

export type AppAction =
  | { type: 'SET_ACTIVE_TEMPLATE'; payload: Template }
  | { type: 'CLEAR_ACTIVE_TEMPLATE' }
  | { type: 'SET_ACTIVE_DRAFT'; payload: DocumentDraft }
  | { type: 'CLEAR_ACTIVE_DRAFT' }
  | { type: 'UPDATE_DRAFT_VALUES'; payload: Record<string, string> }
  | { type: 'UPDATE_DRAFT_SECTIONS'; payload: DocumentDraft['additionalSections'] }
  | { type: 'UPDATE_DRAFT_PARAGRAPHS'; payload: DocumentDraft['contractParagraphs'] }
  | { type: 'SET_LOADING'; payload: string }
  | { type: 'CLEAR_LOADING' }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' }
  | { type: 'SET_SUCCESS'; payload: string }
  | { type: 'CLEAR_SUCCESS' }
