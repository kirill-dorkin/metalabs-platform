const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent.trim().startsWith(t));
// страница ещё раз с другими данными: число, вписанное руками, и "card" вместо styles.card так видны. Работает только в автопроверке (в verify.mjs __ok пустой)
const again = (id, make) => {
  let box = document.getElementById(id);
  if (!box) {
    box = document.createElement("div");
    box.id = id;
    document.body.append(box);
    const root = __mod("react-dom/client").createRoot(box);
    __mod("react-dom").flushSync(() => root.render(make(__mod("react").createElement)));
  }
  return box;
};
const find = (el, ok) => (!el || typeof el !== "object" ? null : Array.isArray(el) ? el.map((x) => find(x, ok)).find(Boolean) : ok(el) ? el : find(el.props && el.props.children, ok));
const footer = (box) => { const el = box.querySelector("footer"); return el ? el.textContent : "нет <footer>"; };
// ── HELPERS END ──
// ── STEP 1 ──
__count("article", 3);
__see("article h3", "Наушники");
__see("article h3", "Чайник");
__see("article h3", "Колонка");
// ── STEP 2 AFTER 1 ──
__see(card("Наушники").querySelector(".price"), "2500 сом");
__see(card("Чайник").querySelector(".price"), "1800 сом");
__see(card("Колонка").querySelector(".price"), "3200 сом");
// ── STEP 3 AFTER 1 2 ──
__expect(card("Наушники").querySelector(".price s"), "3000");
__expect(card("Колонка").querySelector(".price s"), "4000");
__expect(card("Чайник").querySelector(".price"), "1800 сом");
__count(".price s", 2);
// ── STEP 4 AFTER 1 ──
__count(".notice", 1);
__see(card("Чайник").querySelector(".notice b"), "Нет в наличии");
__see(card("Чайник").querySelector(".notice"), "Ждём в пятницу");
// ── STEP 5 AFTER 1 ──
__count('article[class*="card"]', 3);
__count('article h3[class*="title"]', 3);
__ok("файл ProductCard.module.css подключён через import, в нём есть классы .card и .title", () => [...document.querySelectorAll("style")].some((s) => s.textContent.includes(".card") && s.textContent.includes(".title")) || "стилей .card и .title на странице нет");
// ── STEP 7 ──
__expect("footer", "В наличии: 2 шт.");
// ── STEP 6 AFTER 1 ──
__count("article button:disabled", 1);
__see(card("Чайник").querySelector("button:disabled"), "В корзину");
card("Наушники").querySelector("button").click();
card("Колонка").querySelector("button").click();
// ── STEP 5 AFTER 1 ──
__ok("классы взяты из styles: styles.card и styles.title", () => { const m = __mod("src/components/ProductCard.module.css").default; m.card = "new-card"; m.title = "new-title"; return again("css", (h) => h(__mod("src/App.tsx").default)).querySelectorAll("article.new-card h3.new-title").length === 3 || "className написан без styles"; });
// ── STEP 7 ──
__ok("чайник появился в наличии: «В наличии: 3 шт.»", () => { __mod("src/products.ts").products[1].inStock = true; const mine = footer(again("more", (h) => h(__mod("src/App.tsx").default))); return __same(mine, "В наличии: 3 шт.") || mine; });
__ok("unit не передали: «В наличии: 5 шт.»", () => { const el = find(__mod("src/App.tsx").default(), (x) => x.props && "count" in x.props); const mine = el ? footer(again("plain", (h) => h(el.type, { count: 5 }))) : "в App нет компонента с count"; return __same(mine, "В наличии: 5 шт.") || mine; });
__ok("unit передали: «В наличии: 5 коробок»", () => { const el = find(__mod("src/App.tsx").default(), (x) => x.props && "count" in x.props); const mine = el ? footer(again("unit", (h) => h(el.type, { count: 5, unit: "коробок" }))) : "в App нет компонента с count"; return __same(mine, "В наличии: 5 коробок") || mine; });
