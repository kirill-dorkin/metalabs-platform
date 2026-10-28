// JavaScript #17 · Домашнее задание · Форма заказа — решение
const form = document.querySelector("#order");
console.log(form.querySelectorAll("input").length);

const nameInput = document.querySelector("#name");
const phoneInput = document.querySelector("#phone");
const qtyInput = document.querySelector("#qty");
const deliverySelect = document.querySelector("#delivery");
const addressInput = document.querySelector("#address");
const giftBox = document.querySelector("#gift");
const error = document.querySelector("#error");
const result = document.querySelector("#result");

function isPhoneOk(phone) {
  return phone.startsWith("+996") && phone.length === 13;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log("Оформляем заказ");

  const name = nameInput.value.trim();
  const phone = phoneInput.value.trim();
  const qty = Number(qtyInput.value);
  const delivery = deliverySelect.value;
  const address = addressInput.value.trim();
  const checkedPay = form.querySelector("[name=pay]:checked");
  const pay = checkedPay ? checkedPay.value : "";
  const gift = giftBox.checked;

  if (name.length < 2) {
    error.textContent = "Введите имя";
    console.log("Ошибка: имя");
    return;
  }
  if (!isPhoneOk(phone)) {
    error.textContent = "Телефон в формате +996XXXXXXXXX";
    console.log("Ошибка: телефон");
    return;
  }
  if (qty < 1 || qty > 10) {
    error.textContent = "Количество от 1 до 10";
    console.log("Ошибка: количество");
    return;
  }
  if (delivery === "courier" && address === "") {
    error.textContent = "Укажите адрес";
    console.log("Ошибка: адрес");
    return;
  }

  console.log(name + " · " + phone + " · " + qty + " · " + pay + " · " + gift);
  error.textContent = "";
  result.textContent = "К оплате: " + (qty * 450 + (gift ? 100 : 0)) + " сом";
});

phoneInput.addEventListener("input", () => {
  phoneInput.classList.toggle("error", !isPhoneOk(phoneInput.value.trim()));
});

// ОТВЕТЫ
// 1) Иначе браузер отправит форму по-старому и перезагрузит страницу — данные и лог пропадут.
// 2) value всегда строка, даже у числового поля; без Number() "2" + 1 → "21".
// 3) Чтобы код не пошёл дальше и не оформил заказ с неверными данными.
