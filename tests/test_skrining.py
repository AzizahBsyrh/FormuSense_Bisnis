import json

import pytest

from formusense.basis import SEED, dari_seed
from formusense.gugus import GUGUS, _pola, deteksi
from formusense.skrining import FormulaMasuk, skrining


@pytest.fixture(scope="module")
def basis():
    return dari_seed()


def demo(i):
    d = json.loads(SEED.read_text(encoding="utf-8"))["demo"][i]
    return FormulaMasuk(
        nama=d["nama"], bentuk_sediaan=d["bentuk_sediaan"],
        item=[{"bahan": x["bahan"], "nama": x["bahan"], "persen": x["persen"]} for x in d["item"]],
    )


def cari(hasil, a, b):
    for p in hasil["pasangan"]:
        kunci = {p["kode_a"], p["kode_b"], p["a"], p["b"]}
        if a in kunci and b in kunci:
            return p
    raise AssertionError(f"pasangan {a}-{b} tidak ada")


def test_semua_smarts_valid():
    for g in GUGUS:
        assert _pola(g.smarts) is not None


def test_deteksi_gugus_contoh():
    assert "amina_primer" in deteksi("CCOC(=O)C1=C(COCCN)NC(C)=C(C(=O)OC)C1c1ccccc1Cl")
    assert "hidrazida" in deteksi("NNC(=O)c1ccncc1")
    assert "amina_primer" not in deteksi("NNC(=O)c1ccncc1")
    assert deteksi("CC(=O)Nc1ccc(O)cc1") == ("fenol",)
    assert deteksi("bukan smiles") == ()


def test_demo_amlodipin(basis):
    h = skrining(basis, demo(0), draf=True)
    assert cari(h, "amlodipin_besilat", "laktosa_monohidrat")["status"] == "merah"
    mg = cari(h, "amlodipin_besilat", "magnesium_stearat")
    assert mg["status"] == "kuning" and mg["asal"] == "gugus"
    assert cari(h, "amlodipin_besilat", "mcc")["status"] == "hijau"
    alt = cari(h, "amlodipin_besilat", "laktosa_monohidrat")["alternatif"]
    assert any("Manitol" in a for a in alt)
    assert not any("Sukrosa" in a for a in alt)


def test_demo_asetosal(basis):
    h = skrining(basis, demo(1), draf=True)
    assert cari(h, "asetosal", "magnesium_stearat")["status"] == "merah"
    assert cari(h, "asetosal", "Pewarna X")["status"] == "abu"
    assert cari(h, "asetosal", "laktosa_monohidrat")["status"] == "hijau"
    assert h["jumlah"]["abu"] == 5
    assert set(h["jumlah"]) == {"merah", "kuning", "hijau", "abu"}


def test_draf_tidak_dipakai_tanpa_mode_draf(basis):
    h = skrining(basis, demo(0), draf=False)
    p = cari(h, "amlodipin_besilat", "laktosa_monohidrat")
    # tanpa bukti tertinjau, hanya deteksi gugus yang tersisa
    assert p["status"] == "kuning" and p["asal"] == "gugus"


def test_bentuk_sediaan_di_luar_cakupan(basis):
    f = demo(0)
    f.bentuk_sediaan = "krim"
    h = skrining(basis, f, draf=True)
    assert all(p["status"] == "abu" for p in h["pasangan"])


def test_bukti_bertentangan_jadi_kuning(basis):
    import copy

    b = copy.deepcopy(basis)
    b.interaksi.append({"zat_aktif": "amlodipin_besilat", "eksipien": "laktosa_monohidrat", "jenis": "kimia",
                        "tingkat_bukti": "eksperimen_langsung", "hasil": "tidak_ada_interaksi", "mekanisme": None,
                        "sumber": "abdoh_2004", "status_tinjauan": "ditinjau"})
    h = skrining(b, demo(0), draf=True)
    p = cari(h, "amlodipin_besilat", "laktosa_monohidrat")
    assert p["status"] == "kuning" and p["tingkat_bukti"] == "bertentangan"
    assert len(p["sumber"]) >= 3


def test_nama_sinonim_dikenali(basis):
    f = FormulaMasuk(item=[{"nama": "Aspirin", "persen": 90}, {"nama": "Magnesium stearate", "persen": 10}])
    h = skrining(basis, f, draf=True)
    assert h["pasangan"][0]["status"] == "merah"


def test_bobot_dan_batch_dikembalikan(basis):
    from formusense.skrining import FormulaMasuk, skrining

    f = FormulaMasuk(
        nama="Uji bobot", bentuk_sediaan="tablet", bobot_satuan_mg=200, jumlah_batch=10000,
        item=[{"bahan": "asetosal", "nama": "Asetosal", "persen": 40}, {"bahan": "talk", "nama": "Talk", "persen": 60}],
    )
    h = skrining(basis, f, True)
    assert h["bobot_satuan_mg"] == 200 and h["jumlah_batch"] == 10000
