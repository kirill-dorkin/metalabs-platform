// Забыть ученика на этом устройстве (02.01): общий компьютер, вышел один, сел другой. Одно место на все страницы: новый ключ,
// по которому страницы узнают ученика, добавляется сюда. Стираются только указатели «кто здесь»; сделанное остаётся: ответы теста
// на сервере, черновики практики, проекта и тренажёра Git лежат под именем своего ученика (mlp_who), ответы итогового под ключом попытки.
const KEYS = ['mlp_me', 'mlp_acc', 'mlp_who', 'mlp_device', 'ml-pc-device', 'mlq_token', 'mlq_name', 'mlp_token', 'mlp_path'];
const STARTS = ['ml_me:', 'ml_place:', 'ml_vpn:', 'ml_prep_seen:', 'ml_att_skip:', 'ml_away:', 'mlp_missed_'];

export function forgetStudent() {
  // никто не входил, урок смотрели гостем: номер устройства остаётся, по нему сервер отдаёт время гостя тому, кто сейчас входит
  // (accounts.js knowDevice). Раньше номер стирался первым, и время гостя не засчитывалось никому
  let guest = false;
  try { guest = !['mlp_me', 'mlp_acc', 'mlp_who'].some((k) => window.localStorage.getItem(k)); } catch { /* браузер без памяти */ }
  for (const box of ['localStorage', 'sessionStorage']) {
    try { for (const k of Object.keys(window[box])) if ((KEYS.includes(k) && !(guest && k === 'mlp_device')) || STARTS.some((s) => k.startsWith(s))) window[box].removeItem(k); } catch { /* браузер без памяти */ }
  }
}
// «Выйти»: вместе с учеником забываем и родителя, иначе вместо входа открывался его кабинет
export function forgetAll() {
  forgetStudent();
  try { ['mlp_par', 'mlp_par_kid'].forEach((k) => localStorage.removeItem(k)); } catch { /* браузер без памяти */ }
}
