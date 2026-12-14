#!/usr/bin/env bash
# One relay pass: fetch every feed into out/ and publish out/ to the data branch as a single commit.
# Run by .github/workflows/ct-traffic.yml every 10 minutes inside one long job. A feed that fails keeps going;
# the next pass tries again.
set -u
mkdir -p out
t() { timeout "$1" "${@:2}" || echo "step failed or timed out: ${*:2}"; }
t 120 node tools/ct-traffic.mjs
t 120 node tools/ct-outages.mjs
t 120 node tools/closings.mjs
# last camera list, read through git (raw.githubusercontent.com can serve a copy minutes old)
rm -f out/cams.json prev-cams.json
git fetch -q --depth=1 origin data && git show FETCH_HEAD:cams.json > prev-cams.json || true
t 120 node tools/cameras.mjs
[ -f out/cams.json ] || { [ -s prev-cams.json ] && cp prev-cams.json out/cams.json; } || true
t 120 node tools/tropical.mjs
t 120 node tools/faa.mjs
t 120 node tools/rail.mjs
t 120 node tools/launches.mjs
t 240 python3 tools/radar_extras.py
# publish (single commit, so the branch never grows)
( cd out && rm -rf .git && git init -q -b data \
  && git config user.name "CT traffic relay" && git config user.email "41898282+github-actions[bot]@users.noreply.github.com" \
  && git add -A && git commit -qm "CT data $(date -u +%FT%TZ)" \
  && git push -qf "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" data:data ) || echo "publish failed"
