import { useEffect, useState } from "react";
import { api } from "../api/api";

/**
 * pickId(obj)
 * - Extrai o ID independentemente do naming (camelCase/PascalCase/variações).
 * - Suporta as coleções usadas nesta página: Cargos, TiposLugar, TiposSensor,
 *   EstadosSensor e EstadosReserva.
 */
function pickId(obj) {
  return (
    obj?.id ??
    obj?.Id ??
    obj?.id_Cargo ??
    obj?.id_TipoLugar ??
    obj?.id_TipoSensor ??
    obj?.id_EstadoSensor ??
    obj?.id_EstadoReserva ??
    obj?.Id_Cargo ??
    obj?.Id_TipoLugar ??
    obj?.Id_TipoSensor ??
    obj?.Id_EstadoSensor ??
    obj?.Id_EstadoReserva ??
    ""
  );
}

/**
 * pickDesc(obj)
 * - Extrai a descrição/nome do registo com fallback entre chaves comuns.
 */
function pickDesc(obj) {
  return obj?.descricao ?? obj?.Descricao ?? obj?.name ?? obj?.Nome ?? "";
}

/**
 * CardTable
 * - Componente reutilizável para mostrar uma lista (Id + Descrição) dentro de um card.
 * - Mostra "Sem dados" quando a lista vem vazia.
 */
function CardTable({ title, rows }) {
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>{title}</h3>

      <table className="table">
        <thead>
          <tr>
            <th style={{ width: 80 }}>Id</th>
            <th>Descrição</th>
          </tr>
        </thead>

        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={2} style={{ opacity: 0.7 }}>
                Sem dados
              </td>
            </tr>
          ) : (
            rows.map((r, idx) => (
              <tr key={pickId(r) || idx}>
                <td>{pickId(r)}</td>
                <td>{pickDesc(r)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/**
 * TiposEstados
 * - Página de consulta de tabelas "simples" (tipos/estados/cargos).
 * - Carrega tudo no mount via endpoints do backend:
 *   /Cargos, /Tipos/tipo-lugar, /Tipos/tipo-sensor, /Tipos/estado-sensor, /Tipos/estado-reserva
 */
export default function TiposEstados() {
  // Listas
  const [cargos, setCargos] = useState([]);
  const [tiposLugar, setTiposLugar] = useState([]);
  const [tiposSensor, setTiposSensor] = useState([]);
  const [estadosSensor, setEstadosSensor] = useState([]);
  const [estadosReserva, setEstadosReserva] = useState([]);

  // Erro
  const [error, setError] = useState("");

  // Load inicial
  useEffect(() => {
    (async () => {
      try {
        setError("");

        // Cargos é opcional (depende se existe endpoint no api.js)
        const c = api.getCargos ? await api.getCargos() : [];

        // Tipos/Estados (endpoints existentes no api.js)
        const tl = await api.getTiposLugar();
        const ts = await api.getTiposSensor();
        const es = await api.getEstadosSensor();
        const er = await api.getEstadosReserva();

        // Normalização: garantir arrays
        setCargos(c || []);
        setTiposLugar(tl || []);
        setTiposSensor(ts || []);
        setEstadosSensor(es || []);
        setEstadosReserva(er || []);
      } catch (e) {
        setError(e?.message || "Erro ao carregar tipos/estados.");
      }
    })();
  }, []);

  return (
    <div className="container">
      <h2>Tipos & Estados</h2>

      {/* Mensagem de erro */}
      {error && <div className="alert">{error}</div>}

      {/* Tabelas */}
      <CardTable title="Cargos" rows={cargos} />
      <CardTable title="Tipos de Lugar" rows={tiposLugar} />
      <CardTable title="Tipos de Sensor" rows={tiposSensor} />
      <CardTable title="Estados de Sensor" rows={estadosSensor} />
      <CardTable title="Estados de Reserva" rows={estadosReserva} />
    </div>
  );
}
