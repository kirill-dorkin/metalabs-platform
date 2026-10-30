// React #6 · Самостоятельно · Регистрация — решение
import { useState } from "react";

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState(false);

  const errors: string[] = [];
  if (!email.includes("@")) errors.push("Email без @");
  if (password.length < 6) errors.push("Пароль короче 6 символов");
  if (password !== confirm) errors.push("Пароли не совпадают");
  if (!agree) errors.push("Нужно согласие");

  const strength = password.length < 6 ? "слабый" : password.length >= 8 && /\d/.test(password) ? "сильный" : "средний";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    console.log("Регистрация: " + email);
    setDone(true);
  }

  if (done) {
    return (
      <main>
        <h1>Регистрация</h1>
        <p className="success">Готово, {email}!</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Регистрация</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Пароль
          <div className="row">
            <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="secondary" onClick={() => setShow(!show)}>{show ? "Скрыть" : "Показать"}</button>
          </div>
        </label>
        <p className="strength">Надёжность: {strength}</p>
        <label>
          Повтор пароля
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> Согласен с правилами
        </label>
        <ul className="errors">
          {errors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
        <p className="left">Осталось исправить: {errors.length}</p>
        <button disabled={errors.length > 0}>Зарегистрироваться</button>
      </form>
    </main>
  );
}
