// Renders every story illustration into playtest-out/cg-*.html for visual review.
import fs from 'node:fs';
import { CG_IDS, cg } from '../src/ui/cg';
fs.mkdirSync('playtest-out', { recursive: true });
for (const id of CG_IDS)
  fs.writeFileSync(`playtest-out/cg-${id}.html`, `<html><body style="margin:0;font-family:sans-serif"><svg viewBox="0 0 1600 900" width="1600" height="900">${cg(id)}</svg></body></html>`);
