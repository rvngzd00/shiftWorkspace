import { Routes, Route } from 'react-router-dom'
import { HeroInspection } from '../features/HeroInspection'
import { ServiceIndex } from '../features/ServiceIndex'
import { VehicleExplorer, PaintLab } from '../features/Studio'
import { CaseProof } from '../components/Shell'
import { Local } from '../components/Shared'
import { useApp } from '../lib/common'
import { QuoteWizard } from '../features/QuoteWizard'
export function Pages() {
  const { t, projects } = useApp()
  return (
    <Routes>
      <Route
        path="/:lang"
        element={
          <>
            <HeroInspection />
            <ServiceIndex />
            <VehicleExplorer />
            <PaintLab />
            <CaseProof />
          </>
        }
      />
      <Route path="/:lang/services" element={<ServiceIndex page />} />
      <Route
        path="/:lang/experience"
        element={
          <>
            <VehicleExplorer page />
            <PaintLab />
          </>
        }
      />
      {projects.length > 0 && (
        <Route path="/:lang/projects" element={<CaseProof page />} />
      )}
      <Route path="/:lang/contact" element={<QuoteWizard />} />
      <Route
        path="*"
        element={
          <div className="wrap block">
            <h1>404 · {t('missing')}</h1>
            <Local className="btn primary" to="">
              {t('nav.home')}
            </Local>
          </div>
        }
      />
    </Routes>
  )
}
