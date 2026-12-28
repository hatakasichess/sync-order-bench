#!/bin/sh
# Runs inside the container: applies /patch (if any), adds the hidden tests, prints a JSON report.
# Mounts: /patch (the answer, optional), /hidden (hidden tests), /grader (this folder).
set -u
cd /app
cp -a meter/test /tmp/test
if [ -s /patch ]; then
  patch -p1 < /patch > /tmp/patch.log 2>&1 || { echo '@@REPORT@@{"error":"the patch does not apply"}'; cat /tmp/patch.log >&2; exit 3; }
fi
# The visible tests come from the image: an answer cannot pass by editing them.
EDITED=$(cd /tmp/test && for f in *; do cmp -s "$f" "/app/meter/test/$f" || echo "test/$f"; done)
rm -rf meter/test && cp -a /tmp/test meter/test
cp -r /hidden meter/test/hidden
EDITED="$EDITED" node --test --test-reporter=/grader/reporter.mjs "meter/test/**/*.test.mjs"
