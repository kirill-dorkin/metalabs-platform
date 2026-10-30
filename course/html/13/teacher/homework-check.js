// Поля, подписи и стили формы — по шагам ТЗ
const fields = $$('input, select, textarea');
const linked = fields.filter((f) => f.id && $('label[for="' + f.id + '"]')).length;
const radios = $$('input[type="radio"]');
const names = [...new Set(radios.map((r) => r.getAttribute('name')))];
const checked = radios.find((r) => r.hasAttribute('checked'));
log('в строке полей: ' + count('.form__row input') + ' · обязательных: ' + count('.form__row [required]'));
log('мастеров: ' + radios.length + ' · name один: ' + (names.length === 1 ? names[0] : 'разные'));
log('выбран заранее: ' + (checked ? checked.getAttribute('value') : '—'));
log('дата: ' + attr('#date', 'type') + ' · ' + ($('#date') && $('#date').hasAttribute('required') ? 'обязательное' : 'необязательное'));
log('времён: ' + count('#time option'));
log('полей с подписями: ' + linked + ' из ' + fields.length);
log('кнопка: ' + attr('form button', 'type'));
log('форма: ' + css('.form', 'display') + ' · gap ' + css('.form', 'gap'));
log('поле: ' + css('#name', 'width') + ' · скругление ' + css('#name', 'border-radius'));
log('строка на 375px: ' + css('.form__row', 'grid-template-columns', 375));
log('строка на 800px: ' + css('.form__row', 'grid-template-columns', 800));
log('фокус: ' + hover('#name', 'border-color', 1200, 'focus'));
log('кнопка при наведении: ' + hover('button', 'background-color'));
