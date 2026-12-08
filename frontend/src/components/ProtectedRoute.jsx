import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    const destination =
      role === 'doctor' ? '/doctor' : role === 'patient' ? '/my-appointments' : '/';
    return <Navigate to={destination} replace />;
  }

  return children;
}
