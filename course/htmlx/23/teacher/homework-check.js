// Куда и как уходит запись, группа контактов, правила, большое поле, ошибка и запрет
step(1);
log('запись уходит: ' + attr('form', 'action') + ' · способ ' + attr('form', 'method'));
step(2);
log('группа: ' + text('fieldset legend') + ' · полей в группе ' + count('fieldset input'));
step(3);
log('имя: не короче ' + attr('#name', 'minlength') + ' · телефон: ' + attr('#phone', 'pattern') + ' · обязательный: ' + (attr('#phone', 'required') === '—' ? 'нет' : 'да'));
step(4);
log('большое поле: ' + count('textarea') + ' · name ' + attr('textarea', 'name') + ' · строк ' + attr('textarea', 'rows') + ' · до ' + attr('textarea', 'maxlength'));
step(5);
log('рамка с ошибкой: ' + hover('#phone', 'border-color', 1200, 'user-invalid') + ' · сразу: ' + hover('#phone', 'border-color', 1200, 'invalid'));
log('выключенное поле: ' + hover('#gift', 'background-color', 1200, 'disabled'));
