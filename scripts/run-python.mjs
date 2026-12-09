#!/usr/bin/env node
// Runs a command with the backend's virtualenv Python, on macOS, Linux or Windows,
// so `npm run dev:api` works without activating the venv first.
//   node scripts/run-python.mjs manage.py runserver
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const backend = join(dirname(fileURLToPath(import.meta.url)), "..", "backend");
const candidates = [
  join(backend, ".venv", "bin", "python"),
  join(backend, ".venv", "Scripts", "python.exe"),
];
const python = candidates.find(existsSync);

if (!python) {
  console.error(
    "\nNo virtualenv found at backend/.venv.\n" +
      "Create it first (one time):\n" +
      "  cd backend\n" +
      "  python3 -m venv .venv        (Windows: py -m venv .venv)\n" +
      "  .venv/bin/pip install -r requirements.txt   (Windows: .venv\\Scripts\\pip install -r requirements.txt)\n",
  );
  process.exit(1);
}

const result = spawnSync(python, process.argv.slice(2), { cwd: backend, stdio: "inherit" });
process.exit(result.status ?? 1);
