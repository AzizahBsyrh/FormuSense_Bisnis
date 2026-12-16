"""Penanda titik kritis halal: hanya penanda, tidak pernah klaim halal."""

import json

from formusense import teks
from formusense.basis import SEED, dari_seed
from formusense.skrining import FormulaMasuk, skrining


def demo(i):
    d = json.loads(SEED.read_text(encoding="utf-8"))["demo"][i]
    return FormulaMasuk(
        nama=d["nama"], bentuk_sediaan=d["bentuk_sediaan"],
        item=[{"bahan": x["bahan"], "nama": x["bahan"], "persen": x["persen"]} for x in d["item"]],
    )


def test_semua_eksipien_punya_status_halal_draf():
    basis = dari_seed()
    for b in basis.bahan.values():
        if b.jenis == "eksipien":
            assert b.halal_status in teks.LABEL_HALAL, b.kode
            assert b.halal_tinjauan == "belum_ditinjau", b.kode


def test_titik_kritis_dan_alternatif_amlodipin():
    basis = dari_seed()
    h = skrining(basis, demo(0), draf=True)["halal"]
    per = {x["kode"]: x for x in h["item"]}
    assert per["magnesium_stearat"]["status"] == "titik_kritis"
    assert per["laktosa_monohidrat"]["status"] == "titik_kritis"
    assert per["mcc"]["status"] == "risiko_rendah"
    assert "amlodipin_besilat" not in per  # zat aktif tidak diberi penanda
    alt_laktosa = {a["kode"] for a in per["laktosa_monohidrat"]["alternatif"]}
    assert alt_laktosa and "mcc" not in alt_laktosa  # sudah ada di formula
    assert all(a["status"] != "titik_kritis" for x in h["item"] for a in x["alternatif"])
    assert h["jumlah"]["titik_kritis"] == 2
    assert h["draf"] is True


def test_bahan_tak_dikenal_belum_dinilai():
    basis = dari_seed()
    h = skrining(basis, demo(1), draf=True)["halal"]
    asing = [x for x in h["item"] if x["kode"] is None]
    assert asing and asing[0]["status"] == "belum_dinilai"
