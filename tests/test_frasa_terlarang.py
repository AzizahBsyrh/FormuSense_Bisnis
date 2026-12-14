"""Frasa terlarang tidak boleh muncul di keluaran mesin skrining maupun di teks antarmuka."""

import json
from itertools import combinations
from pathlib import Path

from formusense import teks
from formusense.basis import dari_seed
from formusense.skrining import FormulaMasuk, skrining

AKAR = Path(__file__).resolve().parent.parent


def periksa(teks_gabung: str, asal: str):
    kecil = teks_gabung.lower()
    for f in teks.FRASA_TERLARANG:
        assert f not in kecil, f"Frasa terlarang '{f}' muncul di {asal}"


def test_keluaran_semua_pasangan():
    basis = dari_seed()
    kode = list(basis.bahan)
    # semua pasangan zat aktif x eksipien, dicek per zat aktif
    za = [k for k in kode if basis.bahan[k].jenis == "zat_aktif"]
    eks = [k for k in kode if basis.bahan[k].jenis == "eksipien"]
    for z in za:
        f = FormulaMasuk(bentuk_sediaan="tablet", item=[{"bahan": z, "nama": z}] + [{"bahan": e, "nama": e} for e in eks] + [{"nama": "Bahan asing"}])
        periksa(json.dumps(skrining(basis, f, draf=True), ensure_ascii=False), z)


def test_teks_antarmuka():
    for p in list((AKAR / "app").rglob("*.tsx")) + list((AKAR / "components").rglob("*.tsx")) + list((AKAR / "lib").rglob("*.ts*")):
        isi = p.read_text(encoding="utf-8")
        if "FRASA_TERLARANG" in isi:
            continue
        periksa(isi, str(p.relative_to(AKAR)))
