import { NavLink, useNavigate } from "react-router-dom";
import { clearToken, getToken, getRoleFromToken } from "../api/api";

// Normaliza a role (minúsculas e sem acentos)
function normalizeRole(r) {
  return String(r || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Componente de navegação principal
export default function Navbar() {
  // Obtém o token JWT
  const token = getToken();

  // Hook de navegação
  const navigate = useNavigate();

  // Não renderiza a navbar sem autenticação
  if (!token) return null;

  // Normalização da role
  const role = normalizeRole(getRoleFromToken(token));

  // Flags de permissões
  const isAdmin = role === "administrador";
  const isFuncionario = role === "funcionario";
  const isCliente = role === "cliente";

  // Logout do utilizador
  function logout() {
    clearToken();
    navigate("/login");
  }

  // Renderização da navbar com links condicionais
  return (
    <div style={styles.bar}>
      <div style={styles.left}>
        {/* Acesso comum a todos os utilizadores */}
        <NavLink to="/reservas" style={styles.link}>
          Reservas
        </NavLink>

        {/* Funcionário e Administrador */}
        {(isAdmin || isFuncionario) && (
          <>
            <NavLink to="/lugares" style={styles.link}>
              Lugares
            </NavLink>
            <NavLink to="/sensores" style={styles.link}>
              Sensores
            </NavLink>
            <NavLink to="/leituras" style={styles.link}>
              Leituras
            </NavLink>
          </>
        )}

        {/* Apenas Administrador */}
        {isAdmin && (
          <>
            <NavLink to="/parques" style={styles.link}>
              Parques
            </NavLink>
            <NavLink to="/tipos-estados" style={styles.link}>
              Tipos/Estados
            </NavLink>
            <NavLink to="/utilizadores" style={styles.link}>
              Utilizadores
            </NavLink>
          </>
        )}
      </div>

      {/* Botão de logout */}
      <button onClick={logout} style={styles.btn}>
        Logout
      </button>
    </div>
  );
}

// Estilos inline da navbar
const styles = {
  bar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 18px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    background: "#0f1115",
  },
  left: {
    display: "flex",
    gap: 14,
  },
  link: ({ isActive }) => ({
    color: isActive ? "#fff" : "#a9b1c3",
    textDecoration: "none",
    fontWeight: 600,
  }),
  btn: {
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.18)",
    background: "transparent",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 600,
  },
};
