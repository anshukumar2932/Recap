#!/usr/bin/env bash
# OPTIONAL: point every page's share image (og:image / twitter:image / structured data) at the PNG.
# LinkedIn and Facebook link previews are unreliable with WebP images.
# Run from the repo root AFTER copying docs/assets/recap-og.png into place.
set -euo pipefail
test -f docs/assets/recap-og.png || { echo "docs/assets/recap-og.png is missing"; exit 1; }
grep -rl "recap-og.webp" docs --include=*.html --include=*.js --include=*.json --include=*.txt \
  | xargs sed -i 's/recap-og\.webp/recap-og.png/g'
sed -i 's#content="image/webp"#content="image/png"#g' $(grep -rl 'og:image:type' docs --include=*.html) 2>/dev/null || true
echo "Done. Now run: npm test   (if a test still expects recap-og.webp, update that test too)"
