/**
 * ==========================================
 * DATEI: components/filler/InventarEditor.tsx
 * ZWECK: Editor für das Inventarverzeichnis — Gegenstände an-/abhaken,
 *        Menge, Anschaffungswert, Nutzungsdauer und Zustand pflegen
 * ==========================================
 */
import type { InventoryItem } from '../../types'

interface InventarEditorProps {
  items: InventoryItem[]
  onChange: (items: InventoryItem[]) => void
}

const CONDITION_LABELS: Record<InventoryItem['condition'], string> = {
  neu: 'Neu',
  gut: 'Gebraucht – gut',
  gebraucht: 'Gebraucht',
}

/**
 * Tabellen-Editor für Inventargegenstände.
 * Zeigt AfA-Restwert und frühestmögliches Ersatzjahr live an.
 */
export function InventarEditor({ items, onChange }: InventarEditorProps) {
  function update(id: string, partial: Partial<InventoryItem>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...partial } : item)))
  }

  function calcResidualValue(item: InventoryItem): string {
    if (item.purchaseValue <= 0) return '—'
    const age = Math.max(0, new Date().getFullYear() - item.purchaseYear)
    const residual = Math.max(1, item.purchaseValue - (age / item.usefulLifeYears) * item.purchaseValue)
    return `${residual.toFixed(2).replace('.', ',')} €`
  }

  function calcReplacementYear(item: InventoryItem): string {
    return String(item.purchaseYear + item.usefulLifeYears)
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-400">
        Haken setzen = Gegenstand ist vorhanden. Restwert und Ersatzjahr werden nach AfA (§ 7 EStG) berechnet.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
              <th className="text-left px-2 py-1.5 font-medium w-5">✓</th>
              <th className="text-left px-2 py-1.5 font-medium">Gegenstand</th>
              <th className="text-center px-2 py-1.5 font-medium w-12">Anz.</th>
              <th className="text-center px-2 py-1.5 font-medium w-20">Zustand</th>
              <th className="text-right px-2 py-1.5 font-medium w-24">Ansch.-Wert (€)</th>
              <th className="text-center px-2 py-1.5 font-medium w-16">Ansch.-Jahr</th>
              <th className="text-center px-2 py-1.5 font-medium w-16">Nutzung (J.)</th>
              <th className="text-right px-2 py-1.5 font-medium w-20">Restwert*</th>
              <th className="text-center px-2 py-1.5 font-medium w-16">Ersatz ab</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item.id}
                className={[
                  'border-b border-gray-100 transition-colors',
                  item.included ? 'bg-white' : 'bg-gray-50 opacity-50',
                ].join(' ')}
              >
                {/* Checkbox */}
                <td className="px-2 py-1 text-center">
                  <input
                    type="checkbox"
                    checked={item.included}
                    onChange={(e) => update(item.id, { included: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 cursor-pointer"
                  />
                </td>

                {/* Name */}
                <td className="px-2 py-1">
                  <input
                    type="text"
                    value={item.name}
                    disabled={!item.included}
                    onChange={(e) => update(item.id, { name: e.target.value })}
                    className="w-full border-0 bg-transparent text-xs focus:outline-none focus:ring-1 focus:ring-blue-300 rounded px-1 disabled:cursor-not-allowed"
                  />
                  {item.notes !== undefined && (
                    <input
                      type="text"
                      value={item.notes}
                      disabled={!item.included}
                      onChange={(e) => update(item.id, { notes: e.target.value })}
                      placeholder="Notiz..."
                      className="w-full border-0 bg-transparent text-xs text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-200 rounded px-1 mt-0.5 disabled:cursor-not-allowed"
                    />
                  )}
                </td>

                {/* Anzahl */}
                <td className="px-2 py-1">
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    disabled={!item.included}
                    onChange={(e) => update(item.id, { quantity: Math.max(1, Number(e.target.value)) })}
                    className="w-full text-center text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </td>

                {/* Zustand */}
                <td className="px-2 py-1">
                  <select
                    value={item.condition}
                    disabled={!item.included}
                    onChange={(e) => update(item.id, { condition: e.target.value as InventoryItem['condition'] })}
                    className="w-full text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  >
                    {(Object.entries(CONDITION_LABELS) as [InventoryItem['condition'], string][]).map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </td>

                {/* Anschaffungswert */}
                <td className="px-2 py-1">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={item.purchaseValue || ''}
                    disabled={!item.included}
                    onChange={(e) => update(item.id, { purchaseValue: Number(e.target.value) })}
                    placeholder="0,00"
                    className="w-full text-right text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </td>

                {/* Anschaffungsjahr */}
                <td className="px-2 py-1">
                  <input
                    type="number"
                    min={1980}
                    max={new Date().getFullYear()}
                    value={item.purchaseYear}
                    disabled={!item.included}
                    onChange={(e) => update(item.id, { purchaseYear: Number(e.target.value) })}
                    className="w-full text-center text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </td>

                {/* Nutzungsdauer */}
                <td className="px-2 py-1">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={item.usefulLifeYears}
                    disabled={!item.included}
                    onChange={(e) => update(item.id, { usefulLifeYears: Math.max(1, Number(e.target.value)) })}
                    className="w-full text-center text-xs border border-gray-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-300 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </td>

                {/* Restwert (berechnet) */}
                <td className="px-2 py-1 text-right text-gray-500">
                  {item.included ? calcResidualValue(item) : '—'}
                </td>

                {/* Frühestmögliches Ersatzjahr */}
                <td className="px-2 py-1 text-center text-gray-500">
                  {item.included ? calcReplacementYear(item) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400">
        * Restwert nach linearer AfA (§ 7 EStG). Ersatzanspruch entsteht nicht automatisch.
      </p>
    </div>
  )
}
