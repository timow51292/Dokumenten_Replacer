/**
 * ==========================================
 * DATEI: App.tsx
 * ZWECK: Root-Komponente mit Routing und Context-Provider
 * ==========================================
 */
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import { AppShell } from './components/layout/AppShell'
import { EditorPage } from './pages/EditorPage'
import { FillerPage } from './pages/FillerPage'

/**
 * Root-Komponente — stellt Context bereit und definiert Routen.
 */
export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <Routes>
          <Route path="/editor" element={<EditorPage />} />
          <Route path="/filler" element={<FillerPage />} />
          <Route path="*" element={<Navigate to="/editor" replace />} />
        </Routes>
      </AppShell>
    </AppProvider>
  )
}
