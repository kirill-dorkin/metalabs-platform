# runnest <lesson dir> <part> — собрать решение учителя и запустить check
L=$1; P=$2; T=$(mktemp -d ~/metalabs-platform/course/.verify-tmp-XXXX); cp -R $L/teacher/$P-solution/. $T/; cp $L/materials/$P/tsconfig.json $T/; echo '{}' > $T/package.json
(cd $T && ~/metalabs-platform/course/node_modules/.bin/tsc -p . | head -5 && node dist/check.js); rm -rf $T
