// Свойства flex — по шагам ТЗ
log('профиль: ' + [css('.profile', 'display'), css('.profile', 'align-items'), 'gap ' + css('.profile', 'gap')].join(' · '));
log('аватар: ' + css('.profile__avatar', 'width') + ' × ' + css('.profile__avatar', 'height') + ' · ' + css('.profile__avatar', 'justify-content') + ' · ' + css('.profile__avatar', 'align-items'));
log('кнопки: ' + css('.actions', 'display') + ' · gap ' + css('.actions', 'gap'));
log('кнопка: grow ' + css('.actions__button', 'flex-grow') + ' · текст ' + css('.actions__button', 'text-align'));
