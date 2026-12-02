import React, { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useClerk, useUser } from "@clerk/react";
import {
  LayoutDashboard,
  Users,
  Activity,
  ShieldAlert,
  Settings,
  FileText,
  X,
  LogOut,
} from "lucide-react";
import { recordAdminLogout } from "./AdminLayout";
import "./AdminNavigation.css";
import logoImage from "../../../assets/nuevo-logo-letra-blanca.png";

const adminModules = [
  {
    id: "dashboard",
    path: "/admin",
    label: "Dashboard",
    sublabel: "Analítica general",
    icon: LayoutDashboard,
  },
  {
    id: "usuarios",
    path: "/admin/usuarios",
    label: "Usuarios",
    sublabel: "Suscripciones",
    icon: Users,
  },
  {
    id: "rendimiento",
    path: "/admin/rendimiento",
    label: "Rendimiento",
    sublabel: "Sistema & APIs",
    icon: Activity,
  },
  {
    id: "bitacora",
    path: "/admin/bitacora",
    label: "Bitácora",
    sublabel: "Seguridad & Logs",
    icon: ShieldAlert,
  },
  {
    id: "logs",
    path: "/admin/logs",
    label: "Logs",
    sublabel: "Último archivo .log",
    icon: FileText,
  },
  {
    id: "administracion",
    path: "/admin/administracion",
    label: "Admin",
    sublabel: "Config & Notificaciones",
    icon: Settings,
  },
];

export default function AdminNavigation() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [touchStartY, setTouchStartY] = useState(null);
  const location = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();

  const handleLogout = () => {
    setIsExpanded(false);
    recordAdminLogout(user?.id);
    signOut({ redirectUrl: "/sign-in" });
  };

  // Cierra el menú expandido al cambiar de ruta en móvil
  useEffect(() => {
    setIsExpanded(false);
  }, [location.pathname]);

  const handleTouchStart = (e) => {
    setTouchStartY(e.touches[0].clientY);
  };

  const handleTouchMove = (e) => {
    if (touchStartY === null) return;
    const diff = touchStartY - e.touches[0].clientY;
    if (!isExpanded && diff > 40) {
      setIsExpanded(true);
      setTouchStartY(null);
    } else if (isExpanded && diff < -40) {
      setIsExpanded(false);
      setTouchStartY(null);
    }
  };

  const handleTouchEnd = () => setTouchStartY(null);

  return (
    <>
      {/* ── Sidebar Desktop ───────────────────────────────────────── */}
      <aside className="admin-nav-sidebar">
        <div className="admin-nav-brand">
          <img
            src={logoImage}
            alt="Skinova"
            style={{ width: "100%", maxWidth: "130px", objectFit: "contain" }}
          />
          <span className="admin-nav-badge">Admin</span>
        </div>

        <nav className="admin-nav-list-desktop">
          <p className="admin-nav-section-label">PANEL</p>
          {adminModules.map(({ id, path, label, sublabel, icon: Icon }) => (
            <NavLink
              key={id}
              to={path}
              end={path === "/admin"}
              className={({ isActive }) =>
                `admin-nav-item-desktop ${isActive ? "active" : ""}`
              }
            >
              <span className="admin-nav-item-icon">
                <Icon size={20} strokeWidth={1.8} />
              </span>
              <span className="admin-nav-item-text">
                <span className="admin-nav-item-label">{label}</span>
                <span className="admin-nav-item-sublabel">{sublabel}</span>
              </span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="admin-nav-item-desktop admin-nav-logout-desktop"
          onClick={handleLogout}
        >
          <span className="admin-nav-item-icon">
            <LogOut size={20} strokeWidth={1.8} />
          </span>
          <span className="admin-nav-item-text">
            <span className="admin-nav-item-label">Cerrar sesión</span>
          </span>
        </button>
      </aside>

      {/* ── Bottom Nav Mobile ─────────────────────────────────────── */}
      <nav
        className={`admin-nav-mobile ${isExpanded ? "expanded" : ""}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >

        {/* Items compactos (siempre visibles) */}
        <div className="admin-nav-mobile-row">
          {adminModules.map(({ id, path, label, icon: Icon }) => (
            <NavLink
              key={id}
              to={path}
              end={path === "/admin"}
              className={({ isActive }) =>
                `admin-nav-mobile-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={22} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            className="admin-nav-mobile-item admin-nav-mobile-logout"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
          >
            <LogOut size={20} strokeWidth={1.8} />
            <span>Salir</span>
          </button>
        </div>

        {/* Panel expandido con sublabels */}
        {isExpanded && (
          <div className="admin-nav-expanded-panel">
            <p className="admin-nav-section-label">MÓDULOS DE ADMINISTRACIÓN</p>
            {adminModules.map(({ id, path, label, sublabel, icon: Icon }) => (
              <NavLink
                key={id}
                to={path}
                end={path === "/admin"}
                className={({ isActive }) =>
                  `admin-nav-expanded-item ${isActive ? "active" : ""}`
                }
              >
                <span className="admin-nav-expanded-icon">
                  <Icon size={20} strokeWidth={1.8} />
                </span>
                <span className="admin-nav-expanded-text">
                  <span className="admin-nav-expanded-label">{label}</span>
                  <span className="admin-nav-expanded-sublabel">{sublabel}</span>
                </span>
              </NavLink>
            ))}
            <button
              type="button"
              className="admin-nav-expanded-item admin-nav-expanded-logout"
              onClick={handleLogout}
            >
              <span className="admin-nav-expanded-icon">
                <LogOut size={20} strokeWidth={1.8} />
              </span>
              <span className="admin-nav-expanded-text">
                <span className="admin-nav-expanded-label">Cerrar sesión</span>
              </span>
            </button>
          </div>
        )}

        {isExpanded && (
          <button
            className="admin-nav-close-btn"
            onClick={() => setIsExpanded(false)}
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        )}
      </nav>

      {/* Overlay cuando está expandido en móvil */}
      {isExpanded && (
        <div
          className="admin-nav-overlay"
          onClick={() => setIsExpanded(false)}
        />
      )}
    </>
  );
}