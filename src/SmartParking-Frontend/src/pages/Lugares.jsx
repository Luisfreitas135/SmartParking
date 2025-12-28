import { useEffect, useMemo, useState } from "react";
import { api } from "../api/api";

// Página de gestão de Lugares (listar + criar + apagar)
export default function Lugares() {
  // Estados principais (dados vindos da API)
  const [lugares, setLugares] = useState([]);
  const [parques, setParques] = useState([]);
  const [tiposLugar, setTiposLugar] = useState([]);
  const [error, setError] = useState("");

  // Estado do formulário (ids como string para <select/>)
  const [form, setForm] = useState({
    Codigo: "",
    Id_TipoLugar: "",
    Id_Parque: "",
  });

  /* =======================
     Helpers (ids + labels)
  ======================= */

  // Converte para número ou null
  function toNumberOrNull(v) {
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  // Normaliza diferentes nomes de campos para ID do lugar
  function getLugarId(l) {
    return (
      toNumberOrNull(l?.Id_Lugar) ??
      toNumberOrNull(l?.id_Lugar) ??
      toNumberOrNull(l?.Id) ??
      toNumberOrNull(l?.id) ??
      null
    );
  }

  // Normaliza o código do lugar
  function getLugarCodigo(l) {
    return String(l?.Codigo ?? l?.codigo ?? "");
  }

  // Normaliza o ID do tipo de lugar
  function getLugarTipoId(l) {
    return (
      toNumberOrNull(l?.Id_TipoLugar) ??
      toNumberOrNull(l?.id_TipoLugar) ??
      toNumberOrNull(l?.Id_Tipo) ??
      toNumberOrNull(l?.id_Tipo) ??
      null
    );
  }

  // Normaliza o ID do parque do lugar
  function getLugarParqueId(l) {
    return (
      toNumberOrNull(l?.Id_Parque) ??
      toNumberOrNull(l?.id_Parque) ??
      toNumberOrNull(l?.Id_parque) ??
      toNumberOrNull(l?.id_parque) ??
      toNumberOrNull(l?.ParqueId) ??
      toNumberOrNull(l?.parqueId) ??
      null
    );
  }

  // Normaliza o ID do tipo (da tabela TipoLugar)
  function getTipoId(t) {
    return (
      toNumberOrNull(t?.Id_TipoLugar) ??
      toNumberOrNull(t?.id_TipoLugar) ??
      toNumberOrNull(t?.Id) ??
      toNumberOrNull(t?.id) ??
      null
    );
  }

  // Normaliza o nome/descrição do tipo
  function getTipoNome(t) {
    return String(
      t?.Descricao ??
        t?.descricao ??
        t?.Nome ??
        t?.nome ??
        t?.Designacao ??
        t?.designacao ??
        (getTipoId(t) ? `Tipo ${getTipoId(t)}` : "Tipo")
    );
  }

  // Normaliza o ID do parque
  function getParqueId(p) {
    return (
      toNumberOrNull(p?.Id_Parque) ??
      toNumberOrNull(p?.id_Parque) ??
      toNumberOrNull(p?.Id_parque) ??
      toNumberOrNull(p?.id_parque) ??
      toNumberOrNull(p?.Id) ??
      toNumberOrNull(p?.id) ??
      null
    );
  }

  // Normaliza o nome do parque
  function getParqueNome(p) {
    return String(
      p?.Nome ??
        p?.nome ??
        p?.Designacao ??
        p?.designacao ??
        (getParqueId(p) ? `Parque ${getParqueId(p)}` : "Parque")
    );
  }

  /* =======================
     Maps para mostrar nomes
  ======================= */

  // Mapa: TipoLugarId -> Nome
  const tiposMap = useMemo(() => {
    const m = new Map();
    tiposLugar.forEach((t) => {
      const id = getTipoId(t);
      if (id != null) m.set(id, getTipoNome(t));
    });
    return m;
  }, [tiposLugar]);

  // Mapa: ParqueId -> Nome
  const parquesMap = useMemo(() => {
    const m = new Map();
    parques.forEach((p) => {
      const id = getParqueId(p);
      if (id != null) m.set(id, getParqueNome(p));
    });
    return m;
  }, [parques]);

  /* =======================
     Load
  ======================= */

  // Carrega lugares + parques + tipos de lugar
  async function load() {
    setError("");
    try {
      const [lgs, prs, tls] = await Promise.all([
        api.getLugares(),
        api.getParques(),
        api.getTiposLugar(),
      ]);

      setLugares(Array.isArray(lgs) ? lgs : []);
      setParques(Array.isArray(prs) ? prs : []);
      setTiposLugar(Array.isArray(tls) ? tls : []);
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data ||
        e?.message ||
        "Erro ao carregar Lugares.";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
  }

  // Carregamento inicial
  useEffect(() => {
    load();
  }, []);

  /* =======================
     Create
  ======================= */

  // Criação de lugar
  async function onCreate(e) {
    e.preventDefault();
    setError("");

    const codigo = String(form.Codigo || "").trim();
    const tipoId = toNumberOrNull(form.Id_TipoLugar);
    const parqueId = toNumberOrNull(form.Id_Parque);

    // Validação básica
    if (!codigo || tipoId == null || parqueId == null) {
      setError("Preenche Código, Tipo de Lugar e Parque.");
      return;
    }

    try {
      // Pedido de criação na API
      await api.createLugar({
        Codigo: codigo,
        Id_TipoLugar: tipoId,
        Id_Parque: parqueId,
      });

      // Limpa formulário e recarrega lista
      setForm({ Codigo: "", Id_TipoLugar: "", Id_Parque: "" });
      await load();
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;

      setError(
        `Erro ao criar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    }
  }

  /* =======================
     Delete
  ======================= */

  // Apagar lugar
  async function onDelete(id) {
    // Confirmação do utilizador
    if (!confirm("Apagar este lugar?")) return;

    setError("");
    try {
      await api.deleteLugar(id);
      await load();
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;

      setError(
        `Erro ao apagar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    }
  }

  // Renderização da página
  return (
    <div className="container">
      <h2>Lugares</h2>

      {/* Mensagem de erro */}
      {error && <div className="error">{error}</div>}

      {/* Formulário de criação */}
      <div className="card">
        <h3>Criar Lugar</h3>

        <form className="form" onSubmit={onCreate}>
          {/* Código do lugar */}
          <input
            placeholder="Código (ex: A-01)"
            value={form.Codigo}
            onChange={(e) => setForm((p) => ({ ...p, Codigo: e.target.value }))}
            required
          />

          {/* Seleção do tipo de lugar */}
          <select
            value={form.Id_TipoLugar}
            onChange={(e) =>
              setForm((p) => ({ ...p, Id_TipoLugar: e.target.value }))
            }
            required
          >
            <option value="">Tipo de Lugar...</option>
            {tiposLugar.map((t) => {
              const id = getTipoId(t);
              if (id == null) return null;
              return (
                <option key={id} value={String(id)}>
                  {getTipoNome(t)}
                </option>
              );
            })}
          </select>

          {/* Seleção do parque */}
          <select
            value={form.Id_Parque}
            onChange={(e) =>
              setForm((p) => ({ ...p, Id_Parque: e.target.value }))
            }
            required
          >
            <option value="">Parque...</option>
            {parques.map((p) => {
              const id = getParqueId(p);
              if (id == null) return null;
              return (
                <option key={id} value={String(id)}>
                  {getParqueNome(p)}
                </option>
              );
            })}
          </select>

          {/* Botão criar */}
          <button className="btn" type="submit">
            Criar
          </button>
        </form>
      </div>

      {/* Lista de lugares */}
      <div className="card">
        <h3>Lista</h3>

        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Código</th>
              <th>TipoLugar</th>
              <th>Parque</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {lugares.map((l) => {
              const id = getLugarId(l);
              const codigo = getLugarCodigo(l);

              const tipoId = getLugarTipoId(l);
              const parqueId = getLugarParqueId(l);

              return (
                <tr key={id ?? codigo}>
                  <td>{id ?? "-"}</td>
                  <td>{codigo}</td>
                  <td>
                    {(tipoId != null && tiposMap.get(tipoId)) || tipoId || "-"}
                  </td>
                  <td>
                    {(parqueId != null && parquesMap.get(parqueId)) ||
                      parqueId ||
                      "-"}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {/* Botão apagar */}
                    <button
                      className="btn danger"
                      onClick={() => onDelete(id)}
                    >
                      Apagar
                    </button>
                  </td>
                </tr>
              );
            })}

            {/* Estado vazio */}
            {lugares.length === 0 && (
              <tr>
                <td colSpan="5" style={{ opacity: 0.7 }}>
                  Sem lugares.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
