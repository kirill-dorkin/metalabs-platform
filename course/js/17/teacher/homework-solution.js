// JavaScript #17 · Домашнее задание · Форма заказа: решение
const form = document.querySelector("#order");
console.log(form.querySelectorAll("input").length);

const phoneInput = document.querySelector("#phone");
const error = document.querySelector("#error");

function isPhoneOk(phone) {
  return phone.startsWith("+996") && phone.length === 13;
}

phoneInput.addEventListener("input", () => {
  if (isPhoneOk(phoneInput.value.trim())) {
    console.log("Телефон верный");
    phoneInput.classList.remove("error");
    error.textContent = "";
  }
});

const deliverySelect = document.querySelector("#delivery");
const addressInput = document.querySelector("#address");

function showError(text) {
  error.textContent = text;
  console.log("Ошибка: " + text);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const pay = document.querySelector("[name=pay]:checked");
  if (pay === null) {
    showError("выберите оплату");
    return;
  }

  const phone = phoneInput.value.trim();
  if (!isPhoneOk(phone)) {
    showError("проверьте телефон");
    phoneInput.classList.add("error");
    return;
  }

  const qty = Number(document.querySelector("#qty").value);
  if (qty < 1 || qty > 10) {
    showError("количество от 1 до 10");
    return;
  }

  const address = addressInput.value.trim();
  if (deliverySelect.value === "courier" && address === "") {
    showError("укажите адрес");
    return;
  }

  const box = document.querySelector("#gift").checked ? 100 : 0;
  const text = "К оплате: " + (qty * 450 + box) + " сом, " + pay.value;
  document.querySelector("#result").textContent = text;
  console.log(text);
  error.textContent = "";
  form.reset();
});

// ОТВЕТЫ
// 1) Иначе браузер отправит форму по-старому и перезагрузит страницу: данные и консоль пропадут.
// 2) value всегда строка, даже у числового поля: "2" + 1 даст "21".
// 3) Ошибка на миг появится, но код пойдёт дальше и примет заказ с неверным номером.

// ── БОНУС ──
function updateAddress() {
  addressInput.disabled = deliverySelect.value === "pickup";
}
deliverySelect.addEventListener("input", updateAddress);
form.addEventListener("submit", updateAddress);
