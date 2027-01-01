const f = document.querySelector("#feedback");
const send = () => f.dispatchEvent(new Event("submit", { cancelable: true }));
const $ = (s) => document.querySelector(s);
// шаг 3
$("#email").value = "aidai@mail.kg"; $("#message").value = "Отличный курс"; $("#rating").value = "5"; send();
// шаг 4
$("#email").value = "aidai.mail.kg"; send();
// шаг 5
$("#email").value = "aidai@mail.kg"; $("#message").value = "Ок"; send();
// шаг 6
$("#email").value = "aidai@mail.kg"; $("#message").value = "Отличный курс"; $("#rating").value = "2"; send();
// шаг 7
$("#email").value = "aidai@mail.kg"; $("#message").value = "Отличный курс"; $("#rating").value = "5"; send();
