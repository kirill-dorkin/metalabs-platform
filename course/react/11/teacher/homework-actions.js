// редьюсер и действия среза: как бы ученик ни назвал их в export
const mod = (name) => { const m = __mod("src/" + name + ".ts"), all = [m.default, ...Object.values(m)], slice = all.find((v) => v && v.reducer && v.actions); return { ...slice?.actions, ...m, default: typeof m.default === "function" ? m.default : slice?.reducer }; };
const filled = () => { const { default: r, added } = mod("cartSlice"); return [1, 1, 4].reduce((s, id) => r(s, added(id)), undefined); };
const shop = (price, qty) => ({ products: [{ id: 7, title: "Лампа", price: 900 }, { id: 9, title: "Мяч", price }], cart: qty ? [{ id: 9, qty }] : [], user: { name: null } });
// ── HELPERS END ──
// ── STEP 1 ──
__ok("в сторе есть срез user", () => { const k = Object.keys(__mod("src/store.ts").store.getState()); return k.includes("user") || k.join(", "); });
// ── STEP 2 AFTER 1 ──
__ok("priceChanged меняет цену только у товара с этим id", () => { const { default: r, priceChanged } = mod("productsSlice"); const a = r(undefined, { type: "?" }), s = r(a, priceChanged({ id: 4, price: 1 })), no = r(a, priceChanged({ id: 99, price: 1 })); return (s.length === 4 && s.every((p, i) => p.price === (p.id === 4 ? 1 : a[i].price)) && JSON.stringify(no) === JSON.stringify(a)) || JSON.stringify(s); });
// ── STEP 3 AFTER 1 ──
__ok("added(1) дважды и added(4) → [{ id: 1, qty: 2 }, { id: 4, qty: 1 }]", () => { const s = filled(); return (s.length === 2 && s[0].id === 1 && s[0].qty === 2 && s[1].id === 4 && s[1].qty === 1) || JSON.stringify(s); });
__ok("в строке корзины только id и qty", () => { const s = filled(); return s.every((l) => Object.keys(l).sort().join() === "id,qty") || JSON.stringify(s); });
// ── STEP 4 AFTER 3 ──
__ok("selectCount складывает qty: 3 мяча → 3", () => { const n = mod("cartSlice").selectCount(shop(100, 3)); return n === 3 || String(n); });
// ── STEP 5 AFTER 2 3 ──
__ok("selectLines: title, qty, sum · selectTotal: 200", () => { const { selectLines, selectTotal } = mod("cartSlice"); const s = shop(100, 2), l = selectLines(s)[0]; return (l.title === "Мяч" && l.qty === 2 && l.sum === 200 && selectTotal(s) === 200) || JSON.stringify([l, selectTotal(s)]); });
// ── STEP 6 AFTER 2 5 ──
// ── STEP 7 AFTER 3 4 ──
__ok("после loggedOut() корзина пустая", () => { const s = mod("cartSlice").default(filled(), mod("userSlice").loggedOut()); return s.length === 0 || JSON.stringify(s); });
// ── STEP 8 AFTER 4 5 7 ──
__ok("доставка: пустая корзина 0, товаров на 4999 сом 300, на 5000 сом 0", () => { const { selectDelivery } = mod("cartSlice"); const r = [selectDelivery(shop(1, 0)), selectDelivery(shop(4999, 1)), selectDelivery(shop(2500, 2))]; return r.join() === "0,300,0" || r.join(", "); });
