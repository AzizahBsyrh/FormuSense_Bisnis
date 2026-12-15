// Menjalankan server FastAPI dengan Python dari .venv bila ada,
// sehingga virtual env tidak perlu diaktifkan manual.
import { existsSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";

const akar = process.cwd();

// FastAPI tidak membaca .env.local sendiri (yang membacanya hanya Next.js),
// jadi variabelnya dimuat di sini lalu diteruskan ke proses Python.
const lingkungan = { ...process.env };
for (const nama of [".env", ".env.local"]) {
  const berkas = path.join(akar, nama);
  if (!existsSync(berkas)) continue;
  for (const baris of readFileSync(berkas, "utf8").split(/\r?\n/)) {
    const m = baris.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    lingkungan[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}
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
  { stdio: "inherit", env: lingkungan },
);
proses.on("exit", (kode) => process.exit(kode ?? 0));
for (const sinyal of ["SIGINT", "SIGTERM"]) {
  process.on(sinyal, () => proses.kill(sinyal));
}
