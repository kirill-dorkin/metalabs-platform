const input = document.querySelector("#guest");
input.value = "Данияр"; document.querySelector("#addGuest").click();
document.querySelector("#addGuest").click();
document.querySelectorAll("#guests li")[1].dispatchEvent(new MouseEvent("dblclick"));
input.value = "Эмир"; input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
