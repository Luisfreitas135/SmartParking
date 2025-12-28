import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/api";

// Componente de registo de utilizadores
export default function Register() {
  // Hook de navegação
  const nav = useNavigate();

  // Estados do formulário
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Estados de mensagens
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  // Submissão do formulário de registo
  async function submit(e) {
    // Impede o reload da página
    e.preventDefault();

    // Limpa mensagens anteriores
    setError("");
    setMsg("");

    try {
      // Pedido de registo à API
      await api.register({ nome, email, password });

      // Mensagem de sucesso
      setMsg("Registo OK. Agora faz login.");

      // Redireciona para login após pequeno atraso
      setTimeout(() => nav("/login"), 800);
    } catch (err) {
      // Tratamento de erro
      setError(err.message || "Erro no registo.");
    }
  }

  // Renderização do formulário de registo
  return (
    <div className="page-center">
      <div className="card">
        <h2>Registar</h2>

        <form onSubmit={submit} className="form">
          {/* Campo nome */}
          <label>Nome</label>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />

          {/* Campo email */}
          <label>Email</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
          />

          {/* Campo password */}
          <label>Password</label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
          />

          {/* Botão de submissão */}
          <button type="submit">Criar conta</button>

          {/* Mensagens de feedback */}
          {msg && <div className="ok">{msg}</div>}
          {error && <div className="error">{error}</div>}
        </form>

        {/* Link para login */}
        <div className="muted">
          Já tens conta? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}
