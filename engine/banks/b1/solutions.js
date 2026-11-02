// Эталонные решения практики. Видны только учителю и используются в автотестах.
export const SOLUTIONS = {
  'p1-profile': `<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8">
    <title>Мой профиль</title>
    <link rel="stylesheet" href="styles.css">
  </head>
  <body>
    <header>
      <h1>Алина Асанова</h1>
      <nav>
        <a href="#about">Обо мне</a>
        <a href="#skills">Навыки</a>
      </nav>
    </header>
    <main>
      <section id="about">
        <h2>Обо мне</h2>
        <p>Я изучаю веб-разработку.</p>
        <img src="images/me.jpg" alt="Моё фото">
      </section>
      <section id="skills">
        <h2>Навыки</h2>
        <ul>
          <li>HTML</li>
          <li>CSS</li>
          <li>Git</li>
        </ul>
        <a href="https://github.com" target="_blank">Мой GitHub</a>
      </section>
    </main>
    <footer>
      <p>© 2026 Алина</p>
    </footer>
  </body>
</html>`,
  'p2-card': `* {
  box-sizing: border-box;
}

.card {
  width: 320px;
  padding: 24px;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  margin-bottom: 20px;
}

.card-title {
  font-size: 24px;
}

.card-price {
  color: green;
  font-weight: 700;
}

.card-badge {
  display: inline-block;
  padding: 4px 12px;
}`,
  'p3-header': `.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
}

.menu {
  display: flex;
  gap: 16px;
}

.menu a {
  text-decoration: none;
}

.login {
  padding: 10px 20px;
  border: 2px solid #111827;
  border-radius: 999px;
}`,
  'p4-catalog': `.catalog {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 760px) {
  .catalog {
    grid-template-columns: repeat(3, 1fr);
  }

  .product--featured {
    grid-column: span 2;
  }
}

.product {
  display: flex;
  flex-direction: column;
}

.product-button {
  margin-top: auto;
}`,
  'p5-position': `.product {
  position: relative;
}

.sale {
  position: absolute;
  top: 12px;
  right: 12px;
}

.chat {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 10;
}`,
  'p6-form': `<form action="#" method="get">
  <label for="name">Имя</label>
  <input id="name" name="name" type="text" required>

  <label for="email">Email</label>
  <input id="email" name="email" type="email" required>

  <label for="phone">Телефон</label>
  <input id="phone" name="phone" type="tel">

  <label for="direction">Направление</label>
  <select id="direction" name="direction" required>
    <option value="">Выберите направление</option>
    <option value="html-css">HTML&CSS</option>
    <option value="js">JavaScript</option>
  </select>

  <label for="message">Сообщение</label>
  <textarea id="message" name="message" minlength="10"></textarea>

  <button type="submit">Записаться</button>
</form>`,
  'p7-conflict': `<header class="header">
  <h1>Кофейня Утро ☕ с 8:00</h1>
  <nav>
    <a href="menu.html">Меню</a>
    <a href="contacts.html">Контакты</a>
  </nav>
</header>`,
};
