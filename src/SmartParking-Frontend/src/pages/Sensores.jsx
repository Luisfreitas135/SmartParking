// src/pages/Sensores.jsx
import { useEffect, useMemo, useState } from "react";
import { api, getToken, getRoleFromToken } from "../api/api";

// Normaliza roles (minúsculas e sem acentos)
function normalizeRole(r) {
  return String(r || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Página de gestão de Sensores (listar/criar/apagar/editar estado conforme role)
export default function Sensores() {
  // Token e role atual
  const token = getToken();
  const roleRaw = useMemo(() => getRoleFromToken(token), [token]);
  const role = normalizeRole(roleRaw);

  // Flags de role
  const isAdmin = role === "administrador";
  const isFuncionario = role === "funcionario";

  // Dados principais e listas auxiliares
  const [items, setItems] = useState([]);
  const [lugares, setLugares] = useState([]);
  const [estados, setEstados] = useState([]);

  // Loading + erro
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Criar (apenas Admin)
  const [identificador, setIdentificador] = useState("");
  const [lugarSearch, setLugarSearch] = useState("");
  const [idLugar, setIdLugar] = useState("");
  const [idEstado, setIdEstado] = useState("");
  const [creating, setCreating] = useState(false);

  // Editar (Admin + Funcionário) — apenas estado
  const [editId, setEditId] = useState(null);
  const [editEstado, setEditEstado] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  /* =======================
     Helpers
  ======================= */

  // Converte para número ou null
  function toNum(v) {
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  // Extrai Id do sensor
  function sensorId(s) {
    return toNum(s?.Id_Sensor ?? s?.id_Sensor ?? s?.Id ?? s?.id);
  }

  // Extrai identificador do sensor (várias chaves possíveis)
  function sensorIdent(s) {
    return (
      s?.IdentificadorSensor ??
      s?.identificadorSensor ??
      s?.Identificador ??
      s?.identificador ??
      s?.Nome ??
      s?.nome ??
      ""
    );
  }

  // Extrai Id do estado do sensor
  function sensorEstadoId(s) {
    return toNum(
      s?.Id_EstadoSensor ?? s?.id_EstadoSensor ?? s?.Id_Estado ?? s?.id_Estado
    );
  }

  // Extrai Id do lugar associado ao sensor
  function sensorLugarId(s) {
    return toNum(s?.Id_Lugar ?? s?.id_Lugar ?? s?.LugarId ?? s?.lugarId);
  }

  // Extrai Id do lugar
  function lugarId(l) {
    return toNum(l?.Id_Lugar ?? l?.id_Lugar ?? l?.Id ?? l?.id);
  }

  // Label do lugar para datalist (id + parque + código)
  function lugarLabel(l) {
    const id = lugarId(l);
    const codigo = l?.Codigo ?? l?.codigo ?? l?.Numero ?? l?.numero ?? "";
    const parque = l?.ParqueNome ?? l?.parqueNome ?? l?.Parque ?? l?.parque ?? "";
    return `${id} | ${parque}${parque && codigo ? " - " : ""}${codigo || ""}`.trim();
  }

  // Extrai Id do estado do sensor
  function estadoId(e) {
    return toNum(
      e?.Id_EstadoSensor ??
        e?.id_EstadoSensor ??
        e?.Id_Estado ??
        e?.id_Estado ??
        e?.Id ??
        e?.id
    );
  }

  // Label do estado do sensor
  function estadoLabel(e) {
    return String(
      e?.Descricao ??
        e?.descricao ??
        e?.Estado ??
        e?.estado ??
        e?.Nome ??
        e?.nome ??
        (estadoId(e) != null ? `Estado #${estadoId(e)}` : "Estado")
    );
  }

  // Map: LugarId -> Label
  const lugaresMap = useMemo(() => {
    const m = new Map();
    lugares.forEach((l) => {
      const id = lugarId(l);
      if (id != null) m.set(id, lugarLabel(l));
    });
    return m;
  }, [lugares]);

  // Map: EstadoId -> Label
  const estadosMap = useMemo(() => {
    const m = new Map();
    estados.forEach((e) => {
      const id = estadoId(e);
      if (id != null) m.set(id, estadoLabel(e));
    });
    return m;
  }, [estados]);

  /* =======================
     Load
  ======================= */

  // Carrega sensores + lugares + estados
  async function load() {
    setLoading(true);
    setErr("");

    try {
      const [s, l, es] = await Promise.all([
        api.getSensores(),
        api.getLugares(),
        // fallback caso o helper não exista
        api.getEstadosSensor ? api.getEstadosSensor() : api.getEstados?.(),
      ]);

      setItems(Array.isArray(s) ? s : []);
      setLugares(Array.isArray(l) ? l : []);
      setEstados(Array.isArray(es) ? es : []);
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;
      setErr(
        `Erro ao carregar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data ?? e?.message ?? "Erro")
        }`
      );
    } finally {
      setLoading(false);
    }
  }

  // Carregamento inicial quando existe token
  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  /* =======================
     Create (ADMIN)
  ======================= */

  // Cria sensor (apenas Admin)
  async function onCreate(e) {
    e.preventDefault();
    if (!isAdmin) return;

    setErr("");

    const ident = String(identificador || "").trim();
    const lid = toNum(idLugar);
    const eid = toNum(idEstado);

    if (!ident) return setErr("Preenche o Identificador do Sensor.");
    if (lid == null) return setErr("Seleciona um Lugar válido.");
    if (eid == null) return setErr("Seleciona um Estado válido.");

    setCreating(true);
    try {
      // Payload conforme backend
      const payload = {
        IdentificadorSensor: ident,
        Id_Lugar: lid,
        Id_EstadoSensor: eid,
      };

      await api.createSensor(payload);

      // Limpa form
      setIdentificador("");
      setLugarSearch("");
      setIdLugar("");
      setIdEstado("");

      // Recarrega lista
      await load();
    } catch (e2) {
      const status = e2?.response?.status;
      const data = e2?.response?.data;
      setErr(
        `Erro ao criar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data ?? e2?.message ?? "Erro")
        }`
      );
    } finally {
      setCreating(false);
    }
  }

  /* =======================
     Delete (ADMIN)
  ======================= */

  // Apaga sensor (apenas Admin)
  async function onDelete(id) {
    if (!isAdmin) return;
    if (!confirm("Apagar este sensor?")) return;

    setErr("");
    try {
      await api.deleteSensor(id);
      await load();
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;

      // Mensagem amigável quando há leituras associadas
      const raw = typeof data === "string" ? data : JSON.stringify(data);
      if (raw?.includes("FK_Leitura_Sensor")) {
        setErr("Não é possível apagar este sensor porque existem leituras associadas a ele.");
        return;
      }

      setErr(
        `Erro ao apagar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data ?? e?.message ?? "Erro")
        }`
      );
    }
  }

  /* =======================
     Edit Estado (ADMIN + FUNCIONARIO)
     ✅ Usa PUT /Sensores/{id} com payload completo
  ======================= */

  // Entra em modo edição do estado
  function startEdit(s) {
    const id = sensorId(s);
    if (id == null) return;

    setEditId(id);
    setEditEstado(String(sensorEstadoId(s) ?? ""));
  }

  // Sai do modo edição
  function cancelEdit() {
    setEditId(null);
    setEditEstado("");
  }

  // Guarda o estado editado
  async function saveEdit(sensorObj) {
    if (!(isAdmin || isFuncionario)) return;

    const id = sensorId(sensorObj);
    const eid = toNum(editEstado);

    if (id == null) return setErr("Sensor inválido.");
    if (eid == null) return setErr("Seleciona um Estado válido.");

    setSavingEdit(true);
    setErr("");

    try {
      // Payload completo: preserva campos e altera apenas Id_EstadoSensor
      const payload = {
        ...sensorObj,
        Id_Sensor: id,
        Id_EstadoSensor: eid,
      };

      // Remove campos de join (evita problemas no model binding)
      delete payload.Estado;
      delete payload.estado;
      delete payload.Lugar;
      delete payload.lugar;
      delete payload.Parque;
      delete payload.parque;

      // Remove possíveis variantes minúsculas
      delete payload.id_EstadoSensor;
      delete payload.id_sensor;
      delete payload.id_Sensor;

      // Usa helper api.updateSensor se existir, senão faz PUT direto
      if (api.updateSensor) {
        await api.updateSensor(id, payload); // PUT /Sensores/{id}
      } else {
        await api.put(`/Sensores/${id}`, payload);
      }

      cancelEdit();
      await load();
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;
      setErr(
        `Erro ao guardar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data ?? e?.message ?? "Erro")
        }`
      );
    } finally {
      setSavingEdit(false);
    }
  }

  /* =======================
     Render
  ======================= */

  // Sem token: força login
  if (!token) {
    return (
      <div style={{ padding: 16 }}>
        <h2>Sensores</h2>
        <div>Tens de fazer login.</div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Sensores</h1>

      {/* Erro geral */}
      {err && <div className="error">{String(err)}</div>}

      {/* ===== CRIAR (SÓ ADMIN) ===== */}
      {isAdmin && (
        <div className="card form">
          <h3>Criar Sensor (Admin)</h3>

          <form onSubmit={onCreate} className="form" style={{ display: "grid", gap: 10 }}>
            <label>Identificador do Sensor</label>
            <input
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              placeholder="Ex: SENSOR-01"
              required
            />

            <label>Lugar</label>
            <input
              list="lugaresList"
              value={lugarSearch}
              onChange={(e) => {
                const v = e.target.value;
                setLugarSearch(v);

                // Extrai id antes do "|"
                const maybeId = toNum(String(v).split("|")[0].trim());
                setIdLugar(maybeId != null ? String(maybeId) : "");
              }}
              placeholder="Escolhe um lugar..."
            />
            <datalist id="lugaresList">
              {lugares.map((l) => {
                const id = lugarId(l);
                if (id == null) return null;
                return <option key={id} value={lugarLabel(l)} />;
              })}
            </datalist>
            <small style={{ opacity: 0.7 }}>Id_Lugar: {idLugar || "—"}</small>

            <label>Estado do Sensor</label>
            <select value={idEstado} onChange={(e) => setIdEstado(e.target.value)} required>
              <option value="">-- escolher --</option>
              {estados.map((e) => {
                const id = estadoId(e);
                if (id == null) return null;
                return (
                  <option key={id} value={String(id)}>
                    {estadoLabel(e)}
                  </option>
                );
              })}
            </select>

            <button type="submit" disabled={creating}>
              {creating ? "A criar..." : "Criar"}
            </button>
          </form>
        </div>
      )}

      {/* ===== LISTA ===== */}
      <div className="card">
        <h3>Lista</h3>

        {loading ? (
          <div>A carregar…</div>
        ) : items.length === 0 ? (
          <div>Sem sensores.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Id</th>
                <th>Identificador</th>
                <th>Lugar</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {items.map((s, idx) => {
                const idReal = sensorId(s);
                const idRow = idReal ?? idx;

                const ident = sensorIdent(s);
                const lid = sensorLugarId(s);
                const eid = sensorEstadoId(s);

                const isEditing = editId != null && idReal === editId;

                return (
                  <tr key={idRow}>
                    <td>{idReal ?? "-"}</td>
                    <td>{ident || "-"}</td>
                    <td>{lid != null ? lugaresMap.get(lid) || lid : "-"}</td>

                    <td>
                      {isEditing ? (
                        <select value={editEstado} onChange={(e) => setEditEstado(e.target.value)}>
                          <option value="">-- escolher --</option>
                          {estados.map((e) => {
                            const sid = estadoId(e);
                            if (sid == null) return null;
                            return (
                              <option key={sid} value={String(sid)}>
                                {estadoLabel(e)}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        estadosMap.get(eid) || eid || "-"
                      )}
                    </td>

                    <td
                      style={{
                        textAlign: "right",
                        display: "flex",
                        gap: 8,
                        justifyContent: "flex-end",
                      }}
                    >
                      {/* Editar estado (Admin + Funcionário) */}
                      {(isAdmin || isFuncionario) && !isEditing && (
                        <button className="btn" onClick={() => startEdit(s)}>
                          Editar
                        </button>
                      )}

                      {/* Guardar/Cancelar (Admin + Funcionário em edição) */}
                      {(isAdmin || isFuncionario) && isEditing && (
                        <>
                          <button className="btn" onClick={() => saveEdit(s)} disabled={savingEdit}>
                            {savingEdit ? "A guardar..." : "Guardar"}
                          </button>
                          <button
                            className="btn"
                            type="button"
                            onClick={cancelEdit}
                            disabled={savingEdit}
                          >
                            Cancelar
                          </button>
                        </>
                      )}

                      {/* Apagar (só Admin) */}
                      {isAdmin && (
                        <button className="btn danger" onClick={() => onDelete(idReal)}>
                          Apagar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Nota para Funcionário */}
        {!isAdmin && isFuncionario && (
          <div style={{ marginTop: 10, opacity: 0.75 }}>
            Nota: como <b>Funcionário</b>, só podes <b>editar o estado</b> dos sensores.
          </div>
        )}
      </div>
    </div>
  );
}
