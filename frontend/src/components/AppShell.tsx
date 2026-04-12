import { useEffect, useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch } from "../store/hooks";
import { clearSession } from "../store/slices/authSlice";
import { useAuth } from "../hooks/useAuth";

export function AppShell() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <aside className={mobileMenuOpen ? "sidebar mobile-open" : "sidebar"}>
        <div className="sidebar-mobile-bar">
          <div>
            <p className="eyebrow">Mini Campaign Manager</p>
            <p className="sidebar-mobile-title">Campaign Desk</p>
          </div>
          <button
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen((current) => !current)}
            type="button"
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="20"
              viewBox="0 0 24 24"
              width="20"
            >
              {mobileMenuOpen ? (
                <>
                  <path
                    d="M6 6L18 18"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <path
                    d="M18 6L6 18"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M4 7H20"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <path
                    d="M4 12H20"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <path
                    d="M4 17H20"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                </>
              )}
            </svg>
          </button>
        </div>

        <div className="sidebar-content">
          <div className="sidebar-intro">
          <p className="eyebrow">Mini Campaign Manager</p>
          <h1>Campaign Desk</h1>
          <p className="sidebar-copy">
            Create, schedule, send, and monitor email campaigns from one place.
          </p>
          </div>

          <nav className="nav-links">
            <NavLink to="/campaigns" end>
            Campaigns
            </NavLink>
            <NavLink to="/campaigns/new">New Campaign</NavLink>
          </nav>

          <div className="user-card">
            <p className="user-name">{user?.name}</p>
            <p className="user-email">{user?.email}</p>
            <button
              className="ghost-button"
              onClick={() => {
                dispatch(clearSession());
                navigate("/login", { replace: true });
              }}
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <main className="content-area">
        <Outlet />
      </main>
    </div>
  );
}
