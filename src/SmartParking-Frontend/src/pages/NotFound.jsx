import { Link } from "react-router-dom";

// Página 404 (rota não encontrada)
export default function NotFound() {
  return (
    <div style={{ padding: 16 }}>
      {/* Título da página */}
      <h2>404</h2>

      {/* Mensagem informativa */}
      <p>Página não encontrada.</p>

      {/* Link para voltar à página inicial */}
      <Link to="/">Voltar</Link>
    </div>
  );
}
