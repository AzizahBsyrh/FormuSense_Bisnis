"""Basis bukti: dibaca dari Supabase bila dikonfigurasi, atau dari api/data/seed.json (mode lokal)."""

from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass, field
from pathlib import Path

import httpx

SEED = Path(__file__).resolve().parent.parent / "data" / "seed.json"
STATUS_DIPAKAI = {"ditinjau", "tervalidasi"}


@dataclass
class Bahan:
    kode: str
    nama: str
    jenis: str  # zat_aktif | eksipien
    kategori: str
    smiles: str | None
    sinonim: list[str] = field(default_factory=list)
    id: str | None = None
    # Penanda titik kritis halal (draf kurator, bukan sertifikasi): titik_kritis | perlu_cek | risiko_rendah | belum_dinilai
    halal_status: str = "belum_dinilai"
    halal_catatan: str | None = None
    halal_tinjauan: str = "belum_ditinjau"


@dataclass
class Basis:
    versi_data: str
    bahan: dict[str, Bahan]
    sumber: dict[str, dict]
    sifat: list[dict]  # eksipien, gugus, jenis_reaksi, keterangan, sumber
    interaksi: list[dict]  # zat_aktif/eksipien = kode bahan, status_tinjauan, ...

    def cari(self, teks: str) -> Bahan | None:
        t = teks.strip().lower()
        if t in self.bahan:
            return self.bahan[t]
        for b in self.bahan.values():
            if b.nama.lower() == t or any(s.lower() == t for s in b.sinonim):
                return b
        return None

    def bukti(self, a: str, b: str, sertakan_draf: bool) -> list[dict]:
        hasil = []
        for i in self.interaksi:
            if {i["zat_aktif"], i["eksipien"]} != {a, b}:
                continue
            st = i.get("status_tinjauan")
            if st in STATUS_DIPAKAI or (sertakan_draf and st == "belum_ditinjau"):
                hasil.append(i)
        return hasil


def mode_supabase() -> bool:
    return bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_ANON_KEY"))


def sertakan_draf() -> bool:
    nilai = os.getenv("FORMUSENSE_SERTAKAN_DRAF")
    if nilai is None:
        return not mode_supabase()
    return nilai.lower() in {"1", "true", "ya", "yes"}


def kategori_baku(kategori: str | None, kode: str) -> str:
    """Nama lama "Pelicin" (sebelum migrasi 0005) dibaca sebagai "Lubricant", talk sebagai "Glidan"."""
    if (kategori or "").lower() != "pelicin":
        return kategori or ""
    return "Glidan" if kode == "talk" else "Lubricant"


def dari_seed(path: Path = SEED) -> Basis:
    data = json.loads(path.read_text(encoding="utf-8"))
    bahan = {
        b["kode"]: Bahan(
            kode=b["kode"], nama=b["nama"], jenis=b["jenis"], kategori=b["kategori"], smiles=b["smiles"], sinonim=b["sinonim"],
            halal_status=b.get("halal_status") or "belum_dinilai", halal_catatan=b.get("halal_catatan"),
            halal_tinjauan=b.get("halal_tinjauan") or "belum_ditinjau",
        )
        for b in data["bahan"]
    }
    sumber = {s["kode"]: s for s in data["sumber"]}
    return Basis(data["versi_data"], bahan, sumber, data["sifat_reaktif_eksipien"], data["interaksi"])


_cache: dict[str, tuple[float, Basis]] = {}


def dari_supabase(token: str) -> Basis:
    """Membaca basis bukti lewat PostgREST memakai token pengguna (RLS tetap berlaku)."""
    kunci = "supabase"
    ada = _cache.get(kunci)
    if ada and time.time() - ada[0] < 60:
        return ada[1]
    url = os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/"
    h = {"apikey": os.environ["SUPABASE_ANON_KEY"], "Authorization": f"Bearer {token}"}
    with httpx.Client(timeout=15, headers=h) as c:
        def get(path: str) -> list[dict]:
            r = c.get(url + path)
            r.raise_for_status()
            return r.json()

        try:
            rows_bahan = get("bahan?select=id,kode,nama,jenis,kategori,smiles,halal_status,halal_catatan,halal_tinjauan,sinonim(nama)")
        except httpx.HTTPStatusError:
            # Database belum menjalankan migrasi 0004_halal.sql: tetap jalan tanpa penanda halal.
            rows_bahan = get("bahan?select=id,kode,nama,jenis,kategori,smiles,sinonim(nama)")
        rows_sumber = get("sumber?select=id,kode,jenis,rujukan,tahun,doi,catatan")
        rows_sifat = get("sifat_reaktif_eksipien?select=eksipien_id,gugus_kode,jenis_reaksi,keterangan,sumber_id")
        rows_int = get(
            "interaksi?select=id,bahan_a,bahan_b,jenis,tingkat_bukti,hasil,mekanisme,dampak,kondisi_uji,sumber_id,status_tinjauan,catatan"
            "&status_tinjauan=neq.ditolak"
        )
        versi = get("versi_data?select=nomor&order=dirilis_pada.desc&limit=1")

    id_ke_kode = {r["id"]: r["kode"] for r in rows_bahan}
    sumber_id = {r["id"]: r["kode"] for r in rows_sumber}
    bahan = {
        r["kode"]: Bahan(
            id=r["id"], kode=r["kode"], nama=r["nama"], jenis=r["jenis"], kategori=kategori_baku(r["kategori"], r["kode"]),
            smiles=r["smiles"], sinonim=[s["nama"] for s in r.get("sinonim") or []],
            halal_status=r.get("halal_status") or "belum_dinilai", halal_catatan=r.get("halal_catatan"),
            halal_tinjauan=r.get("halal_tinjauan") or "belum_ditinjau",
        )
        for r in rows_bahan
    }
    sifat = [
        {"eksipien": id_ke_kode.get(r["eksipien_id"]), "gugus": r["gugus_kode"], "jenis_reaksi": r["jenis_reaksi"],
         "keterangan": r["keterangan"], "sumber": sumber_id.get(r["sumber_id"])}
        for r in rows_sifat
    ]
    interaksi = [
        {**r, "zat_aktif": id_ke_kode.get(r["bahan_a"]), "eksipien": id_ke_kode.get(r["bahan_b"]), "sumber": sumber_id.get(r["sumber_id"])}
        for r in rows_int
    ]
    basis = Basis(versi[0]["nomor"] if versi else "belum dirilis", bahan, {r["kode"]: r for r in rows_sumber}, sifat, interaksi)
    _cache[kunci] = (time.time(), basis)
    return basis


def verifikasi_token(token: str) -> dict | None:
    url = os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1/user"
    r = httpx.get(url, headers={"apikey": os.environ["SUPABASE_ANON_KEY"], "Authorization": f"Bearer {token}"}, timeout=10)
    return r.json() if r.status_code == 200 else None
