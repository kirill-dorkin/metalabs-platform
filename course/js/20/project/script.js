// Ваша часть. Рецепт и набор ягод уже готовы, продукты лежат в файле bar.js
const recipe = { title: "Розовый закат", layers: [milk, strawberry, mango] };
const berries = [strawberry, cherry, blueberry];

// ▸ 1
const { title, layers, topping = "мята" } = recipe;
showTitle(title, topping);
// ◂

// ▸ 2
let mix = [...layers];
function update() {
  showGlass(mix);
  showList(mix.map(({ name, price }) => name + ": " + price));
}
update();
// ◂

// ▸ 3
function pour(...items) {
  mix = [...items, ...mix];
  update();
}
onChoose(pour);
// ◂

// ▸ 4
onButton("#sip", () => {
  const [first, ...below] = mix;
  showText("Вы выпили: " + first.name);
  mix = below;
  update();
});
// ◂

// ▸ 5
onButton("#berries", () => pour(...berries));
// ◂
