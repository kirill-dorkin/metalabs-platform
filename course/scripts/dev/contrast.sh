#!/bin/zsh
# Проверка контраста текста урока в headless Chrome: ./scripts/dev/contrast.sh js/20
# Нужен сервер: cd ~/metalabs-platform/course && python3 -m http.server 3180
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1920,1080 --virtual-time-budget=20000 --dump-dom "http://localhost:3180/$1/?contrast" 2>/dev/null \
  | grep -o 'data-contrast="[^"]*"' | sed -e 's/^data-contrast="//' -e 's/"$//' -e 's/&quot;/"/g' -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&amp;/\&/g'
