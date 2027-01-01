// Compares the answers that the landing page shows with the answers of a real Bray toolchain.
//
//   npm run check-program [-- path/to/bray]
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";
import { START, answer } from "../src/cart.mjs";

// Without a path, this is the Bray that the shell would find.
const bray = process.argv[2] ? path.resolve(process.argv[2]) : "bray";
const program = fs.readFileSync("src/cart.bray", "utf8");
const line = `amount = ${START});`;

if (program.split(line).length !== 2) {
  throw new Error(`src/cart.bray must contain "${line}" once.`);
}

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "bray-website-"));
execFileSync(bray, ["init", "cart", "--package", "cart"], { cwd: folder });
const workspace = path.join(folder, "cart");

for (const amount of ["0", "4", "5", "6", "7", "8", "9", "12", "99"]) {
  fs.writeFileSync(path.join(workspace, "src/main.bray"), program.replace(line, `amount = ${amount});`));

  const run = spawnSync(bray, ["run"], { cwd: workspace, encoding: "utf8" });
  const { error, output } = answer(amount);
  const printed = stripVTControlCharacters(`${run.stdout}${run.stderr}`);
  const expected = error ? error.join(" ") : output;

  if (!printed.includes(expected) || (run.status === 0) === Boolean(error)) {
    throw new Error(`For ${amount} sacks, the page says "${expected}", but Bray says:\n${printed}`);
  }

  console.log(`${amount}: ${expected}`);
}

fs.rmSync(folder, { recursive: true });
