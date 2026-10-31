// ═══ Магазин Zerno: каталог, корзина, заказ ═══
import { CATEGORIES, PRODUCTS, SHOP } from "./products.js";
import * as cart from "./cart.js";

const $ = (selector) => document.querySelector(selector);
const money = (value) => value.toLocaleString("ru-RU") + " " + SHOP.currency;

// ═══ ЭТАП 4 · КАТАЛОГ: категории, поиск, карточки ═══
const tabs = $(".tabs");
const grid = $(".menu__grid");
const empty = $(".menu__empty");
const search = $(".search__input");

let activeCategory = "all";

function renderTabs() {
  tabs.innerHTML = CATEGORIES.map(
    (c) => `<button class="tabs__button ${c.id === activeCategory ? "is-active" : ""}" type="button" data-category="${c.id}">${c.title}</button>`,
  ).join("");
}

function cardHTML(p, index) {
  return `
    <li class="card" style="animation-delay: ${index * 40}ms">
      ${p.badge ? `<span class="card__badge">${p.badge}</span>` : ""}
      <img class="card__image" src="${p.image}" alt="${p.title}" loading="lazy">
      <h3 class="card__title">${p.title}</h3>
      <p class="card__text">${p.description}</p>
      <div class="card__bottom">
        <p class="card__price">${money(p.price)}<span class="card__size">${p.size}</span></p>
        <button class="button card__add" type="button" data-id="${p.id}">В корзину</button>
      </div>
    </li>`;
}

function renderMenu() {
  const query = search.value.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => activeCategory === "all" || p.category === activeCategory)
    .filter((p) => p.title.toLowerCase().includes(query) || p.description.toLowerCase().includes(query));
  grid.innerHTML = list.map(cardHTML).join("");
  empty.hidden = list.length > 0;
}

tabs.addEventListener("click", (event) => {
  const button = event.target.closest(".tabs__button");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderTabs();
  renderMenu();
});

search.addEventListener("input", renderMenu);

// ═══ ЭТАП 5 · КОРЗИНА: открыть, добавить, +/−, итог ═══
const cartPanel = $(".cart");
const overlay = $(".overlay");
const cartList = $(".cart__list");
const cartButton = $(".cart-button");
const toastBox = $(".toast");

function openCart(view = "list") {
  cartPanel.dataset.view = view;
  cartPanel.classList.add("is-open");
  cartPanel.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
  document.body.classList.add("is-locked");
}

function closeCart() {
  cartPanel.classList.remove("is-open");
  cartPanel.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
  document.body.classList.remove("is-locked");
  if (cartPanel.dataset.view === "done") cartPanel.dataset.view = "list";
}

let toastTimer;
function toast(text) {
  toastBox.textContent = text;
  toastBox.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove("is-visible"), 1800);
}

function renderCart() {
  const rows = cart.items();
  cartList.innerHTML = rows
    .map(({ product: p, qty, sum }) => `
      <li class="cart-item">
        <img class="cart-item__image" src="${p.image}" alt="">
        <div>
          <p class="cart-item__title">${p.title}</p>
          <div class="qty">
            <button class="qty__button" type="button" data-id="${p.id}" data-delta="-1" aria-label="Меньше">−</button>
            <span class="qty__value">${qty}</span>
            <button class="qty__button" type="button" data-id="${p.id}" data-delta="1" aria-label="Больше">+</button>
          </div>
        </div>
        <div>
          <p class="cart-item__price">${money(sum)}</p>
          <button class="cart-item__remove" type="button" data-remove="${p.id}">Убрать</button>
        </div>
      </li>`)
    .join("");
  cartPanel.classList.toggle("is-empty", rows.length === 0);
  document.querySelectorAll(".cart__sum").forEach((el) => (el.textContent = money(cart.total())));
  $(".cart-button__count").textContent = cart.count();
}

grid.addEventListener("click", (event) => {
  const button = event.target.closest(".card__add");
  if (!button) return;
  cart.add(Number(button.dataset.id));
  renderCart();
  const product = PRODUCTS.find((p) => p.id === Number(button.dataset.id));
  toast(`«${product.title}» в корзине`);
  cartButton.classList.remove("is-bump");
  void cartButton.offsetWidth; // перезапуск анимации
  cartButton.classList.add("is-bump");
});

cartList.addEventListener("click", (event) => {
  const qtyButton = event.target.closest(".qty__button");
  const removeButton = event.target.closest(".cart-item__remove");
  if (qtyButton) cart.change(Number(qtyButton.dataset.id), Number(qtyButton.dataset.delta));
  if (removeButton) cart.remove(Number(removeButton.dataset.remove));
  if (qtyButton || removeButton) renderCart();
});

cartButton.addEventListener("click", () => openCart("list"));
$(".cart__close").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCart();
});

// ═══ ЭТАП 6 · ЗАКАЗ: проверка формы и отправка в Telegram ═══
const form = $(".order");
const addressField = $(".order__address");
const submitButton = $(".order__submit");

$(".cart__next").addEventListener("click", () => (cartPanel.dataset.view = "form"));
$(".order__back").addEventListener("click", () => (cartPanel.dataset.view = "list"));
$(".done__again").addEventListener("click", () => {
  closeCart();
  document.querySelector("#menu").scrollIntoView();
});

// доставка → показываем поле адреса
form.addEventListener("change", (event) => {
  if (event.target.name === "delivery") addressField.hidden = event.target.value !== "delivery";
});

function setError(name, message) {
  const field = form.elements[name].closest(".field");
  field.classList.toggle("is-invalid", Boolean(message));
  field.querySelector(".field__error").textContent = message;
}

function validate(data) {
  const errors = {
    name: data.name.length < 2 ? "Как к вам обращаться?" : "",
    phone: data.phone.replace(/\D/g, "").length < 9 ? "Номер слишком короткий" : "",
    address: data.delivery === "delivery" && data.address.length < 5 ? "Куда привезти?" : "",
  };
  Object.entries(errors).forEach(([name, message]) => setError(name, message));
  return Object.values(errors).every((message) => !message);
}

// текст заказа — для запасного варианта «отправить самому в Telegram»
function orderText(data) {
  const lines = cart.items().map(({ product, qty, sum }) => `${qty} × ${product.title} — ${money(sum)}`);
  return [`Заказ в ${SHOP.name}`, ...lines, `Итого: ${money(cart.total())}`, `${data.name}, ${data.phone}`, data.delivery === "delivery" ? `Доставка: ${data.address}` : "Заберу сам", data.comment].filter(Boolean).join("\n");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  Object.keys(data).forEach((key) => (data[key] = String(data[key]).trim()));
  if (!validate(data)) return;

  submitButton.disabled = true;
  submitButton.textContent = "Отправляем…";
  const telegramLink = $(".done__telegram");
  try {
    const response = await fetch("/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: data,
        items: cart.items().map(({ product, qty }) => ({ id: product.id, qty })),
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Ошибка сервера");
    $(".done__title").textContent = `Заказ №${result.number} принят!`;
    $(".done__text").textContent = "Бариста уже получил его в Telegram. Приходите — назовите номер заказа.";
    telegramLink.hidden = true;
    $(".done").classList.remove("done--fallback");
  } catch (error) {
    // бот не настроен или нет сети — даём отправить заказ самому
    $(".done__title").textContent = "Остался один шаг";
    $(".done__text").textContent = "Автоматически отправить не получилось. Отправьте заказ нам в Telegram — одна кнопка.";
    telegramLink.href = `https://t.me/${SHOP.telegram}?text=${encodeURIComponent(orderText(data))}`;
    telegramLink.hidden = false;
    $(".done").classList.add("done--fallback");
    console.warn("Заказ не отправлен:", error.message);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Отправить заказ";
  }
  cartPanel.dataset.view = "done";
  if (telegramLink.hidden) {
    cart.clear();
    form.reset();
    addressField.hidden = true;
    renderCart();
  }
});

// ═══ СТАРТ ═══
renderTabs();
renderMenu();
renderCart();
