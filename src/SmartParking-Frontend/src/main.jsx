// limpa dados antigos de autenticação (útil em desenvolvimento)
localStorage.removeItem("token"); // remove JWT guardado
localStorage.removeItem("user");  // remove info de utilizador (se existir)

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom"; // router SPA
import App from "./App.jsx";        // componente principal
import "./index.css";               // estilos globais

// criação da root React (React 18)
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>                {/* ativa checks extra em desenvolvimento */}
    <BrowserRouter>                {/* gestão de rotas no frontend */}
      <App />                       {/* aplicação principal */}
    </BrowserRouter>
  </React.StrictMode>
);
