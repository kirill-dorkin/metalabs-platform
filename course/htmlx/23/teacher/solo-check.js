// Куда уходит запись, телефон, группа времени, поле о музыке (окно записи)
step(1);
log('запись уходит: ' + attr('form', 'action') + ' · в адресе ' + (attr('form', 'method').toLowerCase() === 'post' ? 'данных нет' : 'видно всё, что ввели'));
step(2);
log('телефон: ' + attr('input[name="phone"]', 'pattern') + ' · обязательный: ' + (attr('input[name="phone"]', 'required') === '—' ? 'нет' : 'да'));
step(3);
log('группа: ' + text('fieldset legend') + ' · вариантов ' + count('fieldset input[type="radio"]'));
step(4);
log('большое поле: ' + count('textarea') + ' · name ' + attr('textarea', 'name') + ' · строк ' + attr('textarea', 'rows') + ' · внутри подписи: ' + (count('label textarea') ? 'да' : 'нет'));
