#!/bin/bash
# 비교표에 넣을 멈춘 그림 15장을 헤드리스 크롬으로 캡처한다.
set -e
cd "$(dirname "$0")"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p out/thumbs
for r in room alley office rain event; do
  for k in a b c; do
    if [ "$r" = event ]; then size=358,240; t=3.82; else size=390,844; t=3; fi
    "$CH" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --force-device-scale-factor=1 \
      --window-size=$size --virtual-time-budget=9000 --screenshot="$PWD/out/thumbs/$r-$k.png" "file://$PWD/out/compare.html#solo=$r-$k@$t" >/dev/null 2>&1
    sips -s format jpeg -s formatOptions 82 "out/thumbs/$r-$k.png" --out "out/thumbs/$r-$k.jpg" >/dev/null && rm "out/thumbs/$r-$k.png"
    echo "$r-$k"
  done
done
