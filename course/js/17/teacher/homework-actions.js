const $ = (s) => document.querySelector(s);
const send = () => $("#order").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
const fill = (s, text) => { $(s).value = text; $(s).dispatchEvent(new Event("input", { bubbles: true })); };
const tick = (s) => { $(s).checked = true; $(s).dispatchEvent(new Event("input", { bubbles: true })); };
// шаги 2 и 3
fill("#phone", "+996555123456"); send();
// шаг 4
tick("[value=card]"); fill("#qty", "2"); fill("#address", "Токтогула 10"); fill("#phone", "0555123456"); send();
fill("#phone", "+99655512345"); send();
// шаг 5
fill("#phone", "+996555123456"); fill("#qty", "0"); send();
fill("#qty", "11"); send();
// шаг 6
fill("#qty", "10"); fill("#address", "   "); send();
// шаг 7: первый заказ, потом второй в очищенной форме
fill("#address", "Токтогула 10"); tick("#gift"); send();
fill("#phone", "+996555123456"); fill("#qty", "1"); fill("#delivery", "pickup"); tick("[value=cash]"); send();
