// Куда уходит запись, телефон, группа времени, поле о музыке
step(1);
log('запись уходит: ' + attr('form', 'action'));
step(2);
log('телефон: ' + attr('#phone', 'pattern') + ' · обязательный: ' + (attr('#phone', 'required') === '—' ? 'нет' : 'да'));
step(3);
log('группа: ' + text('fieldset legend') + ' · вариантов ' + count('fieldset input[type="radio"]'));
step(4);
log('большое поле: ' + count('textarea') + ' · name ' + attr('textarea', 'name') + ' · строк ' + attr('textarea', 'rows') + ' · подпись «' + text('label[for="music"]') + '»');
