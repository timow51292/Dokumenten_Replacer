/**
 * ==========================================
 * DATEI: components/filler/ContractParagraphEditor.tsx
 * ZWECK: Editor für §-Paragraphen eines Mietvertrags mit 3 Einrückungsebenen
 * ==========================================
 */
import type { ContractParagraph, ContractClause, ContractSubItem, ContractSubSubItem } from '../../types'
import {
  createParagraph,
  createClause,
  createSubItem,
  createSubSubItem,
  clauseLabel,
  subItemLabel,
  subSubItemLabel,
} from '../../utils/contractUtils'

interface Props {
  paragraphs: ContractParagraph[]
  onChange: (paragraphs: ContractParagraph[]) => void
}

/**
 * Haupt-Editor: verwaltet die §-Paragraph-Liste.
 */
export function ContractParagraphEditor({ paragraphs, onChange }: Props) {
  function addParagraph() {
    onChange([...paragraphs, createParagraph()])
  }

  function updateParagraph(id: string, updated: ContractParagraph) {
    onChange(paragraphs.map((p) => (p.id === id ? updated : p)))
  }

  function removeParagraph(id: string) {
    // Rückwärts-Loop nicht nötig bei filter, aber explizit von hinten entfernen ist sicherer
    const idx = paragraphs.findIndex((p) => p.id === id)
    if (idx === -1) return
    const next = [...paragraphs]
    next.splice(idx, 1)
    onChange(next)
  }

  function moveParagraph(id: string, direction: 'up' | 'down') {
    const idx = paragraphs.findIndex((p) => p.id === id)
    if (idx === -1) return
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === paragraphs.length - 1) return
    const next = [...paragraphs]
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    ;[next[idx], next[swapIdx]] = [next[swapIdx], next[idx]]
    onChange(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Vertrags-Paragraphen</h3>
        <button
          type="button"
          onClick={addParagraph}
          className="text-xs px-3 py-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
        >
          + § Paragraph hinzufügen
        </button>
      </div>

      {paragraphs.length === 0 && (
        <p className="text-sm text-gray-400 italic">
          Noch keine Paragraphen. Klicke "+ § Paragraph hinzufügen".
        </p>
      )}

      {paragraphs.map((par, parIndex) => (
        <ParagraphBlock
          key={par.id}
          paragraph={par}
          parNumber={parIndex + 1}
          isFirst={parIndex === 0}
          isLast={parIndex === paragraphs.length - 1}
          onChange={(updated) => updateParagraph(par.id, updated)}
          onRemove={() => removeParagraph(par.id)}
          onMove={(dir) => moveParagraph(par.id, dir)}
        />
      ))}
    </div>
  )
}

// ── Paragraph-Block ──────────────────────────────────────────────────────────

interface ParagraphBlockProps {
  paragraph: ContractParagraph
  parNumber: number
  isFirst: boolean
  isLast: boolean
  onChange: (updated: ContractParagraph) => void
  onRemove: () => void
  onMove: (direction: 'up' | 'down') => void
}

function ParagraphBlock({ paragraph, parNumber, isFirst, isLast, onChange, onRemove, onMove }: ParagraphBlockProps) {
  function updateTitle(title: string) {
    onChange({ ...paragraph, title })
  }

  function addClause() {
    onChange({ ...paragraph, clauses: [...paragraph.clauses, createClause()] })
  }

  function updateClause(id: string, updated: ContractClause) {
    onChange({ ...paragraph, clauses: paragraph.clauses.map((c) => (c.id === id ? updated : c)) })
  }

  function removeClause(id: string) {
    for (let i = paragraph.clauses.length - 1; i >= 0; i--) {
      if (paragraph.clauses[i].id === id) {
        const next = [...paragraph.clauses]
        next.splice(i, 1)
        onChange({ ...paragraph, clauses: next })
        return
      }
    }
  }

  function moveClause(id: string, direction: 'up' | 'down') {
    const idx = paragraph.clauses.findIndex((c) => c.id === id)
    if (idx === -1) return
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === paragraph.clauses.length - 1) return
    const next = [...paragraph.clauses]
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    ;[next[idx], next[swapIdx]] = [next[swapIdx], next[idx]]
    onChange({ ...paragraph, clauses: next })
  }

  return (
    <div className="border border-blue-200 rounded-lg bg-blue-50 p-3 space-y-3">
      {/* Paragraph-Header */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold text-blue-800 whitespace-nowrap">§ {parNumber}</span>
        <input
          type="text"
          value={paragraph.title}
          onChange={(e) => updateTitle(e.target.value)}
          placeholder="Titel des Paragraphen (z.B. Mietgegenstand)"
          className="flex-1 text-sm border border-blue-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
        <div className="flex items-center gap-1">
          <IconButton title="Nach oben" disabled={isFirst} onClick={() => onMove('up')}>↑</IconButton>
          <IconButton title="Nach unten" disabled={isLast} onClick={() => onMove('down')}>↓</IconButton>
          <IconButton title="Paragraph löschen" danger onClick={onRemove}>×</IconButton>
        </div>
      </div>

      {/* Klauseln */}
      <div className="space-y-2 pl-2">
        {paragraph.clauses.map((clause, clauseIndex) => (
          <ClauseBlock
            key={clause.id}
            clause={clause}
            clauseIndex={clauseIndex}
            isFirst={clauseIndex === 0}
            isLast={clauseIndex === paragraph.clauses.length - 1}
            onChange={(updated) => updateClause(clause.id, updated)}
            onRemove={() => removeClause(clause.id)}
            onMove={(dir) => moveClause(clause.id, dir)}
          />
        ))}
        <button
          type="button"
          onClick={addClause}
          className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer"
        >
          + Absatz hinzufügen
        </button>
      </div>
    </div>
  )
}

// ── Klausel-Block ────────────────────────────────────────────────────────────

interface ClauseBlockProps {
  clause: ContractClause
  clauseIndex: number
  isFirst: boolean
  isLast: boolean
  onChange: (updated: ContractClause) => void
  onRemove: () => void
  onMove: (direction: 'up' | 'down') => void
}

function ClauseBlock({ clause, clauseIndex, isFirst, isLast, onChange, onRemove, onMove }: ClauseBlockProps) {
  function updateContent(content: string) {
    onChange({ ...clause, content })
  }

  function addSubItem() {
    onChange({ ...clause, subItems: [...clause.subItems, createSubItem()] })
  }

  function updateSubItem(id: string, updated: ContractSubItem) {
    onChange({ ...clause, subItems: clause.subItems.map((s) => (s.id === id ? updated : s)) })
  }

  function removeSubItem(id: string) {
    for (let i = clause.subItems.length - 1; i >= 0; i--) {
      if (clause.subItems[i].id === id) {
        const next = [...clause.subItems]
        next.splice(i, 1)
        onChange({ ...clause, subItems: next })
        return
      }
    }
  }

  function moveSubItem(id: string, direction: 'up' | 'down') {
    const idx = clause.subItems.findIndex((s) => s.id === id)
    if (idx === -1) return
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === clause.subItems.length - 1) return
    const next = [...clause.subItems]
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    ;[next[idx], next[swapIdx]] = [next[swapIdx], next[idx]]
    onChange({ ...clause, subItems: next })
  }

  return (
    <div className="border border-gray-200 rounded bg-white p-2 space-y-2">
      <div className="flex items-start gap-2">
        <span className="text-xs font-semibold text-gray-500 mt-1 whitespace-nowrap">
          {clauseLabel(clauseIndex)}
        </span>
        <textarea
          value={clause.content}
          onChange={(e) => updateContent(e.target.value)}
          placeholder="Text der Klausel... ($$TOKEN für Platzhalter)"
          rows={2}
          className="flex-1 text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-300 resize-y"
        />
        <div className="flex flex-col gap-0.5">
          <IconButton title="Nach oben" disabled={isFirst} onClick={() => onMove('up')}>↑</IconButton>
          <IconButton title="Nach unten" disabled={isLast} onClick={() => onMove('down')}>↓</IconButton>
          <IconButton title="Klausel löschen" danger onClick={onRemove}>×</IconButton>
        </div>
      </div>

      {/* Sub-Items a), b) */}
      {clause.subItems.length > 0 && (
        <div className="pl-6 space-y-1.5">
          {clause.subItems.map((sub, subIndex) => (
            <SubItemBlock
              key={sub.id}
              subItem={sub}
              subIndex={subIndex}
              isFirst={subIndex === 0}
              isLast={subIndex === clause.subItems.length - 1}
              onChange={(updated) => updateSubItem(sub.id, updated)}
              onRemove={() => removeSubItem(sub.id)}
              onMove={(dir) => moveSubItem(sub.id, dir)}
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={addSubItem}
        className="text-xs text-gray-400 hover:text-gray-600 pl-6 cursor-pointer"
      >
        + Unterpunkt (a), b)...) hinzufügen
      </button>
    </div>
  )
}

// ── Sub-Item-Block ───────────────────────────────────────────────────────────

interface SubItemBlockProps {
  subItem: ContractSubItem
  subIndex: number
  isFirst: boolean
  isLast: boolean
  onChange: (updated: ContractSubItem) => void
  onRemove: () => void
  onMove: (direction: 'up' | 'down') => void
}

function SubItemBlock({ subItem, subIndex, isFirst, isLast, onChange, onRemove, onMove }: SubItemBlockProps) {
  function updateContent(content: string) {
    onChange({ ...subItem, content })
  }

  function addSubSubItem() {
    onChange({ ...subItem, subSubItems: [...subItem.subSubItems, createSubSubItem()] })
  }

  function updateSubSubItem(id: string, content: string) {
    onChange({
      ...subItem,
      subSubItems: subItem.subSubItems.map((ss) => (ss.id === id ? { ...ss, content } : ss)),
    })
  }

  function removeSubSubItem(id: string) {
    for (let i = subItem.subSubItems.length - 1; i >= 0; i--) {
      if (subItem.subSubItems[i].id === id) {
        const next = [...subItem.subSubItems]
        next.splice(i, 1)
        onChange({ ...subItem, subSubItems: next })
        return
      }
    }
  }

  return (
    <div className="space-y-1">
      <div className="flex items-start gap-2">
        <span className="text-xs text-gray-400 mt-1 whitespace-nowrap">{subItemLabel(subIndex)}</span>
        <input
          type="text"
          value={subItem.content}
          onChange={(e) => updateContent(e.target.value)}
          placeholder="Unterpunkt-Text..."
          className="flex-1 text-sm border border-gray-100 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-200"
        />
        <div className="flex gap-0.5">
          <IconButton title="Nach oben" disabled={isFirst} onClick={() => onMove('up')}>↑</IconButton>
          <IconButton title="Nach unten" disabled={isLast} onClick={() => onMove('down')}>↓</IconButton>
          <IconButton title="Löschen" danger onClick={onRemove}>×</IconButton>
        </div>
      </div>

      {/* Sub-Sub-Items i., ii. */}
      {subItem.subSubItems.length > 0 && (
        <div className="pl-8 space-y-1">
          {subItem.subSubItems.map((ss, ssIndex) => (
            <SubSubItemBlock
              key={ss.id}
              subSubItem={ss}
              ssIndex={ssIndex}
              onChange={(content) => updateSubSubItem(ss.id, content)}
              onRemove={() => removeSubSubItem(ss.id)}
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={addSubSubItem}
        className="text-xs text-gray-300 hover:text-gray-500 pl-8 cursor-pointer"
      >
        + Unterunterpunkt (i., ii.)...
      </button>
    </div>
  )
}

// ── Sub-Sub-Item-Block ───────────────────────────────────────────────────────

interface SubSubItemBlockProps {
  subSubItem: ContractSubSubItem
  ssIndex: number
  onChange: (content: string) => void
  onRemove: () => void
}

function SubSubItemBlock({ subSubItem, ssIndex, onChange, onRemove }: SubSubItemBlockProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-300 whitespace-nowrap">{subSubItemLabel(ssIndex)}</span>
      <input
        type="text"
        value={subSubItem.content}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Text..."
        className="flex-1 text-sm border border-gray-100 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-100"
      />
      <IconButton title="Löschen" danger onClick={onRemove}>×</IconButton>
    </div>
  )
}

// ── Gemeinsame Icon-Button-Komponente ────────────────────────────────────────

interface IconButtonProps {
  title: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}

function IconButton({ title, danger = false, disabled = false, onClick, children }: IconButtonProps) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={[
        'text-xs w-5 h-5 flex items-center justify-center rounded cursor-pointer transition-colors',
        disabled
          ? 'text-gray-200 cursor-not-allowed'
          : danger
          ? 'text-gray-400 hover:text-red-500 hover:bg-red-50'
          : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
