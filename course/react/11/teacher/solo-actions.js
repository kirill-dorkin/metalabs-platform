// редьюсер среза: как бы его ни назвали в export
const red = (name) => { const m = __mod("src/" + name + ".ts"), x = m.default || Object.values(m).find((v) => v && v.reducer) || Object.entries(m).find(([k]) => /reducer$/i.test(k))?.[1]; return x.reducer || x; };
const act = (name, k) => { const m = __mod("src/" + name + ".ts"); return m[k] || Object.values(m).find((v) => v && v.actions).actions[k]; };
const two = () => { const r = red("todosSlice"), added = act("todosSlice", "added"); return r(r(undefined, added("а")), added("б")); };
// ── HELPERS END ──
// ── STEP 1 ──
__ok("после added дважды: две задачи, id 1 и 2, done: false", () => { const s = two(); return (s.length === 2 && s[0].id === 1 && s[1].id === 2 && s[1].text === "б" && s[1].done === false) || JSON.stringify(s); });
// ── STEP 2 AFTER 1 ──
__ok("toggled(2) меняет done, removed(1) убирает задачу", () => { const r = red("todosSlice"), a = r(two(), act("todosSlice", "toggled")(2)), b = r(two(), act("todosSlice", "removed")(1)); return (a[1].done === true && b.length === 1 && b[0].id === 2) || JSON.stringify([a, b]); });
// ── STEP 3 ──
__ok('сначала "all", после changed("done") — "done"', () => { const r = red("filterSlice"), a = r(undefined, { type: "?" }), b = r(a, act("filterSlice", "changed")("done")); return (a === "all" && b === "done") || JSON.stringify([a, b]); });
