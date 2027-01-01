// Готовая часть: всё, что вы вывели в консоль, звучит ещё и в громкой связи на странице
{
  const toConsole = console.log;
  window.said = [];
  console.log = (...words) => {
    toConsole(...words);
    said.push(words);
  };
}
