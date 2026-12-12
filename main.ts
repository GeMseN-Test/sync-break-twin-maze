// SYNC//BREAK hand-in: copy the static game and its screenshots to the
// output directory, then write the dossier the judge reads. The same
// bytes come out on every run: file order is sorted and nothing here
// reads the clock, the network or the environment beyond the output path.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(output, { recursive: true });
cpSync(join(root, "game"), join(output, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(output, "screenshots"), { recursive: true });

const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(output, "dossier.json"), dossier);
console.log("SYNC//BREAK hand-in complete: game/ + screenshots/ + dossier.json -> " + output);
