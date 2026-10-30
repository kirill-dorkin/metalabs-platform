import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

export default function LoginPage() {
  const { signedIn, notice, login } = useAuth();
  const navigate = useNavigate();
  // откуда нас выгнали на вход — туда и вернём
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const enter = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: (pair) => { login(pair); navigate(from, { replace: true }); },
  });

  if (signedIn) return <Navigate to={from} replace />;

  function submit(e: FormEvent) { e.preventDefault(); enter.mutate(); }
  return (
    <main>
      <h1>Вход</h1>
      {notice && <p className="notice">{notice}</p>}
      <form className="login" onSubmit={submit}>
        <input type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <input type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль" />
        <button disabled={enter.isPending}>Войти</button>
      </form>
      {enter.isError && <p className="error">{enter.error.message}</p>}
    </main>
  );
}
