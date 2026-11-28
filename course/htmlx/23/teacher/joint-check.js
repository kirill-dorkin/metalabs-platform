// Куда уходит заявка, правила полей, группа дат, большое поле, ошибка и запрет в поле
step(1);
log('заявка уходит: ' + attr('form', 'action'));
step(2);
log('имя: не короче ' + attr('#name', 'minlength') + ' · телефон: ' + attr('#phone', 'pattern') + ' · обязательный: ' + (attr('#phone', 'required') === '—' ? 'нет' : 'да'));
step(3);
log('группа: ' + text('fieldset legend') + ' · полей в группе ' + count('fieldset input'));
step(4);
log('пожелания: ' + count('form textarea') + ' поле · name ' + attr('textarea', 'name') + ' · строк ' + attr('textarea', 'rows') + ' · до ' + attr('textarea', 'maxlength') + ' · подпись «' + text('label[for="wishes"]') + '»');
step(5);
log('рамка с ошибкой: ' + hover('#phone', 'border-color', 1200, 'user-invalid') + ' · сразу: ' + hover('#phone', 'border-color', 1200, 'invalid'));
step(6);
log('выключенное поле: ' + hover('#promo', 'background-color', 1200, 'disabled'));
