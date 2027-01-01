// Регистрация: создать аккаунт и сразу войти (два запроса подряд)
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, ApiError } from "../api";
import { useAuth } from "../auth";

export default function RegisterPage() {
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const signUp = useMutation({
    mutationFn: async () => {
      await api.register(name, email, password);
      return api.login(email, password); // пароль уже знаем: входим за пользователя
    },
    onSuccess: (data) => { login(data.accessToken); navigate("/", { replace: true }); },
  });

  if (token) return <Navigate to="/" replace />;

  function submit(e: FormEvent) { e.preventDefault(); signUp.mutate(); }
  return (
    <main>
      <h1>Регистрация</h1>
      <form className="login" onSubmit={submit}>
        <input type="text" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" />
        <input type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <input type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль (от 8 символов)" />
        <button disabled={signUp.isPending}>Создать аккаунт</button>
      </form>
      {signUp.isError && <p className="error">{signUp.error.message}</p>}
      {signUp.error instanceof ApiError && signUp.error.status === 409 && <p><Link to="/login" state={{ email }}>Войти с этим email</Link></p>}
      <p>Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </main>
  );
}
