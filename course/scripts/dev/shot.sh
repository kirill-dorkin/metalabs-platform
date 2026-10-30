#!/bin/zsh
# Скриншот слайда: ./scripts/dev/shot.sh html/01 <слайд> <шаг 0..> <light|dark> out.png
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1920,1080 --virtual-time-budget=6000 --screenshot="$5" "http://localhost:3180/$1/?theme=$4&step=$3#$2" >/dev/null 2>&1
