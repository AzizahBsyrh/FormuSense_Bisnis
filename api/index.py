"""FastAPI FormuSense. Semua rute di bawah /api/py agar tidak bentrok dengan Next.js."""

from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from fastapi import Depends, FastAPI, Header, HTTPException, Response  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402

from formusense import basis as bs  # noqa: E402
from formusense.gugus import GUGUS, deteksi, svg_struktur  # noqa: E402
from formusense.skrining import FormulaMasuk, skrining  # noqa: E402

# Dokumentasi API (/api/py/docs) hanya dibuka di luar produksi Vercel.
PRODUKSI = os.getenv("VERCEL_ENV") == "production"
app = FastAPI(
    title="FormuSense API",
    docs_url=None if PRODUKSI else "/api/py/docs",
    redoc_url=None,
    openapi_url=None if PRODUKSI else "/api/py/openapi.json",
)

asal = [o for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if o]
app.add_middleware(CORSMiddleware, allow_origins=asal, allow_methods=["GET", "POST"], allow_headers=["*"])


def wajib_masuk(authorization: str | None = Header(None)) -> str | None:
    """Memastikan pemanggil sudah masuk (bila Supabase aktif). Mengembalikan token, atau None di mode lokal."""
    if not bs.mode_supabase():
        return None
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Silakan masuk terlebih dahulu.")
    token = authorization.split(" ", 1)[1]
    if bs.verifikasi_token(token) is None:
        raise HTTPException(401, "Sesi tidak valid atau kedaluwarsa. Silakan masuk ulang.")
    return token


def ambil_basis(token: str | None = Depends(wajib_masuk)) -> bs.Basis:
    if token is None:
        return bs.dari_seed()
    return bs.dari_supabase(token)


@app.get("/api/py/kesehatan")
def kesehatan() -> dict:
    return {"status": "ok", "mode": "supabase" if bs.mode_supabase() else "lokal", "sertakan_draf": bs.sertakan_draf()}


@app.get("/api/py/bahan")
def daftar_bahan(basis: bs.Basis = Depends(ambil_basis)) -> dict:
    return {
        "versi_data": basis.versi_data,
        "bahan": [
            {"kode": b.kode, "nama": b.nama, "jenis": b.jenis, "kategori": b.kategori, "sinonim": b.sinonim, "ada_struktur": bool(b.smiles),
             "halal_status": b.halal_status if b.jenis == "eksipien" else None}
            for b in sorted(basis.bahan.values(), key=lambda b: (b.jenis != "zat_aktif", b.nama))
        ],
    }


@app.get("/api/py/gugus")
def daftar_gugus() -> list[dict]:
    return [{"kode": g.kode, "nama": g.nama, "smarts": g.smarts, "deskripsi": g.deskripsi} for g in GUGUS]


@app.post("/api/py/skrining")
def jalankan_skrining(formula: FormulaMasuk, basis: bs.Basis = Depends(ambil_basis)) -> dict:
    return skrining(basis, formula, bs.sertakan_draf())


@app.get("/api/py/struktur/{kode}.svg")
def struktur(kode: str, basis: bs.Basis = Depends(ambil_basis)) -> Response:
    b = basis.bahan.get(kode)
    svg = svg_struktur(b.smiles) if b and b.smiles else None
    if not svg:
        raise HTTPException(404, "Struktur tidak tersedia")
    return Response(svg, media_type="image/svg+xml", headers={"Cache-Control": "public, max-age=86400"})


@app.post("/api/py/analisis-smiles", dependencies=[Depends(wajib_masuk)])
def analisis_smiles(data: dict) -> dict:
    """Untuk halaman admin: cek SMILES dan gugus yang terdeteksi sebelum disimpan."""
    smiles = str(data.get("smiles", ""))[:500]
    from formusense.gugus import smiles_valid

    if not smiles_valid(smiles):
        raise HTTPException(422, "SMILES tidak valid")
    return {"gugus": list(deteksi(smiles)), "svg": svg_struktur(smiles)}


@app.get("/api/py/pubchem", dependencies=[Depends(wajib_masuk)])
def pubchem(nama: str) -> dict:
    """Ambil CID, SMILES, dan rumus molekul dari PubChem (dipakai halaman admin saat menambah bahan)."""
    from urllib.parse import quote

    import httpx

    url = f"https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/{quote(nama.strip(), safe='')}/property/SMILES,MolecularFormula,IUPACName/JSON"
    try:
        r = httpx.get(url, timeout=10)
    except httpx.HTTPError:
        raise HTTPException(502, "PubChem tidak dapat dihubungi")
    if r.status_code == 404:
        raise HTTPException(404, "Nama tidak ditemukan di PubChem")
    r.raise_for_status()
    p = r.json()["PropertyTable"]["Properties"][0]
    smiles = p.get("SMILES") or p.get("CanonicalSMILES") or p.get("IsomericSMILES")
    return {"cid": p.get("CID"), "smiles": smiles, "rumus": p.get("MolecularFormula"), "iupac": p.get("IUPACName"), "gugus": list(deteksi(smiles))}
