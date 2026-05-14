/**
 * ==========================================
 * DATEI: components/layout/NavBar.tsx
 * ZWECK: Navigationsleiste mit Links zu Editor und Befüller
 * ==========================================
 */
import { NavLink } from 'react-router-dom'

/**
 * Obere Navigationsleiste der App.
 */
export function NavBar() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-600 hover:bg-gray-100'
    }`

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4 shadow-sm">
      <span className="text-lg font-bold text-gray-900 mr-4">Dokumenten Replacer</span>
      <NavLink to="/editor" className={linkClass}>
        Vorlage erstellen
      </NavLink>
      <NavLink to="/filler" className={linkClass}>
        Dokument befüllen
      </NavLink>
    </nav>
  )
}
