import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FileText,
  RefreshCw,
  Search,
  Copy,
  Check,
  Download,
  ArrowUpDown,
  Terminal,
  List,
  AlertTriangle,
  Info,
  ShieldAlert,
  FolderOpen,
} from "lucide-react";
import { useApi } from "../../../shared/hooks/useApi";
import "./ArchivoLogs.css";

const LEVEL_META = {
  ERROR: { label: "Error", cls: "lvl-error", icon: AlertTriangle },
  CRITICAL: { label: "Crítico", cls: "lvl-error", icon: AlertTriangle },
  WARNING: { label: "Advertencia", cls: "lvl-warning", icon: ShieldAlert },
  INFO: { label: "Info", cls: "lvl-info", icon: Info },
  DEBUG: { label: "Debug", cls: "lvl-debug", icon: Terminal },
};

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(isoStr) {
  if (!isoStr) return "—";
  try {
    return new Date(isoStr).toLocaleString("es-MX", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return isoStr;
  }
}

export default function ArchivoLogs() {
  const { fetchConAuth } = useApi();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exists, setExists] = useState(true);
  const [emptyMsg, setEmptyMsg] = useState("");
  const [fileInfo, setFileInfo] = useState(null);
  const [availableFiles, setAvailableFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState("");
  const [lines, setLines] = useState([]);
  const [rawContent, setRawContent] = useState("");

  const [levelFilter, setLevelFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);
  const [viewMode, setViewMode] = useState("structured"); // 'structured' | 'raw'
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadLog = useCallback(
    async (fileOverride) => {
      try {
        const target = fileOverride !== undefined ? fileOverride : selectedFile;
        const params = new URLSearchParams({ tail: "1000" });
        if (target) params.set("file", target);

        const res = await fetchConAuth(`/mobil/logs/latest?${params.toString()}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || `Error HTTP ${res.status}`);
        }

        setError(null);
        setExists(Boolean(data.exists));
        setEmptyMsg(data.message || "");
        setFileInfo(data.file || null);
        setAvailableFiles(data.available_files || []);
        setLines(data.lines || []);
        setRawContent(data.content || "");
      } catch (err) {
        console.error("Error leyendo archivo de log:", err);
        setError(err.message || "No se pudo leer el archivo de log del servidor.");
      } finally {
        setLoading(false);
      }
    },
    [fetchConAuth, selectedFile]
  );

  useEffect(() => {
    loadLog();
  }, [loadLog]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      loadLog();
    }, 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadLog]);

  const counts = useMemo(() => {
    const acc = { ALL: lines.length, INFO: 0, WARNING: 0, ERROR: 0 };
    for (const line of lines) {
      if (line.level === "ERROR" || line.level === "CRITICAL") acc.ERROR += 1;
      else if (line.level === "WARNING") acc.WARNING += 1;
      else acc.INFO += 1;
    }
    return acc;
  }, [lines]);

  const filteredLines = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = lines.filter((line) => {
      if (levelFilter === "ERROR" && line.level !== "ERROR" && line.level !== "CRITICAL") {
        return false;
      }
      if (levelFilter === "WARNING" && line.level !== "WARNING") {
        return false;
      }
      if (levelFilter === "INFO" && line.level !== "INFO" && line.level !== "DEBUG") {
        return false;
      }
      if (q && !(line.raw || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return newestFirst ? [...list].reverse() : list;
  }, [lines, levelFilter, search, newestFirst]);

  const displayedRaw = useMemo(() => {
    if (!filteredLines.length) return "";
    return filteredLines.map((l) => l.raw).join("\n");
  }, [filteredLines]);

  const handleCopy = async () => {
    const textToCopy = displayedRaw || rawContent;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback silencioso si clipboard no está disponible
    }
  };

  const handleDownload = () => {
    const text = rawContent || displayedRaw;
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileInfo?.name || "skinova.log";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e) => {
    const nextFile = e.target.value;
    setSelectedFile(nextFile);
    setLoading(true);
    loadLog(nextFile);
  };

  const showSkeletons = loading && !fileInfo && exists;

  return (
    <div className="logs-root">
      <header className="mobil-header">
        <div className="mobil-header-top">
          <div className="mobil-header-tag">
            <FileText size={13} /> Módulo 6 · Archivo de Log
          </div>
          <div className="mobil-header-actions">
            <button
              type="button"
              className={`logs-live-toggle ${autoRefresh ? "active" : ""}`}
              onClick={() => setAutoRefresh((v) => !v)}
              title="Activar/desactivar recarga automática cada 15s"
            >
              <span className={`logs-live-dot ${autoRefresh ? "on" : ""}`} />
              <span>{autoRefresh ? "Auto 15s" : "Manual"}</span>
            </button>
            <button
              type="button"
              className={`mobil-refresh-btn ${loading ? "is-loading" : ""}`}
              onClick={() => loadLog()}
              disabled={loading}
              title="Actualizar archivo"
            >
              <RefreshCw size={14} />
              <span className="mobil-refresh-label">Actualizar</span>
            </button>
          </div>
        </div>
        <h1 className="mobil-title">Último Archivo de Log</h1>
        <p className="mobil-subtitle">
          Lectura directa del archivo de registro más reciente generado en el servidor
        </p>
      </header>

      {error && (
        <div className="logs-alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="logs-retry-btn" onClick={() => loadLog()}>
            Reintentar
          </button>
        </div>
      )}

      {showSkeletons ? (
        <div className="logs-meta-card">
          <div className="skel" style={{ width: "40%", height: 18, marginBottom: 8 }} />
          <div className="skel" style={{ width: "70%", height: 13 }} />
        </div>
      ) : !exists ? (
        <section className="logs-empty-card">
          <FolderOpen size={36} className="logs-empty-icon" />
          <h2>Sin archivos de log disponibles</h2>
          <p>{emptyMsg || "Aún no se ha generado ningún archivo .log en el backend."}</p>
        </section>
      ) : (
        <>
          {/* Metadatos del archivo */}
          {fileInfo && (
            <section className="logs-meta-card">
              <div className="logs-meta-main">
                <div className="logs-file-badge">
                  <FileText size={18} />
                  <div>
                    <div className="logs-file-name">{fileInfo.name}</div>
                    <div className="logs-file-path">{fileInfo.relative_path}</div>
                  </div>
                </div>

                {availableFiles.length > 1 && (
                  <label className="logs-file-select-wrap">
                    <span>Archivo:</span>
                    <select
                      className="logs-file-select"
                      value={selectedFile || fileInfo.relative_path}
                      onChange={handleFileChange}
                    >
                      {availableFiles.map((f) => (
                        <option key={f.relative_path} value={f.relative_path}>
                          {f.relative_path} ({formatBytes(f.size_bytes)})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="logs-meta-stats">
                <div className="logs-stat-item">
                  <span className="logs-stat-label">Última modificación</span>
                  <span className="logs-stat-val">{formatDate(fileInfo.modified_at)}</span>
                </div>
                <div className="logs-stat-item">
                  <span className="logs-stat-label">Tamaño</span>
                  <span className="logs-stat-val">{formatBytes(fileInfo.size_bytes)}</span>
                </div>
                <div className="logs-stat-item">
                  <span className="logs-stat-label">Líneas</span>
                  <span className="logs-stat-val">
                    {fileInfo.returned_lines}
                    {fileInfo.truncated ? ` / ${fileInfo.total_lines}` : ""}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Filtros de nivel */}
          <div className="logs-summary-row">
            <button
              type="button"
              className={`logs-chip lvl-all ${levelFilter === "ALL" ? "selected" : ""}`}
              onClick={() => setLevelFilter("ALL")}
            >
              <span>Todas</span>
              <span className="logs-chip-count">{counts.ALL}</span>
            </button>
            <button
              type="button"
              className={`logs-chip lvl-info ${levelFilter === "INFO" ? "selected" : ""}`}
              onClick={() => setLevelFilter(levelFilter === "INFO" ? "ALL" : "INFO")}
            >
              <span>Info</span>
              <span className="logs-chip-count">{counts.INFO}</span>
            </button>
            <button
              type="button"
              className={`logs-chip lvl-warning ${levelFilter === "WARNING" ? "selected" : ""}`}
              onClick={() => setLevelFilter(levelFilter === "WARNING" ? "ALL" : "WARNING")}
            >
              <span>Advertencia</span>
              <span className="logs-chip-count">{counts.WARNING}</span>
            </button>
            <button
              type="button"
              className={`logs-chip lvl-error ${levelFilter === "ERROR" ? "selected" : ""}`}
              onClick={() => setLevelFilter(levelFilter === "ERROR" ? "ALL" : "ERROR")}
            >
              <span>Error / Fallo</span>
              <span className="logs-chip-count">{counts.ERROR}</span>
            </button>
          </div>

          {/* Barra de herramientas */}
          <div className="logs-toolbar">
            <div className="logs-search">
              <Search size={15} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar dentro del archivo (módulo, endpoint, HTTP, error…)"
              />
            </div>

            <div className="logs-toolbar-actions">
              <button
                type="button"
                className="logs-action-btn"
                onClick={() => setNewestFirst((v) => !v)}
                title="Cambiar orden cronológico"
              >
                <ArrowUpDown size={14} />
                <span>{newestFirst ? "Recientes primero" : "Orden del archivo"}</span>
              </button>

              <button
                type="button"
                className={`logs-action-btn ${viewMode === "raw" ? "active" : ""}`}
                onClick={() => setViewMode((m) => (m === "structured" ? "raw" : "structured"))}
                title="Alternar entre vista estructurada y texto plano"
              >
                {viewMode === "structured" ? <Terminal size={14} /> : <List size={14} />}
                <span>{viewMode === "structured" ? "Texto plano" : "Estructurada"}</span>
              </button>

              <button
                type="button"
                className="logs-action-btn"
                onClick={handleCopy}
                disabled={!rawContent && !displayedRaw}
                title="Copiar contenido mostrado"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? "Copiado" : "Copiar"}</span>
              </button>

              <button
                type="button"
                className="logs-action-btn"
                onClick={handleDownload}
                disabled={!rawContent && !displayedRaw}
                title="Descargar archivo .log completo"
              >
                <Download size={14} />
                <span>Descargar</span>
              </button>
            </div>
          </div>

          {/* Contenido del log */}
          {filteredLines.length === 0 ? (
            <div className="logs-empty-lines">
              No hay líneas que coincidan con los filtros actuales.
            </div>
          ) : viewMode === "raw" ? (
            <div className="logs-raw-card">
              <pre className="logs-raw-pre">{displayedRaw}</pre>
            </div>
          ) : (
            <div className="logs-list">
              {filteredLines.map((line) => {
                const meta = LEVEL_META[line.level] ?? LEVEL_META.INFO;
                const Icon = meta.icon;
                const isPass = line.raw.includes("RESULTADO=PASS");
                const isFail = line.raw.includes("RESULTADO=FAIL");

                return (
                  <div key={line.line_number} className={`logs-row ${meta.cls}`}>
                    <span className="logs-line-num">#{line.line_number}</span>
                    <span className="logs-icon-wrap">
                      <Icon size={14} />
                    </span>
                    <div className="logs-row-body">
                      <div className="logs-row-msg">{line.message || " "}</div>
                      {line.timestamp && (
                        <span className="logs-row-time">{line.timestamp}</span>
                      )}
                    </div>
                    <div className="logs-row-badges">
                      {isPass && <span className="logs-pill-pass">PASS</span>}
                      {isFail && <span className="logs-pill-fail">FAIL</span>}
                      <span className="logs-level-badge">{line.level}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
