// редьюсер и действия среза: как бы ученик ни назвал их в export
const mod = (name) => { const m = __mod("src/" + name + ".ts"), all = [m.default, ...Object.values(m)], slice = all.find((v) => v && v.reducer && v.actions); return { ...slice?.actions, ...m, default: typeof m.default === "function" ? m.default : slice?.reducer }; };
const filled = () => { const { default: r, added } = mod("cartSlice"); return [1, 1, 4].reduce((s, id) => r(s, added(id)), undefined); };
// ── HELPERS END ──
// ── STEP 1 ──
__ok("в срезе четыре товара, priceChanged меняет цену", () => { const { default: r, priceChanged } = mod("productsSlice"); const s = r(undefined, priceChanged({ id: 4, price: 1 })); return (s.length === 4 && s.find((p) => p.id === 4).price === 1) || JSON.stringify(s); });
// ── STEP 2 ──
__ok("added(1) дважды и added(4) → [{ id: 1, qty: 2 }, { id: 4, qty: 1 }]", () => { const s = filled(); return (s.length === 2 && s[0].id === 1 && s[0].qty === 2 && s[1].qty === 1) || JSON.stringify(s); });
__ok("removed(1) убирает строку, cleared() очищает корзину", () => { const { default: r, removed, cleared } = mod("cartSlice"); const a = r(filled(), removed(1)), b = r(filled(), cleared()); return (a.length === 1 && b.length === 0) || JSON.stringify([a, b]); });
// ── STEP 3 ──
__ok('loggedIn("Айпери") записывает имя, loggedOut() возвращает null', () => { const { default: r, loggedIn, loggedOut } = mod("userSlice"); const a = r(undefined, loggedIn("Айпери")), b = r(a, loggedOut()); return (a.name === "Айпери" && b.name === null) || JSON.stringify([a, b]); });
// ── STEP 4 ──
__ok("в сторе три среза: products, cart, user", () => { const k = Object.keys(__mod("src/store.ts").store.getState()); return ["products", "cart", "user"].every((x) => k.includes(x)) || k.join(", "); });
// ── STEP 5 AFTER 2 3 ──
__ok("после loggedOut() корзина пустая", () => { const s = mod("cartSlice").default(filled(), mod("userSlice").loggedOut()); return s.length === 0 || JSON.stringify(s); });
// ── STEP 6 ──
__ok("selectLines: title, qty, sum · selectTotal: 5000 · selectCount: 2", () => { const { selectLines, selectTotal, selectCount } = mod("cartSlice"); const s = { products: [{ id: 1, title: "Наушники", price: 2500 }], cart: [{ id: 1, qty: 2 }], user: { name: null } }; const l = selectLines(s)[0]; return (l.title === "Наушники" && l.qty === 2 && l.sum === 5000 && selectTotal(s) === 5000 && selectCount(s) === 2) || JSON.stringify([selectLines(s), selectTotal(s), selectCount(s)]); });
