import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import Unauthorized from '../../pages/Unauthorized';
import { useAuth, type Role } from '../../context/AuthContext';

export default function ProtectedRoute({ allow, children }: { allow?: Role; children: ReactNode }) {
  const { profile } = useAuth();
  if (!profile) return <Navigate to="/login" replace />;
  if (allow && profile.role !== allow) return <Unauthorized />;
  return children;
}
