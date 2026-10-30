// JavaScript #15 · Самостоятельно · Профиль игрока — решение
const nick = document.querySelector("#nick");
nick.textContent = "NightFox";
console.log(nick.textContent);

const profile = document.querySelector(".profile");
const level = document.querySelector("#level");
level.textContent = Number(profile.dataset.level) + 1;
console.log(level.textContent);

const status = document.querySelector("#status");
status.textContent = "онлайн";
status.classList.add("online");
console.log(status.className);

const avatar = document.querySelector("#avatar");
avatar.src = "img/pro.svg";
avatar.alt = "Аватар NightFox";
console.log(avatar.alt);

const link = document.querySelector("#link");
link.href = "https://twitch.tv/nightfox";
console.log(link.getAttribute("href"));

document.querySelectorAll(".badge").forEach((b) => b.classList.toggle("earned"));
console.log(document.querySelectorAll(".earned").length);

nick.style.color = "gold";
console.log(nick.style.color);

const ban = document.querySelector("#ban");
ban.disabled = true;
console.log(ban.disabled);
