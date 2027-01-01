// Страница входа готова. ШАГ 1: внизу ссылка на регистрацию. ШАГ 3: email приходит со страницы регистрации
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

export default function LoginPage() {
  const { token, notice, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const enter = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: (data) => { login(data.accessToken); navigate("/", { replace: true }); },
  });

  if (token) return <Navigate to="/" replace />; // уже вошли: на страницу входа незачем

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
