import { Navigate } from "react-router-dom";
import { getToken, getRoleFromToken } from "../api/api";

// Normaliza a role (minúsculas e sem acentos)
function normalizeRole(r) {
  return String(r || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Componente genérico de proteção de rotas
export default function ProtectedRoute({ children, roles }) {
  // Obtém o token JWT
  const token = getToken();

  // Redireciona para login se não estiver autenticado
  if (!token)
    return <Navigate to="/login" replace />;

  // Permite acesso se não houver restrições de roles
  if (!roles || roles.length === 0)
    return children;

  // Obtém e normaliza a role do utilizador
  const role = normalizeRole(getRoleFromToken(token));

  // Verifica se a role está autorizada
  const allowed = roles.some(
    (r) => normalizeRole(r) === role
  );

  // Redireciona se a role não for permitida
  if (!allowed)
    return <Navigate to="/reservas" replace />;

  // Renderiza o conteúdo protegido
  return children;
}
