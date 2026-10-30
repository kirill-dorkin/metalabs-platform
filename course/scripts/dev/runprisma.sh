# runprisma <lesson dir> <part> — как runnest, но с базой Prisma
L=$1; P=$2; T=$(mktemp -d ~/metalabs-platform/course/.verify-tmp-XXXX); cp -R $L/teacher/$P-solution/. $T/; cp $L/materials/$P/tsconfig.json $T/; echo '{}' > $T/package.json
(cd $T && DATABASE_URL=file:./verify.db ~/metalabs-platform/course/node_modules/.bin/prisma db push --force-reset --schema prisma/schema.prisma >/dev/null 2>&1; ~/metalabs-platform/course/node_modules/.bin/tsc -p . | head -5 && DATABASE_URL=file:./verify.db node dist/check.js); rm -rf $T
