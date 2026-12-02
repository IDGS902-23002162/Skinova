import React, { useState, useEffect, useId } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useClerk } from "@clerk/react";
import {
  Home,
  User,
  LogOut,
  CalendarDays,
  LineChart,
  Stethoscope,
  Briefcase,
  MessageCircle,
  Leaf,
  CloudSun,
  Crown,
  Sparkles,
  Bell,
  X
} from "lucide-react";
import "./Navigation.css";
import logoImage from "../../assets/nuevo-logo-letra.png";
import ProfilePage from "../../features/perfil_salud/pages/ProfilePage";
import { ProfileProvider } from "../../features/perfil_salud/hooks/useProfileData";

const mainModules = [
  { id: "inicio", path: "/", label: "Inicio", icon: Home },
  { id: "rutinas", path: "/rutinas", label: "Rutinas", icon: CalendarDays },
  { id: "consulta", path: "/consulta", label: "Consulta IA", icon: Sparkles },
  { id: "neceser", path: "/neceser", label: "Mi Neceser", icon: Briefcase },
  { id: "progreso", path: "/progreso", label: "Progreso", icon: LineChart },
];

const secondaryModules = [
  { id: "habitos", path: "/habitos", label: "Hábitos", icon: Leaf },
  { id: "ambiente", path: "/ambiente", label: "Ambiente", icon: CloudSun },
  { id: "directorio", path: "/directorio", label: "Dermatólogos", icon: Stethoscope },
  { id: "comunidad", path: "/comunidad", label: "Comunidad", icon: MessageCircle },
  { id: "notificaciones", path: "/notificaciones", label: "Notificaciones", icon: Bell },
  { id: "premium", path: "/suscripciones", label: "Premium", icon: Crown },
];

export default function Navigation() {
  const secondaryMenuId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [touchStartY, setTouchStartY] = useState(null);
  const location = useLocation();
  const { signOut } = useClerk();

  // Desactivar la restauración automática del scroll del navegador al navegar
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Bloquear el scroll de fondo cuando el menú móvil está desplegado
  useEffect(() => {
    if (isExpanded) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;

      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";

      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [isExpanded]);

  // Cerrar menú y reiniciar el scroll al cargar un nuevo módulo
  useEffect(() => {
    setIsExpanded(false);
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const mainEl = document.querySelector("main");
    if (mainEl) mainEl.scrollTop = 0;
  }, [location.pathname]);

  const handleTouchStart = (e) => {
    setTouchStartY(e.touches[0].clientY);
  };

  const handleTouchMove = (e) => {
    if (touchStartY === null) return;
    const currentY = e.touches[0].clientY;
    const diff = touchStartY - currentY;

    // Swipe up to expand
    if (!isExpanded && diff > 50) {
      setIsExpanded(true);
      setTouchStartY(null);
    }
    // Swipe down to close
    else if (isExpanded && diff < -50) {
      setIsExpanded(false);
      setTouchStartY(null);
    }
  };

  const handleTouchEnd = () => {
    setTouchStartY(null);
  };

  return (
    <>
      <nav
        className={`skinova-nav ${isExpanded ? "expanded" : ""}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Desktop Header */}
        <div className="nav-header">
          <div className="logo">
            <img src={logoImage} alt="Skinova" style={{ width: '100%', maxWidth: '150px', objectFit: 'contain' }} />
          </div>
        </div>

        <button
          className="mobile-drag-indicator"
          type="button"
          aria-controls={secondaryMenuId}
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          <span className="drag-bar" aria-hidden="true" />
          {isExpanded ? "Ocultar opciones" : "Más opciones"}
        </button>

        <div className="nav-content">
          <div className="nav-section">
            <h3 className="section-title">PRINCIPAL</h3>
            <ul className="nav-list">
              {mainModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <li key={mod.id}>
                    <NavLink
                      to={mod.path}
                      className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                      end={mod.path === "/"}
                    >
                      <Icon className="nav-icon" size={22} />
                      <span className="nav-label">{mod.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>

          <div id={secondaryMenuId} className={`nav-section secondary-section ${isExpanded ? "show-mobile" : ""}`}>
            <h3 className="section-title">MÁS OPCIONES</h3>
            <ul className="nav-list">
              {secondaryModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <li key={mod.id}>
                    <NavLink
                      to={mod.path}
                      className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                    >
                      <Icon className="nav-icon" size={22} />
                      <span className="nav-label">{mod.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={`nav-section secondary-section nav-account-section ${isExpanded ? "show-mobile" : ""}`}>
            <h3 className="section-title">CUENTA</h3>
            <ul className="nav-list">
              <li>
                <button
                  type="button"
                  className="nav-item nav-item-btn"
                  onClick={() => {
                    setIsExpanded(false);
                    setIsProfileOpen(true);
                  }}
                >
                  <User className="nav-icon" size={22} />
                  <span className="nav-label">Perfil</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-item nav-item-btn nav-item--logout"
                  onClick={() => signOut({ redirectUrl: "/sign-in" })}
                >
                  <LogOut className="nav-icon" size={22} />
                  <span className="nav-label">Cerrar sesión</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Mobile close button (only visible when expanded) */}
        {isExpanded && (
          <button className="mobile-close-btn" type="button" aria-label="Cerrar opciones" onClick={() => setIsExpanded(false)}>
            <X size={24} />
          </button>
        )}
      </nav>
      {/* Overlay for mobile when expanded */}
      {isExpanded && (
        <div
          className="nav-overlay"
          onClick={() => setIsExpanded(false)}
          onTouchMove={(e) => e.preventDefault()}
        />
      )}
      {isProfileOpen && (
        <ProfileProvider>
          <ProfilePage
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
          />
        </ProfileProvider>
      )}
    </>
  );
}
