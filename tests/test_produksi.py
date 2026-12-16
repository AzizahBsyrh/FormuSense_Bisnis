"""Rencana produksi: pohon keputusan metode, urutan masuk bahan, dan daftar alat."""

import pytest

from formusense.basis import dari_seed
from formusense.produksi import SifatProses, saran_metode
from formusense.skrining import FormulaMasuk, skrining


@pytest.fixture(scope="module")
def basis():
    return dari_seed()


def formula(**kw):
    dasar = dict(
        nama="Uji", bentuk_sediaan="tablet", bobot_satuan_mg=200, jumlah_batch=500,
        item=[
            {"bahan": "amlodipin_besilat", "nama": "Amlodipin", "persen": 5},
            {"bahan": "mcc", "nama": "MCC", "persen": 60},
            {"bahan": "laktosa_monohidrat", "nama": "Laktosa", "persen": 25.5},
            {"bahan": "povidon", "nama": "PVP", "persen": 3},
            {"bahan": "natrium_amilum_glikolat", "nama": "SSG", "persen": 4},
            {"bahan": "talk", "nama": "Talk", "persen": 2},
            {"bahan": "magnesium_stearat", "nama": "Mg stearat", "persen": 0.5},
        ],
    )
    dasar.update(kw)
    return FormulaMasuk(**dasar)


@pytest.mark.parametrize(
    "sifat, proporsi, harapan",
    [
        (dict(sifat_alir="baik"), 5, "kempa_langsung"),
        (dict(sifat_alir="cukup", tahan_panas="ya", tahan_lembap="ya"), 5, "kempa_langsung"),
        (dict(), 5, "kempa_langsung"),
        (dict(sifat_alir="buruk", tahan_panas="ya", tahan_lembap="ya"), 5, "granulasi_basah"),
        (dict(sifat_alir="baik", tahan_panas="ya", tahan_lembap="ya"), 80, "granulasi_basah"),
        (dict(sifat_alir="buruk", tahan_lembap="tidak"), 5, "granulasi_kering"),
        (dict(sifat_alir="tidak_tahu", tahan_panas="tidak"), 80, "granulasi_kering"),
        (dict(sifat_alir="baik", tahan_lembap="tidak"), 5, "kempa_langsung"),
    ],
)
def test_pohon_keputusan(sifat, proporsi, harapan):
    assert saran_metode(SifatProses(**sifat), proporsi)["metode"] == harapan


def test_tanpa_daftar_data_kurang():
    # Bagian "Data yang perlu dilengkapi" dihapus atas permintaan tim (16 Des 2026).
    s = saran_metode(SifatProses(), None)
    assert "perlu_data" not in s and s["metode"] == "kempa_langsung"


def test_urutan_granulasi_basah(basis):
    h = skrining(basis, formula(proses={"sifat_alir": "buruk", "tahan_panas": "ya", "tahan_lembap": "ya"}), True)
    p = h["produksi"]
    assert p["saran"]["metode"] == "granulasi_basah"
    langkah = p["rencana"]["granulasi_basah"]["langkah"]
    judul = [x["judul"] for x in langkah]
    # fase dalam -> larutan pengikat -> ... -> fase luar -> lubricant terakhir -> cetak
    assert judul.index("Pencampuran fase dalam") < judul.index("Pembuatan larutan pengikat") < judul.index("Pencampuran fase luar")
    assert judul.index("Pencampuran fase luar") < judul.index("Penambahan lubricant (paling akhir)") < judul.index("Pencetakan tablet")
    dalam = [b["nama"] for b in langkah[judul.index("Pencampuran fase dalam")]["bahan"]]
    assert dalam[0] == "Amlodipin besilat"  # jumlah terkecil masuk lebih dulu
    assert "Talk" in [b["nama"] for b in langkah[judul.index("Pencampuran fase luar")]["bahan"]]
    pelincir = langkah[judul.index("Penambahan lubricant (paling akhir)")]["bahan"]
    assert [b["nama"] for b in pelincir] == ["Magnesium stearat"]
    # penghancur dibagi dua: 4% x 200 mg / 2 = 4 mg, x 500 tablet = 2 g
    ssg = [b for b in langkah[judul.index("Pencampuran fase dalam")]["bahan"] if b["peran"] == "penghancur"][0]
    assert ssg["mg_satuan"] == 4 and ssg["g_batch"] == 2


def test_alat_ikut_metode(basis):
    p = skrining(basis, formula(), True)["produksi"]
    alat = {m: {a["nama"] for a in p["rencana"][m]["alat"]} for m in p["rencana"]}
    assert "Oven" in alat["granulasi_basah"] and "Oven" not in alat["kempa_langsung"]
    assert any("Roller compactor" in a for a in alat["granulasi_kering"])
    assert "Mesin tablet single punch" in alat["kempa_langsung"]


def test_peringatan_tanpa_pengikat(basis):
    f = formula(item=[
        {"bahan": "parasetamol", "nama": "PCT", "persen": 80},
        {"bahan": "laktosa_monohidrat", "nama": "Laktosa", "persen": 20},
    ])
    p = skrining(basis, f, True)["produksi"]
    teks = " ".join(p["rencana"]["granulasi_basah"]["peringatan"])
    assert "belum punya pengikat" in teks and "belum punya penghancur" in teks and "belum punya lubricant" in teks


def test_bukan_tablet(basis):
    f = formula(bentuk_sediaan="kapsul")
    assert skrining(basis, f, True)["produksi"]["tersedia"] is False


def test_tanpa_bobot_tidak_ada_angka(basis):
    p = skrining(basis, formula(bobot_satuan_mg=None, jumlah_batch=None), True)["produksi"]
    assert p["ada_jumlah"] is False
    for r in p["rencana"].values():
        for l in r["langkah"]:
            for b in l["bahan"]:
                assert b["mg_satuan"] is None and b["g_batch"] is None


def test_amilum_jadi_penghancur_bila_tak_ada_lain(basis):
    f = formula(item=[
        {"bahan": "asetosal", "nama": "Asetosal", "persen": 40},
        {"bahan": "laktosa_monohidrat", "nama": "Laktosa", "persen": 39},
        {"bahan": "amilum_jagung", "nama": "Amilum", "persen": 18},
        {"bahan": "talk", "nama": "Talk", "persen": 2},
        {"bahan": "magnesium_stearat", "nama": "Mg stearat", "persen": 1},
    ], proses={"tahan_lembap": "tidak", "tahan_panas": "ya", "sifat_alir": "buruk"})
    p = skrining(basis, f, True)["produksi"]
    assert p["saran"]["metode"] == "granulasi_kering"
    assert not any("penghancur" in x for x in p["rencana"]["granulasi_kering"]["peringatan"])


def test_alat_per_langkah(basis):
    p = skrining(basis, formula(), True)["produksi"]
    for m, r in p["rencana"].items():
        for l in r["langkah"]:
            assert l["alat"], f"{m}: langkah '{l['judul']}' belum punya alat"
            assert all(a["nama"] and a["guna"] for a in l["alat"])
    def alat(m, judul):
        return " | ".join(a["nama"] for l in p["rencana"][m]["langkah"] if l["judul"] == judul for a in l["alat"])
    assert "Timbangan analitik" in alat("kempa_langsung", "Penimbangan")
    assert "V-mixer" in alat("kempa_langsung", "Pencampuran utama (pengenceran geometris)")
    assert "mesh 12" in alat("granulasi_basah", "Pengayakan basah")
    assert "Oven" in alat("granulasi_basah", "Pengeringan")
    assert "Roller compactor" in alat("granulasi_kering", "Kompaksi")
    assert "Oven" not in " ".join(alat("kempa_langsung", l["judul"]) for l in p["rencana"]["kempa_langsung"]["langkah"])


def test_kategori_lama_pelicin_dibaca_sebagai_lubricant_dan_glidan():
    from formusense.basis import kategori_baku

    assert kategori_baku("Pelicin", "magnesium_stearat") == "Lubricant"
    assert kategori_baku("Pelicin", "talk") == "Glidan"
    assert kategori_baku("Pengisi", "mcc") == "Pengisi"
    assert kategori_baku(None, "x") == ""
