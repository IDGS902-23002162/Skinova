import { useState } from "react";
import { UserButton } from "@clerk/react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Briefcase, CalendarDays, CloudSun, Heart,
  Moon, Sparkles, Sun,
} from "lucide-react";
import { useProfileData } from "../../perfil_salud/hooks/useProfileData";
import ProfilePage from "../../perfil_salud/pages/ProfilePage";
import { useDashboardResource } from "../hooks/useDashboardResource";
import "./DashboardPage.css";

const weatherNumber = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

const accountAppearance = {
  variables: {
    colorPrimary: "#2D6658",
    colorText: "#1D2825",
    colorBackground: "#F6F3EC",
    colorDanger: "#C98268",
    borderRadius: "12px",
  },
  elements: {
    avatarBox: { width: "44px", height: "44px" },
    card: { boxShadow: "0 4px 20px rgba(29,40,37,0.08)" },
  },
};

function RoutinePeriod({ label, progress, icon: Icon }) {
  return (
    <div className="dashboard-period">
      <div className="dashboard-period-title">
        <Icon size={20} aria-hidden="true" />
        <h3>{label}</h3>
      </div>
      {progress.total > 0 ? (
        <>
          {progress.firstStep && (
            <div className="dashboard-first-step">
              <p>Primer paso</p>
              <strong>{progress.firstStep.category}</strong>
              <span>{progress.firstStep.name}</span>
            </div>
          )}
          <p>{progress.completed} de {progress.total} pasos completados</p>
          <progress aria-label={`Pasos completados de ${label.toLowerCase()}`} value={progress.completed} max={progress.total} />
        </>
      ) : (
        <p>Sin pasos activos</p>
      )}
    </div>
  );
}

function ResourceContent({ resource, children }) {
  return (
    <div aria-live="polite">
      {resource.status === "loading" && <p>Cargando datos…</p>}
      {resource.status === "error" && (
        <>
          <p>No pudimos cargar estos datos.</p>
          <button className="dashboard-text-action" type="button" onClick={resource.retry}>Reintentar</button>
        </>
      )}
      {resource.status === "ready" && children(resource.data)}
    </div>
  );
}

export default function DashboardPage({ user }) {
  const { profile, loading: profileLoading } = useProfileData();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const summary = useDashboardResource("/rutinas/summary");
  const environment = useDashboardResource("/ambiente/summary");
  const inventory = useDashboardResource("/mi-neceser/productos");
  const consultation = useDashboardResource("/products/history/latest");
  const name = profile?.preferred_name?.trim() || user?.firstName?.trim();
  const routine = summary.data?.routine;
  const goals = profile?.goals?.slice(0, 2).join(" · ");
  const openProfile = () => setIsProfileOpen(true);

  return (
    <>
      <div className="skinova-dashboard">
        <header className="dashboard-header">
          <div>
            <h1>{name ? `Hola, ${name}` : "Bienvenido a Skinova"}</h1>
            <p>Tu espacio para cuidar tu piel y seguir tu rutina.</p>
          </div>
          <UserButton appearance={accountAppearance}>
            <UserButton.MenuItems>
              <UserButton.Action label="Mi Perfil Skinova" labelIcon={<Heart size={16} />} onClick={openProfile} />
              <UserButton.Action label="manageAccount" />
              <UserButton.Action label="signOut" />
            </UserButton.MenuItems>
          </UserButton>
        </header>

        <div className="dashboard-grid">
          <section className="dashboard-routine" aria-labelledby="dashboard-routine-heading">
            <CalendarDays size={26} aria-hidden="true" />
            <h2 id="dashboard-routine-heading">Tu rutina de hoy</h2>
            <div aria-live="polite">
              {summary.status === "loading" && <p>Consultando tus pasos…</p>}
              {summary.status === "error" && <p>No pudimos cargar el resumen. Puedes volver a intentarlo.</p>}
              {summary.status === "ready" && !routine && <p>Todavía no tienes una rutina activa.</p>}
              {routine && (
                <div className="dashboard-periods">
                  <RoutinePeriod label="Mañana" progress={routine.matutina} icon={Sun} />
                  <RoutinePeriod label="Noche" progress={routine.nocturna} icon={Moon} />
                </div>
              )}
            </div>
            <div className="dashboard-routine-actions">
              <Link className="dashboard-primary" to="/rutinas">
                {summary.status === "ready" && !routine ? "Configurar mi rutina" : "Abrir mi rutina"}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              {summary.status === "error" && (
                <button className="dashboard-retry" type="button" onClick={summary.retry}>Reintentar</button>
              )}
            </div>
          </section>

          <section className="dashboard-support-card dashboard-environment">
            <div className="dashboard-card-heading">
              <span className="dashboard-icon"><CloudSun size={22} aria-hidden="true" /></span>
              <h2>Ambiente</h2>
            </div>
            <ResourceContent resource={environment}>
              {({ city, temp, uv }) => (
                <>
                  <p>{city}</p>
                  <dl className="dashboard-weather">
                    <div>
                      <dt>Temperatura</dt>
                      <dd>{Number.isFinite(temp) ? `${weatherNumber.format(temp)} °C` : "Sin dato"}</dd>
                    </div>
                    <div>
                      <dt>Índice UV</dt>
                      <dd>{Number.isFinite(uv) ? weatherNumber.format(uv) : "Sin dato"}</dd>
                    </div>
                  </dl>
                </>
              )}
            </ResourceContent>
            <Link className="dashboard-text-action" to="/ambiente">Ver ambiente <ArrowRight size={16} aria-hidden="true" /></Link>
          </section>

          <div className="dashboard-support">
            <section className="dashboard-support-card">
              <div className="dashboard-card-heading">
                <span className="dashboard-icon"><Briefcase size={20} aria-hidden="true" /></span>
                <h2>Mi Neceser</h2>
              </div>
              <ResourceContent resource={inventory}>
                {({ items }) => items.length ? (
                  <>
                    <p><strong>{items.length} {items.length === 1 ? "producto activo" : "productos activos"}</strong></p>
                    <p>Último agregado: {items[0].name}</p>
                  </>
                ) : <p>Todavía no tienes productos activos.</p>}
              </ResourceContent>
              <Link className="dashboard-text-action" to="/neceser">Ver mi neceser <ArrowRight size={16} aria-hidden="true" /></Link>
            </section>
            <section className="dashboard-support-card">
              <div className="dashboard-card-heading">
                <span className="dashboard-icon"><Sparkles size={20} aria-hidden="true" /></span>
                <h2>Consulta IA</h2>
              </div>
              <ResourceContent resource={consultation}>
                {(lastQuery) => lastQuery ? (
                  <p>Última consulta de producto<br /><strong>{lastQuery.title}</strong></p>
                ) : <p>Todavía no tienes consultas de productos.</p>}
              </ResourceContent>
              <Link className="dashboard-text-action" to="/consulta">Abrir Consulta IA <ArrowRight size={16} aria-hidden="true" /></Link>
            </section>
            <section className="dashboard-support-card">
              <div className="dashboard-card-heading">
                <span className="dashboard-icon"><Heart size={20} aria-hidden="true" /></span>
                <h2>Mi perfil</h2>
              </div>
              {profileLoading && <p>Cargando perfil…</p>}
              {profile?.skin_type && <p>Tipo de piel: <strong>{profile.skin_type}</strong></p>}
              {goals && <p>Objetivos: {goals}</p>}
              {!profileLoading && !profile?.skin_type && !goals && <p>Sin datos de piel para mostrar.</p>}
              <button className="dashboard-text-action" type="button" onClick={openProfile}>
                Abrir mi perfil <ArrowRight size={16} aria-hidden="true" />
              </button>
            </section>
          </div>
        </div>
      </div>
      <ProfilePage isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </>
  );
}
