// Готово заранее: читает файлы проекта и пишет, что каждый отдаёт и что берёт
async function showMap() {
  const rows = [];
  for (const file of ["dice.js", "score.js", "main.js"]) {
    const code = await (await fetch(file)).text();
    const gives = [...code.matchAll(/^export (?:default )?(?:function|const|let) (\w+)/gm)].map((m) => m[1]);
    const takes = [...code.matchAll(/^import (.+) from/gm)].map((m) => m[1].replace(/[{}]|\* as/g, "").trim());
    const names = [...gives, ...takes].map((name) => `<code>${name}</code>`).join("");
    const word = takes.length ? "берёт" : "отдаёт";
    rows.push(`<li data-file="${file}"><b>${file}</b><span>${names ? word + names : "пока пусто"}</span></li>`);
  }
  document.querySelector("#map").innerHTML = rows.join("");
}
showMap();
