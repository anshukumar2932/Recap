import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const dist = new URL("../dist", import.meta.url).pathname;

function total(dir) {
  return readdirSync(dir).reduce((sum, name) => {
    const path = join(dir, name);
    return sum + (statSync(path).isDirectory() ? total(path) : statSync(path).size);
  }, 0);
}

test("the built extension stays under 1 MB", { skip: !existsSync(dist) && "build first (npm run build)" }, () => {
  assert.ok(total(dist) < 1_000_000, `dist is ${total(dist)} bytes`);
});
