document.querySelector("#switch").click();
document.querySelector("#switch").click();
document.querySelectorAll(".color")[1].click();
const n = document.querySelector("#name");
n.value = "Айдай";
n.dispatchEvent(new Event("input"));
n.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
document.querySelector("#lamp").dispatchEvent(new MouseEvent("dblclick"));
