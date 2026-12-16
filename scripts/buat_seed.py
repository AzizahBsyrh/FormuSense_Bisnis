"""Membuat api/data/seed.json dan supabase/seed.sql dari scripts/data_bahan.py."""

from __future__ import annotations

import json
import sys
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AKAR / "api"))
sys.path.insert(0, str(AKAR / "scripts"))

import data_bahan as d  # noqa: E402
from formusense.gugus import GUGUS, deteksi, smiles_valid  # noqa: E402

VERSI = "0.1.0-draf"


def bangun() -> dict:
    bahan = []
    for kode, nama, kelas, sin, smi in d.ZAT_AKTIF:
        assert smiles_valid(smi), kode
        bahan.append({"kode": kode, "nama": nama, "jenis": "zat_aktif", "kategori": kelas, "smiles": smi, "sinonim": sin})
    for kode, nama, fungsi, sin, smi in d.EKSIPIEN:
        assert not smi or smiles_valid(smi), kode
        status, catatan = d.HALAL.get(kode, ("belum_dinilai", None))
        bahan.append({
            "kode": kode, "nama": nama, "jenis": "eksipien", "kategori": fungsi, "smiles": smi or None, "sinonim": sin,
            "halal_status": status, "halal_catatan": catatan, "halal_tinjauan": "belum_ditinjau",
        })
    kode_bahan = {b["kode"] for b in bahan}
    assert set(d.HALAL) <= kode_bahan, set(d.HALAL) - kode_bahan

    sumber = [
        {"kode": k, "jenis": j, "rujukan": r, "tahun": t, "doi": doi or None, "catatan": c}
        for k, j, r, t, doi, c in d.SUMBER
    ]
    kode_sumber = {s["kode"] for s in sumber}

    sifat = []
    for eks, gugus, reaksi, ket, src in d.SIFAT:
        assert eks in kode_bahan, eks
        assert src == "" or src in kode_sumber, src
        sifat.append({"eksipien": eks, "gugus": gugus, "jenis_reaksi": reaksi, "keterangan": ket, "sumber": src or None})

    interaksi = []
    for za, eks, tingkat, hasil, mek, dampak, kondisi, src in d.INTERAKSI_KHUSUS:
        interaksi.append({
            "zat_aktif": za, "eksipien": eks, "jenis": "kimia", "tingkat_bukti": tingkat, "hasil": hasil,
            "mekanisme": mek, "dampak": dampak, "kondisi_uji": kondisi, "sumber": src,
            "status_tinjauan": "belum_ditinjau", "catatan": "Draf awal, menunggu verifikasi Naila.",
        })

    # Draf entri tingkat "sekunder" dari pernyataan kelas di Handbook/literatur.
    for b in bahan:
        if b["jenis"] != "zat_aktif":
            continue
        gugus = set(deteksi(b["smiles"]))
        for s in sifat:
            if not s["sumber"] or s["gugus"] not in gugus:
                continue
            interaksi.append({
                "zat_aktif": b["kode"], "eksipien": s["eksipien"], "jenis": "kimia", "tingkat_bukti": "sekunder",
                "hasil": "risiko", "mekanisme": s["jenis_reaksi"], "dampak": s["keterangan"],
                "kondisi_uji": "Tidak ada uji langsung; diturunkan dari pernyataan kelas senyawa di sumber",
                "sumber": s["sumber"], "status_tinjauan": "belum_ditinjau",
                "catatan": "Draf otomatis dari sifat reaktif eksipien, perlu diperiksa Naila.",
            })

    return {
        "versi_data": VERSI,
        "gugus_reaktif": [{"kode": g.kode, "nama": g.nama, "smarts": g.smarts, "deskripsi": g.deskripsi} for g in GUGUS],
        "bahan": bahan,
        "sumber": sumber,
        "sifat_reaktif_eksipien": sifat,
        "interaksi": interaksi,
        "demo": [{"nama": f["nama"], "bentuk_sediaan": f["bentuk_sediaan"], "item": [{"bahan": k, "persen": p} for k, p in f["item"]]} for f in d.DEMO],
    }


def q(v) -> str:
    if v is None:
        return "null"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, list):
        return "array[" + ",".join(q(x) for x in v) + "]::text[]" if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"


def sql_bahan(b: dict) -> str:
    if b["jenis"] != "eksipien":
        return f"insert into bahan (kode, nama, jenis, kategori, smiles) values ({q(b['kode'])}, {q(b['nama'])}, {q(b['jenis'])}, {q(b['kategori'])}, {q(b['smiles'])}) on conflict (kode) do nothing;"
    # Kolom halal_* ditambahkan oleh migrasi 0004_halal.sql.
    return (
        "insert into bahan (kode, nama, jenis, kategori, smiles, halal_status, halal_catatan) "
        f"values ({q(b['kode'])}, {q(b['nama'])}, {q(b['jenis'])}, {q(b['kategori'])}, {q(b['smiles'])}, {q(b['halal_status'])}, {q(b['halal_catatan'])}) "
        "on conflict (kode) do nothing;"
    )


def sql(data: dict) -> str:
    out = [
        "-- Dibuat otomatis oleh scripts/buat_seed.py. Jangan diedit manual.",
        "-- Semua interaksi berstatus belum_ditinjau (draf), menunggu verifikasi kurator.",
        "begin;",
        f"insert into versi_data (nomor, catatan) values ({q(data['versi_data'])}, 'Data awal draf') on conflict (nomor) do nothing;",
    ]
    for g in data["gugus_reaktif"]:
        out.append(
            f"insert into gugus_reaktif (kode, nama, smarts, deskripsi) values ({q(g['kode'])}, {q(g['nama'])}, {q(g['smarts'])}, {q(g['deskripsi'])}) "
            "on conflict (kode) do update set nama = excluded.nama, smarts = excluded.smarts, deskripsi = excluded.deskripsi;"
        )
    for b in data["bahan"]:
        out.append(sql_bahan(b))
        for s in b["sinonim"]:
            out.append(f"insert into sinonim (bahan_id, nama) select id, {q(s)} from bahan where kode = {q(b['kode'])} on conflict do nothing;")
    for s in data["sumber"]:
        out.append(
            f"insert into sumber (kode, jenis, rujukan, tahun, doi, catatan) values ({q(s['kode'])}, {q(s['jenis'])}, {q(s['rujukan'])}, {q(s['tahun'])}, {q(s['doi'])}, {q(s['catatan'])}) on conflict (kode) do nothing;"
        )
    for s in data["sifat_reaktif_eksipien"]:
        out.append(
            "insert into sifat_reaktif_eksipien (eksipien_id, gugus_kode, jenis_reaksi, keterangan, sumber_id) "
            f"select e.id, {q(s['gugus'])}, {q(s['jenis_reaksi'])}, {q(s['keterangan'])}, (select id from sumber where kode = {q(s['sumber'])}) "
            f"from bahan e where e.kode = {q(s['eksipien'])} on conflict do nothing;"
        )
    for i in data["interaksi"]:
        out.append(
            "insert into interaksi (bahan_a, bahan_b, jenis, tingkat_bukti, hasil, mekanisme, dampak, kondisi_uji, sumber_id, status_tinjauan, catatan, versi_data) "
            f"select a.id, b.id, {q(i['jenis'])}, {q(i['tingkat_bukti'])}, {q(i['hasil'])}, {q(i['mekanisme'])}, {q(i['dampak'])}, {q(i['kondisi_uji'])}, "
            f"(select id from sumber where kode = {q(i['sumber'])}), {q(i['status_tinjauan'])}, {q(i['catatan'])}, {q(data['versi_data'])} "
            f"from bahan a, bahan b where a.kode = {q(i['zat_aktif'])} and b.kode = {q(i['eksipien'])};"
        )
    out.append("commit;")
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    data = bangun()
    (AKAR / "api" / "data" / "seed.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (AKAR / "supabase" / "seed.sql").write_text(sql(data), encoding="utf-8")
    print(f"{len(data['bahan'])} bahan, {len(data['sifat_reaktif_eksipien'])} sifat, {len(data['interaksi'])} interaksi")
