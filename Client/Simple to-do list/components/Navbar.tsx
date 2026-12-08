import type { TodoUser } from "../src/api.ts";

type ActivePage = "tasks" | "admin";

interface NavbarProps {
  activePage: ActivePage;
  user: TodoUser | null;
  onLogin: () => void;
  onRegister: () => void;
  onShowTasks: () => void;
  onShowAdmin: () => void;
  onSignOut: () => void;
}

const Navbar = ({
  activePage,
  user,
  onLogin,
  onRegister,
  onShowTasks,
  onShowAdmin,
  onSignOut,
}: NavbarProps) => {
  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main navigation">
        <a
          className="site-brand"
          href={user ? "#tasks" : "#auth-panel"}
          onClick={user ? onShowTasks : onLogin}
        >
          Simple Tasks
        </a>
        <div className="site-nav-links" aria-label="Account navigation">
          {user ? (
            <>
              <button
                aria-current={activePage === "tasks" ? "page" : undefined}
                className="site-nav-button"
                onClick={onShowTasks}
                type="button"
              >
                Tasks
              </button>
              {user.role === "admin" && (
                <button
                  aria-current={activePage === "admin" ? "page" : undefined}
                  className="site-nav-button"
                  onClick={onShowAdmin}
                  type="button"
                >
                  Admin
                </button>
              )}
              <span className="site-user-email">{user.name || user.email}</span>
              <button
                className="site-nav-button site-logout-button"
                onClick={onSignOut}
                type="button"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                className="site-nav-button"
                onClick={onLogin}
                type="button"
              >
                Log in
              </button>
              <button
                className="site-nav-button site-register-link"
                onClick={onRegister}
                type="button"
              >
                Register
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
