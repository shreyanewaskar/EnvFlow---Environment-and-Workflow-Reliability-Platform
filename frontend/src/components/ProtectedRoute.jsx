import { Navigate } from 'react-router-dom'

export default function ProtectedRoute({ children }) {
  return sessionStorage.getItem('envflow.accessToken')
    ? children
    : <Navigate to="/login" replace />
}
