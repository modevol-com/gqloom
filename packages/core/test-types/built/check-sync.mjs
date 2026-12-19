// Fails when register.cts is no longer a copy of ../register/register.ts
// (apart from its 3-line header).
import { readFileSync } from "node:fs"

const read = (path) =>
  readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n")
const cts = read("./register.cts").split("\n").slice(3).join("\n")
const ts = read("../register/register.ts")
if (cts !== ts) {
  process.stderr.write(
    "test-types/built/register.cts is out of sync with test-types/register/register.ts\n"
  )
  process.exit(1)
}
