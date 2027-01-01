// Страница входа: форма готова. ШАГ 2: отправить вход на сервер и показать ошибку
import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function submit(e: FormEvent) { e.preventDefault(); } // ШАГ 2: здесь запускаем вход
  return (
    <main>
      <h1>Вход</h1>
      <form className="login" onSubmit={submit}>
        <input type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <input type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль" />
        <button>Войти</button>
      </form>
    </main>
  );
}
