// Вход сотрудника. Управляемая форма: значения полей — в состоянии.
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { isFake } from "../api";
import { useAuth } from "../auth/AuthContext";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не получилось войти");
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="login__card" onSubmit={submit}>
        <img className="login__logo" src="/img/logo.svg" alt="" />
        <h1 className="page-title">Вход для сотрудников</h1>
        <label className="field">
          <span className="field__label">Почта</span>
          <input className="field__input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Пароль</span>
          <input className="field__input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="button button--wide" disabled={busy}>
          {busy ? "Входим…" : "Войти"}
        </button>
        {isFake && (
          <p className="hint">
            Учебный сервер:
            <br />бариста — barista@zerno.kg / zerno123
            <br />администратор — admin@zerno.kg / admin123
          </p>
        )}
      </form>
    </div>
  );
}
