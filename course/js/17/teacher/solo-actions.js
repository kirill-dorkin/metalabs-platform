const f = document.querySelector("#feedback");
const send = () => f.dispatchEvent(new Event("submit", { cancelable: true }));
const $ = (s) => document.querySelector(s);
$("#email").value = "aidai@mail.kg"; $("#message").value = "Отличный курс"; $("#rating").value = "5"; send();
$("#email").value = "aidai.mail.kg"; send();
$("#email").value = "aidai@mail.kg"; $("#message").value = "Ок"; send();
$("#message").value = "Отличный курс"; send();
