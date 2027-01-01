// Куда уходит заявка, правила полей, группа дат, большое поле, ошибка и запрет в поле (окно брони)
step(1);
log('заявка уходит: ' + attr('form', 'action') + ' · в адресе ' + (attr('form', 'method').toLowerCase() === 'post' ? 'данных нет' : 'видно всё, что ввели'));
step(2);
log('имя: не короче ' + attr('input[name="name"]', 'minlength') + ' · телефон: ' + attr('input[name="phone"]', 'pattern') + ' · обязательный: ' + (attr('input[name="phone"]', 'required') === '—' ? 'нет' : 'да'));
step(3);
log('группа: ' + text('fieldset legend') + ' · полей в группе ' + count('fieldset input'));
step(4);
log('пожелания: ' + count('form textarea') + ' поле · name ' + attr('textarea', 'name') + ' · строк ' + attr('textarea', 'rows') + ' · до ' + attr('textarea', 'maxlength') + ' · внутри подписи: ' + (count('label textarea') ? 'да' : 'нет'));
step(5);
log('рамка с ошибкой: ' + hover('input[name="phone"]', 'border-color', 1200, 'user-invalid') + ' · сразу: ' + hover('input[name="phone"]', 'border-color', 1200, 'invalid'));
step(6);
log('выключенное поле: ' + hover('input[name="promo"]', 'background-color', 1200, 'disabled'));
