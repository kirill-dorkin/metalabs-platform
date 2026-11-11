#!/bin/zsh
# Прогон Git-урока «как ученик»: распаковать materials/<part>.zip и выполнить решение учителя.
# ./scripts/dev/gitzip.sh html/14  → печатает вывод каждого part (сравнить с «Проверкой»)
cd "$(dirname $0)/../.."
for part in joint solo homework; do
  z=$1/materials/$part.zip; sh=$PWD/$1/teacher/$part-solution.sh
  [ -f $z ] && [ -f $sh ] || continue
  T=$(mktemp -d); mkdir $T/home; (cd $T && unzip -q $PWD/$z 2>/dev/null || unzip -q "$OLDPWD/$z")
  rm -f $T/$part/TASK.md
  out=$(cd $T/$part && env -i PATH=$PATH HOME=$T/home LC_ALL=C GIT_CONFIG_NOSYSTEM=1 bash $sh 2>&1 | sed 's/^ *//')
  exp=$1/teacher/$part-expect.txt
  [ -f $exp ] && want=$(sed 's/^ *//' $exp) || want=$(awk '/── ШАГ/{f=1} f' $1/materials/$part/TASK.md | python3 -c "
import sys,re
lines=sys.stdin.read().split('\n'); out=[]; i=0
while i<len(lines):
  m=re.match(r'^\s*Проверка:\s?(.*)$',lines[i])
  if m:
    if m.group(1).strip(): out.append(m.group(1).strip())
    start=lines[i].index(':',lines[i].index('Проверка'))+2
    while i+1<len(lines):
      n=lines[i+1]; mm=re.match(r'^(\s+)(\S.*)$',n)
      if not mm or n.index(mm.group(2))<start or re.match(r'^(──|Что|Подсказка|Проверка):?',mm.group(2)): break
      out.append(mm.group(2).strip()); i+=1
  i+=1
print('\n'.join(out))")
  [ "$out" = "$want" ] && echo "✓ zip $1 $part" || { echo "✗ zip $1 $part"; diff <(echo "$want") <(echo "$out") | head; }
  rm -rf $T
done
