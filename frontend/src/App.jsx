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
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import RequirementsPage from './pages/RequirementsPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

const protectedPage = (page) => <ProtectedRoute>{page}</ProtectedRoute>

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={sessionStorage.getItem('envflow.accessToken') ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route path="/register" element={sessionStorage.getItem('envflow.accessToken') ? <Navigate to="/" replace /> : <RegisterPage />} />
        <Route path="/" element={protectedPage(<DashboardPage />)} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/projects" element={protectedPage(<ProjectsPage />)} />
        <Route path="/projects/:projectId" element={protectedPage(<ProjectDetailPage />)} />
        <Route path="/environments" element={protectedPage(<EnvironmentAnalyzerPage />)} />
        <Route path="/workflows" element={protectedPage(<WorkflowsPage />)} />
        <Route path="/investigations" element={protectedPage(<InvestigationsPage />)} />
        <Route path="/requirements" element={protectedPage(<RequirementsPage />)} />
        <Route path="/executions" element={protectedPage(<ExecutionsPage />)} />
        <Route path="/alerts" element={protectedPage(<AlertsPage />)} />
        <Route path="/settings" element={protectedPage(<SettingsPage />)} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
