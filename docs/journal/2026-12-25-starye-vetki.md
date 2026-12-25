# 25.12.2026 · Удалены старые ветки на GitHub

Кирилл: «удали эти старые ветки», затем «Удали и их».

## Что сделано
- Удалены ветки на GitHub (и копии на ноутбуке), вся их работа уже была в основной ветке или давно выложена заново:
  `claude/sharp-bell-cayl2w` (`646d4d7cd`), `pechat-koda` (`d090b6039`), `typing-itog` (`671403d98`), `typing-uchitel` (`770f63461`).
  Восстановить: `git push origin <номер>:refs/heads/<имя>`.
- Из `docs/STATUS.md` убран пункт «Три ветки на GitHub: удалить?».

## Дополнение: все остальные ветки
Кирилл: «удали и остальные 27 веток» (27 вместе с основной `main`: её не удаляли, это сайт).
Удалены 26 веток, все целиком входили в основную ветку (ни одного коммита вне `main`); `svyazat-pustye` удалена последней, после выкладки этой записи. На GitHub осталась одна ветка `main`.

- `adresa-bez-reshetki` (`b491d2640`)
- `belyj-tekst` (`ec805b642`)
- `crm-uchenik` (`a1779dff5`)
- `gruppy-knopki` (`4c6e466aa`)
- `gruppy-stroki` (`8852157f6`)
- `hotfix-0-urokov` (`0660f333a`)
- `kabinet-uchenika-menyu` (`038eba0c8`)
- `obedinit-temy` (`686a1387c`)
- `pechat-krasivo` (`538bbf449`)
- `pechataem-kod-v-kit` (`b2cda9e2c`)
- `podmena-uchitelya` (`b955ca912`)
- `probnyj-nachalo` (`684ccac6b`)
- `put-uchitelya` (`ba62cb7b8`)
- `put-uchitelya-2` (`02ae578e5`)
- `resheniya-kirilla` (`24132c213`)
- `signaly-menedzheru` (`f5752b78d`)
- `sorevnovanie` (`62997f9a8`)
- `sovmestnye-gruppy` (`694e8a1a4`)
- `svyazat-pustye` (`9c3bb0a5b`)
- `svyazat-pustye-gmk959` (`db96f90b8`)
- `testovye-ucheniki` (`1d669e3b8`)
- `testovyj-uchenik` (`bf98da673`)
- `uchitel-bez-kodov` (`dffbe1aa1`)
- `urok-stranica` (`9d421de32`)
- `uroki-ponyatno` (`f4e9ebe10`)
- `zagruzka-v-stile` (`595dba98c`)

## Дополнение: ветки на ноутбуке
Кирилл: «удали и локальные ветки на ноутбуке»; про две последние: «План сохрани, реши сам».
- Удалены 30 веток на ноутбуке и 14 старых рабочих копий в `.claude/worktrees/` (у всех копий не было несохранённых изменений). Ноутбук на `main`, как GitHub.
- `claude/nice-neumann-52b21b` (`8a168a341`, копия базы всех таблиц): то же сделано и выложено 01.12 (журнал `2026-12-01-kopiya-bazy.md`).
- `react-programma` (`0c0202a30`): план программы React перенесён в `SPEC.md` §7.37 (номер 7.30 занят), вместе с пунктом «Ждёт Кирилла» о настоящих случаях. Ветка удалена.
- `app-expo` (`47a7cb766`, правки приложения на Android от 30.11: подписи вкладок, подсветка при печати): приложение с тех пор переделано, файлов, которые правки меняют (`mobile/src/app/speed.tsx`, `mobile/src/components/exercise.tsx`), в основной ветке нет. Решено удалить: переносить нечего.

## Как проверено
- Перед удалением: у `typing-*` нет коммитов вне основной ветки; у двух других — только старая работа по «Печати кода», которая на сайте с 02.12.
- После: `git ls-remote` этих веток не находит.
