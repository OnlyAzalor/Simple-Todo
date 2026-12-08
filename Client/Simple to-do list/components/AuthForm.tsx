import { useState, type SubmitEvent } from "react";

type AuthMode = "login" | "register";

const DEMO_ADMIN_EMAIL = "demo.admin@example.com";
const DEMO_ADMIN_PASSWORD = "DemoAdmin123!";

interface AuthFormProps {
  mode: AuthMode;
  notice: string;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (input: {
    email: string;
    password: string;
    name?: string;
  }) => Promise<void>;
}

const AuthForm = ({ mode, notice, onModeChange, onSubmit }: AuthFormProps) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await onSubmit({
        email,
        password,
        ...(mode === "register" && name.trim() ? { name: name.trim() } : {}),
      });
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to authenticate. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main id="auth-panel" aria-labelledby="auth-heading">
      <p className="auth-eyebrow">YOUR SPACE, YOUR LIST</p>
      <h1 id="auth-heading">
        {mode === "register" ? "Create your account" : "Welcome back"}
      </h1>
      <p className="auth-description">
        {mode === "register"
          ? "Sign up to keep your tasks saved and ready whenever you are."
          : "Log in to pick up right where you left off."}
      </p>

      {mode === "login" && import.meta.env.DEV && (
        <aside className="demo-credentials" aria-label="Interview demo admin">
          <div>
            <p className="demo-title">Interview demo admin</p>
            <p>
              Email: <code>{DEMO_ADMIN_EMAIL}</code>
            </p>
            <p>
              Password: <code>{DEMO_ADMIN_PASSWORD}</code>
            </p>
          </div>
          <button
            className="demo-fill-button"
            onClick={() => {
              setEmail(DEMO_ADMIN_EMAIL);
              setPassword(DEMO_ADMIN_PASSWORD);
              setError("");
            }}
            type="button"
          >
            Fill demo login
          </button>
        </aside>
      )}

      {notice && (
        <p className="auth-notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === "register" && (
          <label>
            Name <span className="optional-label">(optional)</span>
            <input
              autoComplete="name"
              maxLength={80}
              name="name"
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              value={name}
            />
          </label>
        )}
        <label>
          Email
          <input
            autoComplete="email"
            autoFocus
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
        </label>
        <label>
          Password
          <input
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            minLength={mode === "register" ? 8 : undefined}
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        <button className="auth-submit" disabled={isSubmitting} type="submit">
          {isSubmitting
            ? "Please wait..."
            : mode === "register"
              ? "Create account"
              : "Log in"}
        </button>
      </form>

      <p className="auth-switch">
        {mode === "register" ? "Already have an account?" : "New here?"}{" "}
        <button
          onClick={() =>
            onModeChange(mode === "register" ? "login" : "register")
          }
          type="button"
        >
          {mode === "register" ? "Log in" : "Create an account"}
        </button>
      </p>
    </main>
  );
};

export default AuthForm;
