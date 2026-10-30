# runmigr <lesson dir> <part> — миграции + сид + проверка, как в verify.mjs
L=$1; P=$2; T=$(mktemp -d ~/metalabs-platform/course/.verify-tmp-XXXX); cp -R $L/teacher/$P-solution/. $T/; cp $L/materials/$P/tsconfig.json $T/; echo '{}' > $T/package.json
cd $T; export DATABASE_URL=file:./verify.db
~/metalabs-platform/course/node_modules/.bin/prisma migrate reset --force --skip-seed --schema prisma/schema.prisma >/dev/null 2>&1 || echo "!! migrate"
~/metalabs-platform/course/node_modules/.bin/tsc -p . | head -5; node dist/seed.js; node dist/check.js; cd /; rm -rf $T
