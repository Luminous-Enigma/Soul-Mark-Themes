// Compares a host web app's copy of the engine with this one. Exit 0: the same. Exit 1: they differ.
//   node scripts/compare-copy.mjs <host theme folder>
// Kept for the commands people already know; it is `node scripts/sync-engine.mjs check web <folder>`.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const host = process.argv[2];
if (!host) {
  console.error("usage: node scripts/compare-copy.mjs <host theme folder>");
  process.exit(2);
}
const sync = fileURLToPath(new URL("./sync-engine.mjs", import.meta.url));
process.exit(spawnSync("node", [sync, "check", "web", host], { stdio: "inherit" }).status ?? 1);
