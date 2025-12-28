// src/pages/Parques.jsx
import { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../api/api";

// Página de gestão de Parques (CRUD + Weather)
export default function Parques() {
  // Utilizador atual (lido do token)
  const user = getUser();

  // Permissão: apenas Admin pode criar/apagar parques
  const isAdmin = useMemo(() => user?.role === "Administrador", [user]);

  // Lista de parques
  const [items, setItems] = useState([]);

  // Estados do formulário de criação
  const [nome, setNome] = useState("");
  const [morada, setMorada] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [capacidade, setCapacidade] = useState(0);

  // Weather cache por parque: { [id]: {loading,error,data} }
  const [weatherByPark, setWeatherByPark] = useState({});

  // Mensagem de erro geral
  const [error, setError] = useState("");

  /* =======================
     Helpers Parques
  ======================= */

  // Normaliza o ID do parque (suporta diferentes nomes de propriedade)
  function parkId(p) {
    return p?.Id_Parque ?? p?.id_parque ?? p?.id_Parque ?? p?.Id ?? p?.id ?? null;
  }

  // Normaliza nome
  function parkNome(p) {
    return p?.Nome ?? p?.nome ?? "";
  }

  // Normaliza morada
  function parkMorada(p) {
    return p?.Morada ?? p?.morada ?? "";
  }

  // Normaliza latitude
  function parkLat(p) {
    return p?.Latitude ?? p?.latitude ?? null;
  }

  // Normaliza longitude
  function parkLon(p) {
    return p?.Longitude ?? p?.longitude ?? null;
  }

  // Normaliza capacidade
  function parkCap(p) {
    return p?.Capacidade ?? p?.capacidade ?? 0;
  }

  // Converte string decimal (aceita vírgula) para número ou null
  function parseDecimal(value) {
    const s = String(value ?? "").trim();
    if (!s) return null;
    const normalized = s.replace(",", ".");
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  }

  /* =======================
     Helpers Weather
  ======================= */

  // Converte para número (aceita string com vírgula) ou null
  function toNumber(v) {
    if (v == null) return null;
    if (typeof v === "number" && Number.isFinite(v)) return v;

    const s = String(v).trim().replace(",", ".");
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  // Extrai temperatura em ºC de diferentes formatos de resposta
  function extractTempC(obj) {
    if (!obj || typeof obj !== "object") return null;

    // Tenta várias keys possíveis
    const raw =
      obj.temperaturaC ??
      obj.TemperaturaC ??
      obj.sensacao ??
      obj.Sensacao ??
      obj.tempC ??
      obj.temp ??
      obj.temperature ??
      obj.main?.temp ??
      null;

    let t = toNumber(raw);
    if (t == null) return null;

    // Fallback Kelvin -> Celsius
    if (t > 80) t = t - 273.15;

    return t;
  }

  /* =======================
     Load Parques
  ======================= */

  // Carrega lista de parques
  async function load() {
    setError("");
    try {
      const data = await api.getParques();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          e?.response?.data ||
          e?.message ||
          "Erro a carregar parques."
      );
    }
  }

  // Carregamento inicial
  useEffect(() => {
    load();
  }, []);

  /* =======================
     Create / Delete
  ======================= */

  // Criação de parque (apenas Admin)
  async function create(e) {
    e.preventDefault();
    if (!isAdmin) return;

    setError("");

    const lat = parseDecimal(latitude);
    const lon = parseDecimal(longitude);

    try {
      await api.createParque({
        nome,
        morada,
        capacidade: Number(capacidade),
        latitude: lat,
        longitude: lon,
      });

      // Limpa o formulário
      setNome("");
      setMorada("");
      setLatitude("");
      setLongitude("");
      setCapacidade(0);

      // Recarrega lista
      await load();
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          e?.response?.data ||
          e?.message ||
          "Erro a criar parque."
      );
    }
  }

  // Apagar parque (apenas Admin)
  async function del(id) {
    if (!isAdmin) return;
    if (!confirm("Apagar parque?")) return;

    setError("");
    try {
      await api.deleteParque(id);
      await load();
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          e?.response?.data ||
          e?.message ||
          "Erro a apagar parque."
      );
    }
  }

  /* =======================
     Load Weather
  ======================= */

  // Carrega weather para um parque (usa cache e evita chamadas repetidas)
  async function loadWeatherForPark(park) {
    const id = parkId(park);
    if (!id) return;

    // Evita pedir várias vezes
    if (weatherByPark[id]?.loading || weatherByPark[id]?.data) return;

    const lat = parkLat(park);
    const lon = parkLon(park);

    // Sem coordenadas não chama API externa
    if (lat == null || lon == null) {
      setWeatherByPark((prev) => ({
        ...prev,
        [id]: { loading: false, error: "Sem latitude/longitude", data: null },
      }));
      return;
    }

    // Marca como loading
    setWeatherByPark((prev) => ({
      ...prev,
      [id]: { loading: true, error: "", data: null },
    }));

    try {
      // Pedido weather ao backend
      const wResp = await api.getParqueWeather(id);

      // Garante que fica com JSON real
      const w = wResp?.data ?? wResp;

      setWeatherByPark((prev) => ({
        ...prev,
        [id]: { loading: false, error: "", data: w },
      }));
    } catch (e) {
      const status = e?.response?.status;
      const data = e?.response?.data;

      setWeatherByPark((prev) => ({
        ...prev,
        [id]: {
          loading: false,
          error: `Erro Weather (${status ?? "?"})`,
          data: null,
          _raw: typeof data === "string" ? data : JSON.stringify(data),
        },
      }));
    }
  }

  // Sempre que a lista de parques muda, tenta carregar weather de cada um
  useEffect(() => {
    items.forEach((p) => loadWeatherForPark(p));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  // Renderiza caixa de weather por parque
  function renderWeather(parkIdValue) {
    const entry = weatherByPark[parkIdValue];
    if (!entry) return <span style={{ opacity: 0.8 }}>—</span>;
    if (entry.loading) return <span style={{ opacity: 0.8 }}>A carregar…</span>;
    if (entry.error) return <span className="muted">{entry.error}</span>;
    if (!entry.data) return <span style={{ opacity: 0.8 }}>—</span>;

    // Se vier embrulhado em .data
    const d = entry.data?.data ?? entry.data ?? {};

    // Temperatura
    const tempC = extractTempC(d);

    // Descrição
    const desc =
      d?.descricao ??
      d?.Descricao ??
      d?.description ??
      d?.weather?.[0]?.description ??
      null;

    // Humidade
    const hum =
      d?.humidade ??
      d?.Humidade ??
      d?.humidity ??
      d?.main?.humidity ??
      null;

    return (
      <div className="weatherBox">
        <div>
          <b>Temp:</b> {tempC != null ? `${Math.round(tempC)}°C` : "—"}
        </div>
        <div>
          <b>Desc:</b> {desc || "—"}
        </div>
        <div>
          <b>Hum:</b> {hum != null ? `${hum}%` : "—"}
        </div>
      </div>
    );
  }

  // Renderização principal
  return (
    <div className="container">
      <h1>Parques</h1>

      {/* Formulário (apenas Admin) */}
      {isAdmin && (
        <form className="card form" onSubmit={create}>
          <h3>Criar parque (Só Admin)</h3>

          <label>Nome</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)} />

          <label>Morada</label>
          <input value={morada} onChange={(e) => setMorada(e.target.value)} />

          <label>Latitude</label>
          <input
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="41.545000"
          />

          <label>Longitude</label>
          <input
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="-8.426500"
          />

          <label>Capacidade</label>
          <input
            value={capacidade}
            onChange={(e) => setCapacidade(e.target.value)}
            type="number"
          />

          <button type="submit">Criar</button>
        </form>
      )}

      {/* Aviso para não-admin */}
      {!isAdmin && (
        <div className="card" style={{ opacity: 0.85 }}>
          Inicia sessão como <b>Administrador</b> para criar/apagar parques.
        </div>
      )}

      {/* Erro geral */}
      {error && <div className="error">{error}</div>}

      {/* Lista de parques */}
      <div className="card">
        <h3>Lista</h3>

        <table className="table">
          <thead>
            <tr>
              <th>Id</th>
              <th>Nome</th>
              <th>Morada</th>
              <th>Lat</th>
              <th>Lon</th>
              <th>Capacidade</th>
              <th>Weather</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {items.map((p, idx) => {
              const id = parkId(p) ?? idx;
              const realId = parkId(p);

              return (
                <tr key={id}>
                  <td>{realId ?? "—"}</td>
                  <td>{parkNome(p)}</td>
                  <td>{parkMorada(p)}</td>
                  <td>{parkLat(p) ?? "—"}</td>
                  <td>{parkLon(p) ?? "—"}</td>
                  <td>{parkCap(p)}</td>
                  <td>{realId ? renderWeather(realId) : "—"}</td>
                  <td>
                    {/* Botão apagar (apenas Admin) */}
                    {isAdmin && realId && (
                      <button onClick={() => del(realId)}>Apagar</button>
                    )}
                  </td>
                </tr>
              );
            })}

            {/* Estado vazio */}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} style={{ opacity: 0.75 }}>
                  Sem parques.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
