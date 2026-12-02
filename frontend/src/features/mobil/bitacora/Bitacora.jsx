import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldAlert,
  LogIn,
  LogOut,
  AlertTriangle,
  Info,
  CheckCircle,
  Search,
  RefreshCw,
  Cpu,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { useApi } from "../../../shared/hooks/useApi";
import "./Bitacora.css";

const PAGE_SIZE = 10;

// ── Tipos de evento ────────────────────────────────────────────────────────────
const EVENT_TYPES = {
  error: { label: "Error", icon: AlertTriangle, cls: "evt-error" },
  login: { label: "Inicio sesión", icon: LogIn, cls: "evt-login" },
  logout: { label: "Cierre sesión", icon: LogOut, cls: "evt-logout" },
  warning: { label: "Advertencia", icon: ShieldAlert, cls: "evt-warning" },
  info: { label: "Info", icon: Info, cls: "evt-info" },
  success: { label: "Éxito", icon: CheckCircle, cls: "evt-success" },
};

const INITIAL_COUNTS = {
  error: 0,
  login: 0,
  logout: 0,
  warning: 0,
  info: 0,
  success: 0,
};

// ponytail: client-side filter assumes backend /mobil/bitacora cap (200); move to ?origin=sistema&page= if backend paginates
const isSystemLog = (log) => (log.user || "").trim().toLowerCase() === "sistema";

// ── Fila de log con trazabilidad completa ──────────────────────────────────────
function LogRow({ type, message, purpose, result, target, ip, user, component, time }) {
  const { label, icon: Icon, cls } = EVENT_TYPES[type] ?? EVENT_TYPES.info;

  return (
    <div className={`bit-log-row ${cls}`}>
      <span className="bit-log-icon-wrap">
        <Icon size={15} />
      </span>

      <div className="bit-log-body">
        {/* QUÉ */}
        <span className="bit-log-message">{message}</span>

        {/* PARA QUÉ y RESULTADO */}
        {(purpose || result) && (
          <div className="bit-log-trace">
            {purpose && (
              <span className="bit-trace-item">
                <strong>Para qué:</strong> {purpose}
              </span>
            )}
            {result && (
              <span className="bit-trace-item">
                <strong>Resultado:</strong> {result}
              </span>
            )}
          </div>
        )}

        {/* QUIÉN · MÓDULO · OBJETIVO/IP */}
        <span className="bit-log-meta">
          {user && (
            <>
              <strong>Quién:</strong> {user} ·{" "}
            </>
          )}
          {component && (
            <>
              <strong>Módulo:</strong>{" "}
              <span className="bit-log-component">{component}</span>
            </>
          )}
          {target && <> · <strong>Objetivo:</strong> {target}</>}
          {ip && <> · <strong>IP:</strong> {ip}</>}
        </span>
      </div>

      <div className="bit-log-right">
        <span className="bit-log-badge">{label}</span>
        <span className="bit-log-time">{time}</span>
      </div>
    </div>
  );
}

// ── Componente principal ───────────────────────────────────────────────────────
export default function Bitacora() {
  const { fetchConAuth } = useApi();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("Todos");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    try {
      const res = await fetchConAuth("/mobil/bitacora");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Error cargando bitácora:", err);
    } finally {
      setLoading(false);
    }
  }, [fetchConAuth]);

  useEffect(() => {
    loadLogs();
    const timer = setInterval(loadLogs, 15000);
    return () => clearInterval(timer);
  }, [loadLogs]);

  const { userLogs, systemLogs, counts } = useMemo(() => {
    const users = [];
    const system = [];
    const nextCounts = { ...INITIAL_COUNTS };

    for (const log of logs) {
      if (isSystemLog(log)) {
        system.push(log);
      } else {
        users.push(log);
        if (log.type in nextCounts) nextCounts[log.type] += 1;
      }
    }
    return { userLogs: users, systemLogs: system, counts: nextCounts };
  }, [logs]);

  const query = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    const base = activeFilter === "sistema" ? systemLogs : userLogs;
    return base.filter((l) => {
      if (activeFilter !== "Todos" && activeFilter !== "sistema" && l.type !== activeFilter) {
        return false;
      }
      if (query) {
        const hay = `${l.message || ""} ${l.purpose || ""} ${l.result || ""} ${l.target || ""} ${l.user || ""} ${l.component || ""} ${l.ip || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [activeFilter, userLogs, systemLogs, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const selectFilter = (next) => {
    setActiveFilter(next);
    setPage(1);
  };

  const goToPage = (nextPage) => {
    setPage(Math.max(1, Math.min(totalPages, nextPage)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showSkeletons = loading && logs.length === 0;

  return (
    <div className="bit-root">
      <header className="mobil-header">
        <div className="mobil-header-top">
          <div className="mobil-header-tag">
            <ShieldAlert size={13} /> Módulo 4 · Auditoría
          </div>
          <div className="mobil-header-actions">
            <span className="bit-live-badge" style={{ border: "none", padding: "0 .5rem" }}>
              <span className="bit-live-dot" /> En vivo
            </span>
            <button
              type="button"
              className={`mobil-refresh-btn ${loading ? "is-loading" : ""}`}
              onClick={loadLogs}
              disabled={loading}
              title="Actualizar ahora"
            >
              <RefreshCw size={14} />
              <span className="mobil-refresh-label">Actualizar</span>
            </button>
          </div>
        </div>
        <h1 className="mobil-title">Bitácora y Seguridad</h1>
        <p className="mobil-subtitle">
          Trazabilidad de eventos del servidor, acciones y accesos de administradores
        </p>
      </header>

      {/* Resumen en grid simétrico */}
      <div className="bit-summary-row">
        {showSkeletons ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bit-summary-chip" style={{ pointerEvents: "none" }}>
              <div className="skel" style={{ width: 64, height: 14 }} />
              <div className="skel" style={{ width: 24, height: 18, borderRadius: 999 }} />
            </div>
          ))
        ) : (
          <>
            <button
              type="button"
              className={`bit-summary-chip evt-all ${activeFilter === "Todos" ? "selected" : ""}`}
              onClick={() => selectFilter("Todos")}
            >
              <span className="bit-chip-left">
                <Info size={14} />
                <span>Todos</span>
              </span>
              <span className="bit-chip-count">{userLogs.length}</span>
            </button>
            {Object.entries(EVENT_TYPES).map(([key, { label, icon: Icon, cls }]) => (
              <button
                type="button"
                key={key}
                className={`bit-summary-chip ${cls} ${activeFilter === key ? "selected" : ""}`}
                onClick={() => selectFilter(activeFilter === key ? "Todos" : key)}
              >
                <span className="bit-chip-left">
                  <Icon size={14} />
                  <span>{label}</span>
                </span>
                <span className="bit-chip-count">{counts[key] ?? 0}</span>
              </button>
            ))}
            <button
              type="button"
              className={`bit-summary-chip evt-system ${activeFilter === "sistema" ? "selected" : ""}`}
              onClick={() => selectFilter(activeFilter === "sistema" ? "Todos" : "sistema")}
              title="Eventos automatizados de sistema (ocultos en la vista principal)"
            >
              <span className="bit-chip-left">
                <Cpu size={14} />
                <span>Sistema</span>
              </span>
              <span className="bit-chip-count">{systemLogs.length}</span>
            </button>
          </>
        )}
      </div>

      {/* Toolbar */}
      <div className="bit-toolbar">
        <div className="bit-search">
          <Search size={15} />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar (acción, propósito, resultado, usuario, módulo)…"
          />
          {search && (
            <button
              type="button"
              className="bit-search-clear"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label="Limpiar búsqueda"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Logs */}
      <div className="bit-logs-list">
        {showSkeletons ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bit-log-row">
              <div className="skel" style={{ width: 32, height: 32, borderRadius: 8 }} />
              <div className="bit-log-body" style={{ gap: 6 }}>
                <div className="skel" style={{ width: "75%", height: 14 }} />
                <div className="skel" style={{ width: "45%", height: 11 }} />
              </div>
              <div className="bit-log-right">
                <div className="skel" style={{ width: 68, height: 20, borderRadius: 999 }} />
                <div className="skel" style={{ width: 72, height: 12 }} />
              </div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="bit-empty">No hay eventos que coincidan con los filtros.</div>
        ) : (
          paginated.map((log) => <LogRow key={log.id} {...log} />)
        )}
      </div>

      {!showSkeletons && filtered.length > PAGE_SIZE && (
        <nav className="bit-pagination" aria-label="Paginación de bitácora">
          <button
            type="button"
            className="bit-page-btn"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
          >
            <ChevronLeft size={16} />
            <span>Anterior</span>
          </button>

          <span className="bit-page-info">
            Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong> · {filtered.length} registros
          </span>

          <button
            type="button"
            className="bit-page-btn"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
          >
            <span>Siguiente</span>
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}