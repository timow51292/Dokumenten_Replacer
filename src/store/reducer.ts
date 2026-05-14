/**
 * ==========================================
 * DATEI: store/reducer.ts
 * ZWECK: Reiner Reducer für den globalen App-State
 * ==========================================
 */
import type { AppState } from '../types'
import type { AppAction } from './actions'

export const initialState: AppState = {
  templates: [],
  drafts: [],
  activeTemplate: null,
  activeDraft: null,
  ui: {
    isLoading: false,
    loadingMessage: '',
    error: null,
    successMessage: null,
  },
}

/**
 * Verarbeitet eine Action und gibt den neuen State zurück.
 * @param state - Aktueller State
 * @param action - Ausgelöste Action
 * @returns Neuer State
 */
export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_ACTIVE_TEMPLATE':
      return { ...state, activeTemplate: action.payload }

    case 'CLEAR_ACTIVE_TEMPLATE':
      return { ...state, activeTemplate: null }

    case 'SET_ACTIVE_DRAFT':
      return { ...state, activeDraft: action.payload }

    case 'CLEAR_ACTIVE_DRAFT':
      return { ...state, activeDraft: null }

    case 'UPDATE_DRAFT_VALUES': {
      if (!state.activeDraft) return state
      return {
        ...state,
        activeDraft: { ...state.activeDraft, values: action.payload },
      }
    }

    case 'UPDATE_DRAFT_SECTIONS': {
      if (!state.activeDraft) return state
      return {
        ...state,
        activeDraft: { ...state.activeDraft, additionalSections: action.payload },
      }
    }

    case 'UPDATE_DRAFT_PARAGRAPHS': {
      if (!state.activeDraft) return state
      return {
        ...state,
        activeDraft: { ...state.activeDraft, contractParagraphs: action.payload },
      }
    }

    case 'SET_LOADING':
      return { ...state, ui: { ...state.ui, isLoading: true, loadingMessage: action.payload } }

    case 'CLEAR_LOADING':
      return { ...state, ui: { ...state.ui, isLoading: false, loadingMessage: '' } }

    case 'SET_ERROR':
      return { ...state, ui: { ...state.ui, error: action.payload, successMessage: null } }

    case 'CLEAR_ERROR':
      return { ...state, ui: { ...state.ui, error: null } }

    case 'SET_SUCCESS':
      return { ...state, ui: { ...state.ui, successMessage: action.payload, error: null } }

    case 'CLEAR_SUCCESS':
      return { ...state, ui: { ...state.ui, successMessage: null } }

    default:
      return state
  }
}
