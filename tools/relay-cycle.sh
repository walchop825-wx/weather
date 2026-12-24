#!/usr/bin/env bash
# One relay pass: fetch every feed into out/ and publish out/ to the data branch as a single commit.
# Run by .github/workflows/ct-traffic.yml every 10 minutes inside one long job. A feed that fails keeps going;
# the next pass tries again, and its last good file stays in out/ (marked stale by the script).
set -u
mkdir -p out
t() { timeout "$1" "${@:2}" || echo "step failed or timed out: ${*:2}"; }
# The data branch as it stands, read through git (raw.githubusercontent.com can serve a copy minutes old)
fetched=0; git fetch -q --depth=1 origin data && fetched=1 || echo "could not fetch the data branch"
# First pass on a new runner: out/ starts empty and the branch is force-pushed as one snapshot, so seed out/
# with the branch's files first; a feed that fails on this pass then keeps its last good file instead of
# vanishing from the branch. --skip-old-files never overwrites anything a pass has already written.
if [ ! -e .relay-seeded ] && [ "$fetched" = 1 ]; then
  git archive FETCH_HEAD | tar -x --skip-old-files -C out && touch .relay-seeded && echo "seeded out/ from the data branch: $(ls out | wc -l) files" || echo "could not seed out/"
fi
t 120 node tools/ct-traffic.mjs
t 120 node tools/ct-outages.mjs
t 120 node tools/closings.mjs
# last camera list: out/ (last pass or the seed), else the data branch
rm -f prev-cams.json
if [ -s out/cams.json ]; then cp out/cams.json prev-cams.json; elif [ "$fetched" = 1 ]; then git show FETCH_HEAD:cams.json > prev-cams.json 2>/dev/null || rm -f prev-cams.json; fi
rm -f out/cams.json
t 120 node tools/cameras.mjs
[ -f out/cams.json ] || { [ -s prev-cams.json ] && cp prev-cams.json out/cams.json; } || true
t 120 node tools/tropical.mjs
t 120 node tools/faa.mjs
t 120 node tools/rail.mjs
t 120 node tools/launches.mjs
t 240 python3 tools/radar_extras.py
# publish (single commit, so the branch never grows); an empty out/ (nothing seeded, every feed failed) is never pushed
if [ -z "$(ls -A out | grep -v '^\.git$')" ]; then echo "out/ is empty; not publishing"; exit 0; fi
( cd out && rm -rf .git && git init -q -b data \
  && git config user.name "CT traffic relay" && git config user.email "41898282+github-actions[bot]@users.noreply.github.com" \
  && git add -A && git commit -qm "CT data $(date -u +%FT%TZ)" \
  && git push -qf "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" data:data ) || echo "publish failed"
