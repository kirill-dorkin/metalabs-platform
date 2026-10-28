const $ = (s) => document.querySelector(s);
const send = () => $("#signup").dispatchEvent(new Event("submit", { cancelable: true }));
// ── HELPERS END ──
send();
$("#name").value = "Айдай"; $("#age").value = "15"; $("#agree").checked = true; send();
$("#course").value = "python"; $("#course").dispatchEvent(new Event("change"));
$("#name").value = "Эмир"; $("#name").dispatchEvent(new Event("input"));
