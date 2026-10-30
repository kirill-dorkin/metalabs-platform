// Классы в HTML и итоговые стили — по шагам ТЗ
log('треков: ' + count('.playlist .playlist__track'));
log('играет: ' + text('.playlist__track--active .playlist__name'));
log('название: ' + css('.playlist__name', 'font-weight'));
log('длительность: ' + css('.playlist__time', 'color') + ' · ' + css('.playlist__time', 'font-size'));
log('фон активного: ' + css('.playlist__track--active', 'background-color'));
log('название активного: ' + css('.playlist__track--active .playlist__name', 'color'));
