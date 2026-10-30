#!/bin/zsh
# Лист из 4 слайдов (2×2) одним скриншотом: ./scripts/dev/sheet.sh html/01 light "1:0 2:0 9:3 9:6" out.png
# слайд:шаг (шаг с 0). Нужен сервер на :3180.
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP=$(mktemp -d)/sheet.html
{
  echo '<!doctype html><html><body style="margin:0;display:grid;grid-template-columns:960px 960px;grid-auto-rows:540px;background:#888">'
  for item in ${(s: :)3}; do
    s=${item%%:*}; k=${item##*:}
    echo "<iframe src=\"http://localhost:3180/$1/?theme=$2&step=$k#$s\" width=960 height=540 style=\"border:0;outline:1px solid #f0f\"></iframe>"
  done
  echo '</body></html>'
} > $TMP
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1920,1080 --virtual-time-budget=9000 --screenshot="$4" "file://$TMP" >/dev/null 2>&1
