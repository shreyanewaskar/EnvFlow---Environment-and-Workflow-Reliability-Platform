import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DashboardPage from './pages/DashboardPage.jsx'
import EnvironmentAnalyzerPage from './pages/EnvironmentAnalyzerPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import WorkflowsPage from './pages/WorkflowsPage.jsx'
import InvestigationsPage from './pages/InvestigationsPage.jsx'
import ExecutionsPage from './pages/ExecutionsPage.jsx'
import AlertsPage from './pages/AlertsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import ProjectDetailPage from './pages/ProjectDetailPage.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="/environments" element={<EnvironmentAnalyzerPage />} />
        <Route path="/workflows" element={<WorkflowsPage />} />
        <Route path="/investigations" element={<InvestigationsPage />} />
        <Route path="/executions" element={<ExecutionsPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
