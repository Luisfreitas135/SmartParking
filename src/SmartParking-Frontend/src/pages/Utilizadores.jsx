import { useEffect, useMemo, useState } from "react";
import { api, getToken, getRoleFromToken } from "../api/api";

export default function Utilizadores() {
  // =========================
  // Auth / Role
  // =========================
  const token = getToken();
  const role = useMemo(() => getRoleFromToken(token), [token]);
  const isAdmin = role === "Administrador" || role === "Admin";

  // =========================
  // State
  // =========================
  const [users, setUsers] = useState([]);
  const [cargos, setCargos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // seleção de cargo por utilizador (key = Id_Utilizador)
  const [cargoSel, setCargoSel] = useState({});
  const [savingId, setSavingId] = useState(null);

  // =========================
  // Helpers (Cargos) - backend: Id_Cargo, Descricao
  // =========================
  function getCargoId(c) {
    const v =
      c?.Id_Cargo ??
      c?.id_Cargo ??
      c?.id_cargo ??
      c?.IdCargo ??
      c?.idCargo ??
      c?.cargoId ??
      c?.CargoId ??
      c?.id ??
      c?.Id;

    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  function getCargoLabel(c) {
    return String(
      c?.Descricao ??
        c?.descricao ??
        c?.Nome ??
        c?.nome ??
        c?.Designacao ??
        c?.designacao ??
        (getCargoId(c) !== null ? `Cargo #${getCargoId(c)}` : "Cargo")
    );
  }

  // =========================
  // Helpers (Users) - backend: Id_Utilizador, Nome, Email, Id_Cargo, Cargo
  // =========================
  function getUserId(u) {
    const v =
      u?.Id_Utilizador ??
      u?.id_Utilizador ??
      u?.id_utilizador ??
      u?.IdUtilizador ??
      u?.idUtilizador ??
      u?.utilizadorId ??
      u?.UtilizadorId ??
      u?.id ??
      u?.Id;

    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  function getUserNome(u) {
    return String(u?.Nome ?? u?.nome ?? "-");
  }

  function getUserEmail(u) {
    return String(u?.Email ?? u?.email ?? "-");
  }

  function getCargoAtual(u) {
    // backend devolve "Cargo" (descricao) e "Id_Cargo"
    return String(u?.Cargo ?? u?.cargo ?? (u?.Id_Cargo ? `Cargo #${u.Id_Cargo}` : "-"));
  }

  // =========================
  // Load
  // =========================
  async function load() {
    setLoading(true);
    setErr("");
    try {
      // carrega utilizadores + cargos em paralelo
      const [u, c] = await Promise.all([api.getUtilizadores(), api.getCargos()]);
      setUsers(Array.isArray(u) ? u : []);
      setCargos(Array.isArray(c) ? c : []);
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;
      setErr(
        `Erro ao carregar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    } finally {
      setLoading(false);
    }
  }

  // só Admin tem acesso a esta página
  useEffect(() => {
    if (isAdmin) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  // =========================
  // Update Cargo (PUT /Utilizadores/{id}/cargo/{cargoId})
  // =========================
  async function atribuirCargo(userId) {
    const cargoIdRaw = cargoSel[userId];
    const cargoId = Number(cargoIdRaw);

    // validações básicas
    if (userId === null || userId === undefined) {
      setErr("Não consegui obter Id_Utilizador.");
      return;
    }
    if (!cargoIdRaw || Number.isNaN(cargoId)) {
      setErr("Seleciona um cargo válido primeiro.");
      return;
    }

    setSavingId(userId);
    setErr("");

    try {
      // endpoint igual ao controller do backend
      await api.put(`/Utilizadores/${userId}/cargo/${cargoId}`);
      await load();
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;
      setErr(
        `Erro ao guardar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    } finally {
      setSavingId(null);
    }
  }

  // =========================
  // Guards UI
  // =========================
  if (!token) {
    return (
      <div style={{ padding: 16 }}>
        <h2>Utilizadores</h2>
        <div>Tens de fazer login.</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div style={{ padding: 16 }}>
        <h2>Utilizadores</h2>
        <div>Sem permissões. Esta página é só para Administrador.</div>
      </div>
    );
  }

  // =========================
  // UI
  // =========================
  return (
    <div style={{ padding: 16 }}>
      <h1 style={{ marginBottom: 12 }}>Utilizadores (Admin)</h1>

      {err && <div style={{ marginBottom: 10, color: "#ff8080" }}>{String(err)}</div>}

      <div style={box}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Lista</div>

        {loading ? (
          <div>A carregar...</div>
        ) : users.length === 0 ? (
          <div>Sem utilizadores.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", opacity: 0.9 }}>
                <th>Id_Utilizador</th>
                <th>Nome</th>
                <th>Email</th>
                <th>Cargo atual</th>
                <th>Atribuir cargo</th>
              </tr>
            </thead>

            <tbody>
              {users.map((u) => {
                const userId = getUserId(u);

                return (
                  <tr key={userId ?? `${getUserEmail(u)}-${getUserNome(u)}`}>
                    <td>{userId ?? "—"}</td>
                    <td>{getUserNome(u)}</td>
                    <td>{getUserEmail(u)}</td>
                    <td>{getCargoAtual(u)}</td>

                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <select
                          value={cargoSel[userId] ?? ""}
                          onChange={(e) =>
                            setCargoSel((prev) => ({
                              ...prev,
                              [userId]: e.target.value,
                            }))
                          }
                          disabled={userId == null}
                        >
                          <option value="">-- escolher --</option>

                          {cargos
                            .map((c) => {
                              const cid = getCargoId(c);
                              if (cid == null) return null;

                              return (
                                <option key={cid} value={String(cid)}>
                                  {getCargoLabel(c)}
                                </option>
                              );
                            })
                            .filter(Boolean)}
                        </select>

                        <button
                          onClick={() => atribuirCargo(userId)}
                          disabled={userId == null || savingId === userId}
                        >
                          {savingId === userId ? "A guardar..." : "Guardar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const box = {
  padding: 12,
  borderRadius: 10,
  background: "rgba(255,255,255,0.06)",
};
