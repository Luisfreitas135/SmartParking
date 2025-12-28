import axios from "axios";

// Instância base do Axios com a baseURL da API

  const baseURL = import.meta.env.VITE_API_BASE_URL;


// ======================
// GESTÃO DO TOKEN (localStorage)
// ======================

// Guarda o token JWT no localStorage
export function setToken(token) {
  localStorage.setItem("token", token);
}

// Obtém o token JWT do localStorage
export function getToken() {
  return localStorage.getItem("token");
}

// Remove o token JWT do localStorage
export function clearToken() {
  localStorage.removeItem("token");
}

// ======================
// HELPERS JWT (parse / role / user)
// ======================

// Faz o parse do payload do JWT
export function parseJwt(token) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// Obtém a role do utilizador a partir do token
export function getRoleFromToken(tokenParam) {
  const token = tokenParam || getToken();
  if (!token) return null;

  const payload = parseJwt(token);
  if (!payload) return null;

  return (
    payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
    payload["role"] ||
    null
  );
}

// Obtém informação básica do utilizador a partir do token
export function getUser(tokenParam) {
  const token = tokenParam || getToken();
  if (!token) return null;

  const payload = parseJwt(token);
  if (!payload) return null;

  return {
    role: getRoleFromToken(token),
    raw: payload,
  };
}

// Verifica se o utilizador é Administrador
export function isAdmin() {
  const role = getRoleFromToken();
  return role === "Administrador" || role === "Admin";
}

// ======================
// INTERCEPTOR JWT
// ======================

// Adiciona automaticamente o token JWT ao header Authorization
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ======================
// AUTENTICAÇÃO
// ======================

// Login do utilizador
api.login = async ({ email, password }) => {
  const res = await api.post("/Auth/login", { email, password });
  return res.data;
};

// Registo de utilizador
api.register = async ({ nome, email, password }) => {
  const res = await api.post("/Auth/register", { nome, email, password });
  return res.data;
};

// ======================
// PARQUES
// ======================

// Obtém todos os parques
api.getParques = async () => (await api.get("/Parques")).data;

// Obtém parque por ID
api.getParqueById = async (id) => (await api.get(`/Parques/${id}`)).data;

// Cria um novo parque
api.createParque = async (payload) =>
  (await api.post("/Parques", payload)).data;

// Atualiza um parque
api.updateParque = async (id, payload) =>
  (await api.put(`/Parques/${id}`, payload)).data;

// Remove um parque
api.deleteParque = async (id) =>
  (await api.delete(`/Parques/${id}`)).data;

// Obtém meteorologia associada a um parque
api.getParqueWeather = (id) =>
  api.get(`/Parques/${id}/weather`).then((r) => r.data);

// ======================
// RESERVAS
// ======================

// Obtém todas as reservas
api.getReservas = async () => (await api.get("/Reservas")).data;

// Obtém reserva por ID
api.getReservaById = async (id) =>
  (await api.get(`/Reservas/${id}`)).data;

// Cria uma reserva
api.createReserva = async (payload) =>
  (await api.post("/Reservas", payload)).data;

// Atualiza uma reserva
api.updateReserva = async (id, payload) =>
  (await api.put(`/Reservas/${id}`, payload)).data;

// Remove uma reserva
api.deleteReserva = async (id) =>
  (await api.delete(`/Reservas/${id}`)).data;

// ======================
// SENSORES
// ======================

// Obtém todos os sensores
api.getSensores = async () => (await api.get("/Sensores")).data;

// Obtém sensor por ID
api.getSensorById = async (id) =>
  (await api.get(`/Sensores/${id}`)).data;

// Cria um sensor
api.createSensor = async (payload) =>
  (await api.post("/Sensores", payload)).data;

// Atualiza um sensor
api.updateSensor = async (id, payload) =>
  (await api.put(`/Sensores/${id}`, payload)).data;

// Remove um sensor
api.deleteSensor = async (id) =>
  (await api.delete(`/Sensores/${id}`)).data;

// ======================
// LUGARES
// ======================

// Obtém todos os lugares
api.getLugares = async () => (await api.get("/Lugares")).data;

// Obtém lugar por ID
api.getLugarById = async (id) =>
  (await api.get(`/Lugares/${id}`)).data;

// Cria um lugar
api.createLugar = async (payload) =>
  (await api.post("/Lugares", payload)).data;

// Atualiza um lugar
api.updateLugar = async (id, payload) =>
  (await api.put(`/Lugares/${id}`, payload)).data;

// Remove um lugar
api.deleteLugar = async (id) =>
  (await api.delete(`/Lugares/${id}`)).data;

// ======================
// TIPOS / ESTADOS
// ======================

// Obtém tipos de lugar
api.getTiposLugar = async () => (await api.get("/Tipos/tipo-lugar")).data;

// Obtém tipos de sensor
api.getTiposSensor = async () => (await api.get("/Tipos/tipo-sensor")).data;

// Obtém estados de sensor
api.getEstadosSensor = async () =>
  (await api.get("/Tipos/estado-sensor")).data;

// Obtém estados de reserva
api.getEstadosReserva = async () =>
  (await api.get("/Tipos/estado-reserva")).data;

// ======================
// UTILIZADORES
// ======================

// Obtém todos os utilizadores
api.getUtilizadores = async () => (await api.get("/Utilizadores")).data;

// Obtém utilizador por ID
api.getUtilizadorById = async (id) =>
  (await api.get(`/Utilizadores/${id}`)).data;

// Atualiza o cargo de um utilizador
api.setCargoUtilizador = async (id, cargoId) => {
  const safeId = encodeURIComponent(String(id));
  const safeCargoId = Number(cargoId);
  const res = await api.put(
    `/Utilizadores/${safeId}/cargo/${safeCargoId}`
  );
  return res.data;
};

// ======================
// LEITURAS
// ======================

// Obtém todas as leituras
api.getLeituras = () =>
  api.get("/Leituras").then((r) => r.data);

// Cria uma nova leitura
api.createLeitura = (payload) =>
  api.post("/Leituras", payload).then((r) => r.data);

// Obtém a última leitura de um sensor
api.getLatestLeituraBySensor = (sensorId) =>
  api.get(`/Leituras/latest/${sensorId}`).then((r) => r.data);

// ======================
// CARGOS
// ======================

// Obtém todos os cargos
api.getCargos = async () => (await api.get("/Cargos")).data;
