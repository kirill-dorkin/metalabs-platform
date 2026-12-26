// ═══════════════════════════════════════════════════════════════
//  React #6 · Практика вместе · ТЗ: заказ кофе
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
// ═══════════════════════════════════════════════════════════════

// Тип — перепишите над App:
//   type Drink = "Латте" | "Раф" | "Капучино";


// ── ШАГ 1 · ИМЯ (новое: управляемое поле) ──────────────────────
// Что: <main>, <h1>Заказ кофе</h1>, <form>.
//      const [name, setName] = useState("").
//      <label>Имя <input value={name} onChange={(e) => setName(e.target.value)} /></label>
//      Над формой: <p className="hello">Привет, {name || "гость"}!</p>
// Действие: введите «Айпери».
// Страница: Привет, Айпери!



// ── ШАГ 2 · НАПИТОК (select) ───────────────────────────────────
// Что: const [drink, setDrink] = useState<Drink>("Латте").
//      <select value={drink} onChange={(e) => setDrink(e.target.value as Drink)}>
//      и три <option>: Латте, Раф, Капучино.



// ── ШАГ 3 · КОЛИЧЕСТВО (число из строки) ───────────────────────
// Что: const [quantity, setQuantity] = useState(1).
//      <input type="number" value={quantity}
//        onChange={(e) => setQuantity(Number(e.target.value))} />
// Подсказка: e.target.value — ВСЕГДА строка, даже у type="number".



// ── ШАГ 4 · САХАР (checkbox) ───────────────────────────────────
// Что: const [sugar, setSugar] = useState(false).
//      <label className="check"><input type="checkbox" checked={sugar}
//        onChange={(e) => setSugar(e.target.checked)} /> С сахаром</label>
// Подсказка: у чекбокса — checked и e.target.checked, а не value.



// ── ШАГ 5 · КОММЕНТАРИЙ (textarea + счётчик) ───────────────────
// Что: const [comment, setComment] = useState("").
//      <textarea value={comment} maxLength={100} onChange={…} />
//      <span className="counter">{comment.length} / 100</span>
// Действие: введите «Без пенки».
// Страница: 9 / 100



// ── ШАГ 6 · ПРОВЕРКА ПОЛЕЙ (вычисление) ────────────────────────
// Что: const error = name.trim() === "" ? "Введите имя"
//        : quantity < 1 ? "Минимум 1 чашка" : "";
//      {error && <p className="error">{error}</p>}
//      <button disabled={error !== ""}>Заказать</button>
// Действие: имя «Айпери», количество 0.
// Страница: Минимум 1 чашка (кнопка неактивна)



// ── ШАГ 7 · ОТПРАВКА (onSubmit) ────────────────────────────────
// Что: <form onSubmit={handleSubmit}>. В handleSubmit(e: React.FormEvent):
//        e.preventDefault();  — иначе страница перезагрузится
//        строка заказа: имя · напиток · N шт. · с сахаром / без сахара
//        console.log("Заказ: " + line);
//        setOrders([...orders, { id: orders.length + 1, text: line }]).
//      Состояние: useState<{ id: number; text: string }[]>([]).
//      Под формой — <ul> заказов, key={o.id}.
// Действие: имя «Айпери», количество 2, напиток Раф,
//           нажмите «Заказать».
// Проверка: Заказ: Айпери · Раф · 2 шт. · без сахара



// ── ШАГ 8 · СБРОС ──────────────────────────────────────────────
// Что: функция reset() — все поля к началу (Латте, 1, без сахара, пусто).
//      Вызываем после отправки. И кнопка
//      <button type="button" className="secondary">Очистить</button>.
// Подсказка: без type="button" кнопка в форме ОТПРАВЛЯЕТ форму.
// Действие: имя «Нурлан», отметьте сахар, «Заказать».
// Проверка: Заказ: Нурлан · Латте · 1 шт. · с сахаром
// Страница: Привет, гость! — форма снова пустая
