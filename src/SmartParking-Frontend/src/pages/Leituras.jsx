import { useEffect, useMemo, useState } from "react";
import { api, getToken, getRoleFromToken } from "../api/api";

// Página de gestão de leituras (Admin / Funcionário)
export default function Leituras() {
  // Token e role do utilizador
  const token = getToken();
  const role = useMemo(() => getRoleFromToken(token), [token]);

  // Permissões (Admin ou Funcionário)
  const isAdmin =
    role === "Administrador" || role === "Admin" || role === "Funcionario";

  // Estados principais
  const [items, setItems] = useState([]);
  const [sensores, setSensores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Estados para criar leitura
  const [sensorSearch, setSensorSearch] = useState("");
  const [idSensor, setIdSensor] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [saving, setSaving] = useState(false);

  // Estados para obter última leitura
  const [latestSensorSearch, setLatestSensorSearch] = useState("");
  const [latestSensorId, setLatestSensorId] = useState("");
  const [latest, setLatest] = useState(null);
  const [latestErr, setLatestErr] = useState("");

  /* =======================
     Helpers
  ======================= */

  // Converte valor para número ou null
  function toNum(v) {
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  // Extrai o primeiro número de uma string
  function extractFirstInt(text) {
    const m = String(text || "").match(/\d+/);
    return m ? Number(m[0]) : null;
  }

  // Obtém o Id do sensor em diferentes formatos
  function sensorId(s) {
    return toNum(s?.Id_Sensor ?? s?.id_Sensor ?? s?.Id ?? s?.id);
  }

  // Gera label amigável para sensores
  function sensorLabel(s) {
    const id = sensorId(s);
    const ident =
      s?.IdentificadorSensor ??
      s?.identificadorSensor ??
      s?.Identificador ??
      s?.identificador ??
      s?.Nome ??
      s?.nome ??
      "";
    return `${id} | ${ident || "Sensor"}`;
  }

  // Helpers de leitura
  function leituraId(x) {
    return x?.id_LeituraSensor ?? x?.Id_LeituraSensor ?? x?.id ?? x?.Id ?? null;
  }

  function leituraData(x) {
    return x?.dataLeitura ?? x?.DataLeitura ?? x?.data ?? x?.Data ?? "-";
  }

  function leituraSensorId(x) {
    return x?.id_Sensor ?? x?.Id_Sensor ?? x?.sensorId ?? x?.SensorId ?? "-";
  }

  function leituraOcupado(x) {
    const v = x?.ocupado ?? x?.Ocupado;
    return typeof v === "boolean" ? (v ? "true" : "false") : String(v ?? "-");
  }

  /* =======================
     Load
  ======================= */

  // Carrega leituras e sensores
  async function load() {
    setLoading(true);
    setErr("");
    try {
      const data = await api.getLeituras();
      setItems(Array.isArray(data) ? data : []);

      if (api.getSensores) {
        const s = await api.getSensores();
        setSensores(Array.isArray(s) ? s : []);
      }
    } catch (e) {
      setErr(
        e?.response?.data?.message ||
          e?.response?.data ||
          e?.message ||
          "Erro ao carregar leituras."
      );
    } finally {
      setLoading(false);
    }
  }

  // Carrega dados ao entrar (se autorizado)
  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  /* =======================
     Create
  ======================= */

  // Criação de nova leitura
  async function handleCreate(e) {
    e.preventDefault();
    setErr("");

    const sid = toNum(idSensor);
    if (sid == null) {
      setErr("Id_Sensor inválido.");
      return;
    }

    setSaving(true);
    try {
      // Payload conforme Swagger
      const payload = {
        id_LeituraSensor: 0,
        dataLeitura: new Date().toISOString(),
        ocupado: !!ocupado,
        id_Sensor: sid,
      };

      await api.createLeitura(payload);
      await load();

      setSensorSearch("");
      setIdSensor("");
      setOcupado(false);
    } catch (e2) {
      const status = e2?.response?.status;
      const data = e2?.response?.data;
      setErr(
        `Erro ao criar (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    } finally {
      setSaving(false);
    }
  }

  /* =======================
     Latest by sensor
  ======================= */

  // Obtém a última leitura por sensor
  async function handleLatest(e) {
    e.preventDefault();
    setLatest(null);
    setLatestErr("");

    const sid = toNum(latestSensorId);
    if (sid == null) {
      setLatestErr("Id_Sensor inválido.");
      return;
    }

    try {
      const data = await api.getLatestLeituraBySensor(sid);
      setLatest(data);
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;
      setLatestErr(
        `Erro ao obter (${status ?? "?"}): ${
          typeof data === "string" ? data : JSON.stringify(data)
        }`
      );
    }
  }

  // Utilizador não autenticado
  if (!token) {
    return (
      <div style={{ padding: 16 }}>
        <h2>Leituras</h2>
        <div>Tens de fazer login.</div>
      </div>
    );
  }

  // Utilizador sem permissões
  if (!isAdmin) {
    return (
      <div style={{ padding: 16 }}>
        <h2>Leituras</h2>
        <div>Sem permissões. Esta página é só para Administrador.</div>
      </div>
    );
  }

  // Renderização principal
  return (
    <div style={{ padding: 16 }}>
      <h1 style={{ marginBottom: 12 }}>Leituras (Admin)</h1>

      {/* Criar leitura */}
      <div style={box}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Criar leitura</div>

        <form onSubmit={handleCreate} style={{ display: "grid", gap: 10 }}>
          <input
            list="sensoresList"
            value={sensorSearch}
            onChange={(e) => {
              const v = e.target.value;
              setSensorSearch(v);

              const maybeId = extractFirstInt(v);
              setIdSensor(maybeId != null ? String(maybeId) : "");
            }}
            placeholder="Sensor (ex: 1) ou escolhe na lista"
          />

          <datalist id="sensoresList">
            {sensores.map((s) => {
              const id = sensorId(s);
              if (id == null) return null;
              return <option key={id} value={sensorLabel(s)} />;
            })}
          </datalist>

          <small style={{ opacity: 0.7 }}>
            Id_Sensor: {idSensor || "—"}
          </small>

          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="checkbox"
              checked={ocupado}
              onChange={(e) => setOcupado(e.target.checked)}
            />
            Ocupado
          </label>

          <button type="submit" disabled={saving}>
            {saving ? "A criar..." : "Criar"}
          </button>
        </form>

        {err && (
          <div style={{ marginTop: 10, color: "#ff8080" }}>
            {String(err)}
          </div>
        )}
      </div>

      {/* Última leitura */}
      <div style={box}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>
          Última leitura por Sensor
        </div>

        <form onSubmit={handleLatest} style={{ display: "flex", gap: 10 }}>
          <input
            list="sensoresList2"
            value={latestSensorSearch}
            onChange={(e) => {
              const v = e.target.value;
              setLatestSensorSearch(v);

              const maybeId = extractFirstInt(v);
              setLatestSensorId(maybeId != null ? String(maybeId) : "");
            }}
            placeholder="Sensor (Id_Sensor)"
            style={{ flex: 1 }}
          />

          <datalist id="sensoresList2">
            {sensores.map((s) => {
              const id = sensorId(s);
              if (id == null) return null;
              return <option key={id} value={sensorLabel(s)} />;
            })}
          </datalist>

          <button type="submit">Obter</button>
        </form>

        <small style={{ opacity: 0.7 }}>
          Id_Sensor: {latestSensorId || "—"}
        </small>

        {latestErr && (
          <div style={{ marginTop: 10, color: "#ff8080" }}>
            {String(latestErr)}
          </div>
        )}

        {latest && (
          <pre style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>
            {JSON.stringify(latest, null, 2)}
          </pre>
        )}
      </div>

      {/* Lista de leituras */}
      <div style={box}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Lista</div>

        {loading ? (
          <div>A carregar...</div>
        ) : items.length === 0 ? (
          <div>Sem leituras.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", opacity: 0.9 }}>
                <th>Id</th>
                <th>Data</th>
                <th>SensorId</th>
                <th>Ocupado</th>
              </tr>
            </thead>
            <tbody>
              {items.map((x, idx) => {
                const id = leituraId(x);
                return (
                  <tr key={id ?? idx}>
                    <td>{id ?? "-"}</td>
                    <td>{leituraData(x)}</td>
                    <td>{leituraSensorId(x)}</td>
                    <td>{leituraOcupado(x)}</td>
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

// Estilo base dos blocos
const box = {
  padding: 12,
  borderRadius: 10,
  background: "rgba(255,255,255,0.06)",
  marginBottom: 16,
};
