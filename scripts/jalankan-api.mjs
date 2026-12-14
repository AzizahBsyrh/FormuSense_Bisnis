// Menjalankan server FastAPI dengan Python dari .venv bila ada,
// sehingga virtual env tidak perlu diaktifkan manual.
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";

const akar = process.cwd();
const kandidat = [
  path.join(akar, ".venv", "Scripts", "python.exe"),
  path.join(akar, ".venv", "bin", "python"),
];
const python =
  kandidat.find((p) => existsSync(p)) ??
  (process.platform === "win32" ? "python" : "python3");

const proses = spawn(
  python,
  ["-m", "uvicorn", "api.index:app", "--reload", "--reload-dir", "api", "--port", "8000"],
  { stdio: "inherit" },
);
proses.on("exit", (kode) => process.exit(kode ?? 0));
for (const sinyal of ["SIGINT", "SIGTERM"]) {
  process.on(sinyal, () => proses.kill(sinyal));
}
