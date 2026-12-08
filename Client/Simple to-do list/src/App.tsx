import { useCallback, useEffect, useState } from "react";
import AdminUsers from "../components/AdminUsers.tsx";
import AuthForm from "../components/AuthForm.tsx";
import Navbar from "../components/Navbar.tsx";
import Todo from "../components/Todo.tsx";
import { loginUser, registerUser, type AuthResponse } from "./api.ts";
import "./App.css";

type AuthMode = "login" | "register";
type ActivePage = "tasks" | "admin";

const SESSION_STORAGE_KEY = "simple-todo-session";

function isAuthResponse(value: unknown): value is AuthResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuthResponse>;
  const user = candidate.user;
  return (
    typeof candidate.accessToken === "string" &&
    !!user &&
    typeof user.id === "string" &&
    typeof user.email === "string" &&
    (user.role === "user" || user.role === "admin")
  );
}

function readStoredSession(): AuthResponse | null {
  const stored = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (!stored) return null;

  try {
    const value: unknown = JSON.parse(stored);
    if (isAuthResponse(value)) return value;
  } catch {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }

  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  return null;
}

const App = () => {
  const [session, setSession] = useState<AuthResponse | null>(
    readStoredSession,
  );
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [activePage, setActivePage] = useState<ActivePage>("tasks");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (session) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, [session]);

  const handleSessionExpired = useCallback(() => {
    setSession(null);
    setActivePage("tasks");
    setNotice("Your session expired. Please log in again.");
  }, []);

  const handleAuth = async (input: {
    email: string;
    password: string;
    name?: string;
  }) => {
    const result =
      authMode === "register"
        ? await registerUser(input)
        : await loginUser(input);
    setSession(result);
    setActivePage("tasks");
    setNotice("");
  };

  const handleSignOut = () => {
    setSession(null);
    setActivePage("tasks");
    setAuthMode("login");
    setNotice("You have been logged out.");
  };

  return (
    <>
      <Navbar
        activePage={activePage}
        onLogin={() => {
          setNotice("");
          setAuthMode("login");
        }}
        onRegister={() => {
          setNotice("");
          setAuthMode("register");
        }}
        onSignOut={handleSignOut}
        onShowAdmin={() => setActivePage("admin")}
        onShowTasks={() => setActivePage("tasks")}
        user={session?.user ?? null}
      />
      {session ? (
        activePage === "admin" && session.user.role === "admin" ? (
          <AdminUsers
            key={session.user.id}
            onSessionExpired={handleSessionExpired}
            token={session.accessToken}
          />
        ) : (
          <Todo
            key={session.user.id}
            onSessionExpired={handleSessionExpired}
            user={session.user}
            token={session.accessToken}
          />
        )
      ) : (
        <AuthForm
          key={authMode}
          mode={authMode}
          notice={notice}
          onModeChange={setAuthMode}
          onSubmit={handleAuth}
        />
      )}
    </>
  );
};

export default App;
