import { Routes, Route } from 'react-router-dom'
import { AppShell } from './views/AppShell/AppShell'
import { LandingView } from './views/Landing/LandingView'
import { EditorView } from './views/Editor/EditorView'
import { CampaignView } from './views/Campaign/CampaignView'
import { ServicingView } from './views/Servicing/ServicingView'
import { SettingsModal } from './components/SettingsModal/SettingsModal'
import { useUIStore } from './stores/uiStore'

export default function App() {
  const showSettings = useUIStore((s) => s.showSettings)

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingView />} />
        <Route element={<AppShell />}>
          <Route path="/editor/:docId" element={<EditorView />} />
          <Route path="/campaign/:campaignId" element={<CampaignView />} />
          <Route path="/servicing" element={<ServicingView />} />
        </Route>
      </Routes>
      {showSettings && <SettingsModal />}
    </>
  )
}
