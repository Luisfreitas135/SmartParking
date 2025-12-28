import { useState } from "react";
import { api, setToken } from "../api/api";
import { useNavigate, Link } from "react-router-dom";

// Componente de login
export default function Login() {
  // Estado do email
  const [email, setEmail] = useState("");

  // Estado da password
  const [password, setPassword] = useState("");

  // Estado para mensagens de erro
  const [error, setError] = useState("");

  // Hook para navegação entre páginas
  const navigate = useNavigate();

  // Submissão do formulário de login
  async function handleSubmit(e) {
    // Impede o reload da página
    e.preventDefault();

    // Limpa erros anteriores
    setError("");

    try {
      // Pedido de login à API
      const data = await api.login({ email, password });

      // Obtém o token (compatível com diferentes formatos)
      const token = data?.token || data?.Token;
      if (!token) {
        setError("Login OK mas não veio token.");
        return;
      }

      // Guarda o token no localStorage
      setToken(token);

      // Redireciona para a página de parques
      navigate("/parques");
    } catch (err) {
      // Extração segura da mensagem de erro
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        "Erro no login.";

      setError(String(msg));
    }
  }

  // Renderização do formulário de login
  return (
    <div className="page-center">
      <div className="card">
        <h2>Login</h2>

        <form onSubmit={handleSubmit} className="form">
          {/* Campo de email */}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
          />

          {/* Campo de password */}
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="Password"
          />

          {/* Botão de submissão */}
          <button type="submit">Entrar</button>
        </form>

        {/* Mensagem de erro */}
        {error && <div className="error">{error}</div>}

        {/* Link para registo */}
        <div className="footer">
          Não tens conta? <Link to="/register">Registar</Link>
        </div>
      </div>
    </div>
  );
}
