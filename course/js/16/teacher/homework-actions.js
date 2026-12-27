const plus = document.querySelector("#plus");
plus.click(); plus.click(); plus.click();
document.querySelector("#minus").click();
document.querySelector("#reset").click();
document.querySelector("#minus").click();
const favs = document.querySelectorAll(".fav");
favs[0].click(); favs[1].click(); favs[0].click();
document.querySelector("#showFav").click();
document.dispatchEvent(new KeyboardEvent("keydown", { key: "+", code: "NumpadAdd" }));
