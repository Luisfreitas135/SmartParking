import { Routes, Route, Navigate } from "react-router-dom"; // Router: define rotas e redirecionamentos
import Navbar from "./components/Navbar"; // Navbar global (mostra links conforme role)
import ProtectedRoute from "./components/ProtectedRoute"; // Wrapper: protege rotas por token + roles

// Páginas de autenticação
import Login from "./auth/login"; // login (gera token)
import Register from "./auth/Register"; // registo (cria conta)

// Páginas da app
import Parques from "./pages/Parques"; // gestão de parques (ADMIN)
import Reservas from "./pages/Reservas"; // gestão de reservas (TODOS)
import Sensores from "./pages/Sensores"; // gestão de sensores (ADMIN/FUNC)
import Leituras from "./pages/Leituras"; // leituras de sensores (ADMIN/FUNC)
import Lugares from "./pages/Lugares"; // lugares de estacionamento (ADMIN/FUNC)
import TiposEstados from "./pages/TiposEstados"; // tabelas auxiliares (ADMIN)
import Utilizadores from "./pages/Utilizadores"; // gestão de utilizadores/cargos (ADMIN)

export default function App() {
  return (
    <>
      <Navbar /> {/* Navbar aparece sempre (mas pode devolver null sem token) */}

      <Routes>
        {/* "/" redireciona para a página principal da app */}
        <Route path="/" element={<Navigate to="/reservas" replace />} />

        {/* rotas públicas (sem token) */}
        <Route path="/login" element={<Login />} /> {/* autenticação */}
        <Route path="/register" element={<Register />} /> {/* criação de conta */}

        {/* ========= ROTAS PROTEGIDAS ========= */}

        {/* Reservas: Cliente + Funcionário + Admin */}
        <Route
          path="/reservas"
          element={
            <ProtectedRoute roles={["Administrador", "Funcionario", "Funcionário", "Cliente"]}>
              <Reservas />
            </ProtectedRoute>
          }
        />

        {/* Lugares: Funcionário + Admin */}
        <Route
          path="/lugares"
          element={
            <ProtectedRoute roles={["Administrador", "Funcionario", "Funcionário"]}>
              <Lugares />
            </ProtectedRoute>
          }
        />

        {/* Sensores: Funcionário + Admin */}
        <Route
          path="/sensores"
          element={
            <ProtectedRoute roles={["Administrador", "Funcionario", "Funcionário"]}>
              <Sensores />
            </ProtectedRoute>
          }
        />

        {/* Leituras: Funcionário + Admin */}
        <Route
          path="/leituras"
          element={
            <ProtectedRoute roles={["Administrador", "Funcionario", "Funcionário"]}>
              <Leituras />
            </ProtectedRoute>
          }
        />

        {/* Parques: Só Admin */}
        <Route
          path="/parques"
          element={
            <ProtectedRoute roles={["Administrador"]}>
              <Parques />
            </ProtectedRoute>
          }
        />

        {/* Tipos/Estados: Só Admin */}
        <Route
          path="/tipos-estados"
          element={
            <ProtectedRoute roles={["Administrador"]}>
              <TiposEstados />
            </ProtectedRoute>
          }
        />

        {/* Utilizadores: Só Admin */}
        <Route
          path="/utilizadores"
          element={
            <ProtectedRoute roles={["Administrador"]}>
              <Utilizadores />
            </ProtectedRoute>
          }
        />

        {/* fallback: qualquer rota desconhecida volta para /reservas */}
        <Route path="*" element={<Navigate to="/reservas" replace />} />
      </Routes>
    </>
  );
}
