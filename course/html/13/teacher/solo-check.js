// Поля формы и подписи — по шагам ТЗ
const need = (sel) => ($(sel) && $(sel).hasAttribute('required') ? 'обязательное' : 'необязательное');
const fields = $$('input, select, textarea');
const linked = fields.filter((f) => f.closest('label') || (f.id && $('label[for="' + f.id + '"]'))).length;
log('почта: ' + attr('#email', 'type') + ' · ' + need('#email'));
log('пароль: ' + attr('#password', 'type') + ' · минимум ' + attr('#password', 'minlength'));
log('запомнить: ' + attr('#remember', 'type'));
log('полей с подписями: ' + linked + ' из ' + fields.length);
log('кнопка: ' + text('button[type="submit"]'));
log('в фокусе: ' + hover('#email', 'border-color', 1200, 'focus'));
