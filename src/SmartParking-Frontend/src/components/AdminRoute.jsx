import { Navigate } from "react-router-dom";
import { getToken, getRoleFromToken } from "../api/auth";

// Componente de proteção de rotas de Administrador
export default function AdminRoute({ children }) {
  // Obtém o token JWT
  const token = getToken();

  // Obtém a role do utilizador
  const role = getRoleFromToken();

  // Redireciona para login se não existir token
  if (!token)
    return <Navigate to="/login" replace />;

  // Redireciona se o utilizador não for Administrador
  if (role !== "Administrador")
    return <Navigate to="/" replace />;

  // Renderiza o conteúdo protegido
  return children;
}
