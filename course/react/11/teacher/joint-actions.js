const slice = () => __mod("src/cartSlice.ts");
const latte = { id: 1, title: "Латте", price: 250 };
// ── HELPERS END ──
// ── STEP 1 ──
__ok("начальное состояние: items — пустой массив, promo — null", () => { const s = slice().default(undefined, { type: "?" }); return (Array.isArray(s.items) && !s.items.length && s.promo === null) || JSON.stringify(s); });
// ── STEP 2 ──
__ok("после двух add(Латте) в корзине одна строка, qty: 2", () => { const { default: r, add } = slice(); const s = r(r(undefined, add(latte)), add(latte)); return (s.items.length === 1 && s.items[0].qty === 2) || JSON.stringify(s); });
