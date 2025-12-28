// Obtém o token JWT armazenado no localStorage
export function getToken() {
  return localStorage.getItem("token");
}

// Faz o parse do payload do token JWT
export function parseJwt(token) {
  try {
    // Extrai a parte payload do JWT
    const base64Url = token.split(".")[1];

    // Normaliza Base64URL para Base64
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");

    // Decodifica o payload para JSON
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

// Obtém a role do utilizador a partir do token JWT
export function getRoleFromToken() {
  const token = getToken();
  if (!token) return null;

  const payload = parseJwt(token);
  if (!payload) return null;

  // Claim típico emitido pelo .NET
  return (
    payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
    payload["role"] ||
    null
  );
}

// Verifica se o utilizador autenticado é Administrador
export function isAdmin() {
  return getRoleFromToken() === "Administrador";
}
