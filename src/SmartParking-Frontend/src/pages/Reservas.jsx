import { useEffect, useMemo, useState } from "react";
import { api, getToken, getRoleFromToken } from "../api/api";

// Normaliza roles (minúsculas e sem acentos)
function normalizeRole(r) {
  return String(r || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Página de gestão de Reservas (criar/listar/apagar/editar conforme role)
export default function Reservas() {
  // Token e role atual
  const token = getToken();
  const roleRaw = useMemo(() => getRoleFromToken(token), [token]);
  const role = normalizeRole(roleRaw);

  // Flags de role
  const isAdmin = role === "administrador" || role === "admin";
  const isFuncionario = role === "funcionario";
  const isCliente = role === "cliente";

  // Permissões por role
  const canCreate = isAdmin || isFuncionario || isCliente; // todos criam
  const canDelete = isAdmin || isFuncionario; // admin + funcionário apagam
  const canEdit = isAdmin; // só admin edita

  // Estados principais
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  // Listas auxiliares
  const [lugares, setLugares] = useState([]);
  const [estados, setEstados] = useState([]);

  // Estados do formulário de criação
  const [lugarSearch, setLugarSearch] = useState("");
  const [fimLocal, setFimLocal] = useState("");
  const [idLugar, setIdLugar] = useState("");
  const [idEstadoReserva, setIdEstadoReserva] = useState("");
  const [idUtilizador, setIdUtilizador] = useState(1); // mantido por exigência do backend

  // Estados de edição (apenas Admin)
  const [editId, setEditId] = useState(null);
  const [editLugarSearch, setEditLugarSearch] = useState("");
  const [editIdLugar, setEditIdLugar] = useState("");
  const [editIdEstadoReserva, setEditIdEstadoReserva] = useState("");
  const [editFimLocal, setEditFimLocal] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  /* =======================
     Helpers
  ======================= */

  // Converte datetime-local em ISO
  function toIsoFromDatetimeLocal(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  // Converte ISO para formato datetime-local
  function toDatetimeLocal(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  }

  // Verifica sobreposição entre intervalos
  function overlaps(aStart, aEnd, bStart, bEnd) {
    const aS = new Date(aStart).getTime();
    const aE = new Date(aEnd).getTime();
    const bS = new Date(bStart).getTime();
    const bE = new Date(bEnd).getTime();
    if ([aS, aE, bS, bE].some((t) => Number.isNaN(t))) return false;
    return aS < bE && bS < aE;
  }

  // Normaliza ID do lugar
  function lugarId(l) {
    const v = l?.Id_Lugar ?? l?.id_Lugar ?? l?.id;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  // Label do lugar (id + parque + código)
  function lugarLabel(l) {
    const id = lugarId(l);
    const parque = l?.ParqueNome ?? l?.parqueNome ?? l?.Parque ?? l?.parque ?? "";
    const codigo = l?.Codigo ?? l?.codigo ?? l?.Numero ?? l?.numero ?? "";
    return `${id} | ${parque}${parque && codigo ? " - " : ""}${codigo}`;
  }

  // Normaliza ID do estado
  function estadoId(e) {
    const v = e?.Id_EstadoReserva ?? e?.id_EstadoReserva ?? e?.id;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  // Label do estado
  function estadoLabel(e) {
    const id = estadoId(e);
    return String(
      e?.Descricao ??
        e?.descricao ??
        e?.Estado ??
        e?.estado ??
        (id ? `Estado #${id}` : "Estado")
    );
  }

  // Mapa: LugarId -> Label
  const lugaresMap = useMemo(() => {
    const m = new Map();
    lugares.forEach((l) => {
      const id = lugarId(l);
      if (id != null) m.set(id, lugarLabel(l));
    });
    return m;
  }, [lugares]);

  // Mapa: EstadoId -> Label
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

  // Carrega reservas + lugares + estados
  async function load() {
    setError("");
    try {
      const [r, l, e] = await Promise.all([
        api.getReservas(),
        api.getLugares(),
        api.getEstadosReserva(),
      ]);

      setItems(Array.isArray(r) ? r : []);
      setLugares(Array.isArray(l) ? l : []);
      setEstados(Array.isArray(e) ? e : []);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        "Erro ao carregar dados.";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
  }

  // Carregamento inicial
  useEffect(() => {
    load();
  }, []);

  /* =======================
     Criar
  ======================= */

  // Criação de reserva
  async function create(e) {
    e.preventDefault();
    if (!canCreate) return;

    setError("");

    // Validação básica de seleção
    if (!idLugar || !idEstadoReserva) {
      setError("Seleciona Lugar e Estado da Reserva.");
      return;
    }

    // Validação de fim
    const fimIso = toIsoFromDatetimeLocal(fimLocal);
    if (!fimIso) {
      setError("Escolhe a data/hora de fim.");
      return;
    }

    // Início automático (agora)
    const inicioIso = new Date().toISOString();

    // Fim deve ser depois do início
    if (new Date(fimIso) <= new Date(inicioIso)) {
      setError("O fim tem de ser depois do início.");
      return;
    }

    // Impede sobreposição no mesmo lugar
    const novoLugar = Number(idLugar);
    const conflito = items.some((r) => {
      const lugar = Number(r?.id_Lugar ?? r?.Id_Lugar);
      if (lugar !== novoLugar) return false;

      const rs = r?.inicio ?? r?.Inicio;
      const re = r?.fim ?? r?.Fim;
      return overlaps(inicioIso, fimIso, rs, re);
    });

    if (conflito) {
      setError(
        "Esse lugar já está reservado nesse intervalo. Escolhe outro lugar ou altera o fim."
      );
      return;
    }

    try {
      // Pedido de criação na API
      await api.createReserva({
        inicio: inicioIso,
        fim: fimIso,
        id_Lugar: Number(idLugar),
        id_EstadoReserva: Number(idEstadoReserva),
        id_Utilizador: Number(idUtilizador),
      });

      // Limpa formulário
      setLugarSearch("");
      setFimLocal("");
      setIdLugar("");
      setIdEstadoReserva("");

      // Recarrega lista
      await load();
    } catch (err) {
      const status = err?.response?.status;
      const data = err?.response?.data;
      setError(
        `Erro ao criar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    }
  }

  /* =======================
     Apagar (Admin + Funcionário)
  ======================= */

  // Apaga reserva por id
  async function del(id) {
    if (!canDelete) return;

    if (!confirm("Apagar reserva?")) return;
    setError("");

    try {
      await api.deleteReserva(id);
      await load();
    } catch (err) {
      const status = err?.response?.status;
      const data = err?.response?.data;
      setError(
        `Erro ao apagar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    }
  }

  /* =======================
     Editar (Só Admin)
  ======================= */

  // Entra em modo edição
  function startEdit(r) {
    if (!canEdit) return;

    const rid = r?.id_Reserva ?? r?.Id_Reserva;
    const curLugar = Number(r?.id_Lugar ?? r?.Id_Lugar);
    const curEstado = Number(r?.id_EstadoReserva ?? r?.Id_EstadoReserva);
    const curFim = r?.fim ?? r?.Fim;

    setEditId(rid);
    setEditIdLugar(String(curLugar || ""));
    setEditIdEstadoReserva(String(curEstado || ""));
    setEditFimLocal(toDatetimeLocal(curFim));

    // Preenche input de pesquisa com o label do lugar
    const label = lugaresMap.get(curLugar);
    setEditLugarSearch(label || (curLugar ? `${curLugar} |` : ""));
  }

  // Sai do modo edição
  function cancelEdit() {
    setEditId(null);
    setEditLugarSearch("");
    setEditIdLugar("");
    setEditIdEstadoReserva("");
    setEditFimLocal("");
  }

  // Guarda alterações da reserva
  async function saveEdit(r) {
    if (!canEdit) return;

    setError("");

    const rid = r?.id_Reserva ?? r?.Id_Reserva;
    const inicio = r?.inicio ?? r?.Inicio;
    const idUtil = r?.id_Utilizador ?? r?.Id_Utilizador ?? idUtilizador;

    // Valida fim
    const fimIso = toIsoFromDatetimeLocal(editFimLocal);
    if (!fimIso) {
      setError("Escolhe uma data/hora de fim válida.");
      return;
    }

    // Valida lugar/estado
    const lugarNum = Number(editIdLugar);
    const estadoNum = Number(editIdEstadoReserva);
    if (Number.isNaN(lugarNum) || Number.isNaN(estadoNum)) {
      setError("Seleciona Lugar e Estado válidos.");
      return;
    }

    // Fim deve ser depois do início
    if (inicio && new Date(fimIso) <= new Date(inicio)) {
      setError("O fim tem de ser depois do início.");
      return;
    }

    // Impede sobreposição (exceto a própria reserva)
    const conflito = items.some((x) => {
      const xid = x?.id_Reserva ?? x?.Id_Reserva;
      if (xid === rid) return false;

      const xlugar = Number(x?.id_Lugar ?? x?.Id_Lugar);
      if (xlugar !== lugarNum) return false;

      const xs = x?.inicio ?? x?.Inicio;
      const xe = x?.fim ?? x?.Fim;
      return overlaps(inicio, fimIso, xs, xe);
    });

    if (conflito) {
      setError(
        "Esse lugar já está reservado nesse intervalo. Escolhe outro lugar ou altera o fim."
      );
      return;
    }

    setSavingEdit(true);
    try {
      // Atualização via endpoint PUT do backend
      await api.put(`/Reservas/${rid}`, {
        inicio,
        fim: fimIso,
        id_Lugar: lugarNum,
        id_EstadoReserva: estadoNum,
        id_Utilizador: Number(idUtil),
      });

      // Sai de edição e recarrega lista
      cancelEdit();
      await load();
    } catch (err) {
      const status = err?.response?.status;
      const data = err?.response?.data;
      setError(
        `Erro ao guardar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    } finally {
      setSavingEdit(false);
    }
  }

  // Renderização principal
  return (
    <div className="container">
      <h1>Reservas</h1>

      {/* Formulário de criação */}
      {canCreate && (
        <form className="card form" onSubmit={create}>
          <h3>Criar reserva</h3>

          {/* Escolha do lugar via datalist */}
          <label>Lugar</label>
          <input
            list="lugaresList"
            value={lugarSearch}
            onChange={(e) => {
              const v = e.target.value;
              setLugarSearch(v);

              // Extrai id antes do "|"
              const maybeId = Number(String(v).split("|")[0].trim());
              setIdLugar(!Number.isNaN(maybeId) ? String(maybeId) : "");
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

          {/* Estado da reserva */}
          <label>Estado da Reserva</label>
          <select value={idEstadoReserva} onChange={(e) => setIdEstadoReserva(e.target.value)}>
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

          {/* Fim da reserva */}
          <label>Fim da Reserva</label>
          <input
            type="datetime-local"
            value={fimLocal}
            onChange={(e) => setFimLocal(e.target.value)}
          />
          <small style={{ opacity: 0.7 }}>O início é automático (agora).</small>

          <button type="submit">Criar</button>
        </form>
      )}

      {/* Erro geral */}
      {error && <div className="error">{error}</div>}

      {/* Lista de reservas */}
      <div className="card">
        <h3>Lista</h3>

        <table className="table">
          <thead>
            <tr>
              <th>Id</th>
              <th>Início</th>
              <th>Fim</th>
              <th>Lugar</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {items.map((r) => {
              const rid = r?.id_Reserva ?? r?.Id_Reserva;
              const inicio = r?.inicio ?? r?.Inicio;
              const fim = r?.fim ?? r?.Fim;
              const lugar = Number(r?.id_Lugar ?? r?.Id_Lugar);
              const estado = Number(r?.id_EstadoReserva ?? r?.Id_EstadoReserva);

              // Só Admin entra em edição
              const isEditing = canEdit && editId === rid;

              return (
                <tr key={rid}>
                  <td>{rid}</td>
                  <td>{inicio}</td>

                  {/* Fim (texto ou input em edição) */}
                  <td>
                    {isEditing ? (
                      <input
                        type="datetime-local"
                        value={editFimLocal}
                        onChange={(e) => setEditFimLocal(e.target.value)}
                      />
                    ) : (
                      fim
                    )}
                  </td>

                  {/* Lugar (texto ou input em edição) */}
                  <td>
                    {isEditing ? (
                      <>
                        <input
                          list="lugaresListEdit"
                          value={editLugarSearch}
                          onChange={(e) => {
                            const v = e.target.value;
                            setEditLugarSearch(v);

                            const maybeId = Number(String(v).split("|")[0].trim());
                            setEditIdLugar(!Number.isNaN(maybeId) ? String(maybeId) : "");
                          }}
                          placeholder="Escolhe lugar..."
                        />
                        <datalist id="lugaresListEdit">
                          {lugares.map((l) => {
                            const id = lugarId(l);
                            if (id == null) return null;
                            return <option key={id} value={lugarLabel(l)} />;
                          })}
                        </datalist>
                        <div style={{ fontSize: 12, opacity: 0.7 }}>
                          Id_Lugar: {editIdLugar || "—"}
                        </div>
                      </>
                    ) : (
                      lugaresMap.get(lugar) || lugar
                    )}
                  </td>

                  {/* Estado (texto ou select em edição) */}
                  <td>
                    {isEditing ? (
                      <select
                        value={editIdEstadoReserva}
                        onChange={(e) => setEditIdEstadoReserva(e.target.value)}
                      >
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
                      estadosMap.get(estado) || estado
                    )}
                  </td>

                  {/* Ações */}
                  <td style={{ display: "flex", gap: 8 }}>
                    {/* Apagar (Admin + Funcionário) */}
                    {canDelete && <button onClick={() => del(rid)}>Apagar</button>}

                    {/* Editar (Admin) */}
                    {canEdit && !isEditing && <button onClick={() => startEdit(r)}>Editar</button>}

                    {/* Guardar/Cancelar (Admin em edição) */}
                    {canEdit && isEditing && (
                      <>
                        <button onClick={() => saveEdit(r)} disabled={savingEdit}>
                          {savingEdit ? "A guardar..." : "Guardar"}
                        </button>
                        <button onClick={cancelEdit} type="button" disabled={savingEdit}>
                          Cancelar
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Nota por role */}
        <div style={{ marginTop: 10, opacity: 0.75 }}>
          {isAdmin && "Nota: como Administrador podes criar, apagar e editar reservas."}
          {isFuncionario && "Nota: como Funcionário podes criar e apagar reservas (não podes editar)."}
          {isCliente && "Nota: como Cliente só podes criar reservas."}
        </div>
      </div>
    </div>
  );
}
