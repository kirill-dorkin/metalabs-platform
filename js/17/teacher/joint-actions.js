const f = document.querySelector("#signup");
const send = () => f.dispatchEvent(new Event("submit", { cancelable: true }));
const $ = (s) => document.querySelector(s);
// шаг 3
$("#name").value = "  Айдай  "; $("#age").value = "15"; $("#course").value = "js"; $("#agree").checked = true; send();
// шаг 4
$("#name").value = ""; send();
// шаг 5
$("#name").value = "Айдай"; $("#age").value = "3"; send();
// шаг 6
$("#age").value = "15"; $("#agree").checked = false; send();
// шаг 7
$("#agree").checked = true; send();
