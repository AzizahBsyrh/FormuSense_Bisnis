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


def test_prosedur_menyebut_bahan_dan_alat(basis):
    """Teks prosedur langsung menyebut bahan + jumlah, wadah, dan alat (permintaan pengguna, 16 Des 2026)."""
    p = skrining(basis, formula(), True)["produksi"]

    def rincian(m, judul):
        return next(l["rincian"] for l in p["rencana"][m]["langkah"] if l["judul"] == judul)

    for m, r in p["rencana"].items():
        for l in r["langkah"]:
            assert "alat" not in l
    utama = rincian("kempa_langsung", "Pencampuran utama (pengenceran geometris)")
    # 5% x 200 mg x 500 tablet = 5 g; bahan terkecil masuk mortir lebih dulu
    assert "Masukkan povidon" in utama and "amlodipin besilat 5 g" in utama and "mortir" in utama and "stamper" in utama
    assert "Timbangan analitik".lower() in rincian("kempa_langsung", "Penimbangan").lower()
    assert "natrium amilum glikolat 4 g" in rincian("kempa_langsung", "Penambahan penghancur")
    assert "cube mixer" in rincian("granulasi_basah", "Pencampuran fase dalam")
    assert "natrium amilum glikolat 2 g (bagian dalam)" in rincian("granulasi_basah", "Pencampuran fase dalam")
    assert "gelas beaker" in rincian("granulasi_basah", "Pembuatan larutan pengikat")
    assert "mesh 12" in rincian("granulasi_basah", "Pengayakan basah")
    assert "oven" in rincian("granulasi_basah", "Pengeringan")
    assert "roller compactor" in rincian("granulasi_kering", "Kompaksi")
    assert "magnesium stearat 500 mg" in rincian("kempa_langsung", "Penambahan lubricant (paling akhir)")
    assert "200 mg" in rincian("kempa_langsung", "Pencetakan tablet")


def test_prosedur_tanpa_bobot_pakai_persen(basis):
    p = skrining(basis, formula(bobot_satuan_mg=None, jumlah_batch=None), True)["produksi"]
    utama = next(l["rincian"] for l in p["rencana"]["kempa_langsung"]["langkah"] if l["judul"].startswith("Pencampuran utama"))
    assert "amlodipin besilat (5% b/b)" in utama


def test_tanpa_peringatan_grade_kempa_langsung(basis):
    # Peringatan "grade khusus kempa langsung" dihapus atas permintaan tim (16 Des 2026).
    p = skrining(basis, formula(), True)["produksi"]
    assert not any("grade khusus" in x for x in p["rencana"]["kempa_langsung"]["peringatan"])


def test_pemeriksaan_massa_cetak_terpisah(basis):
    p = skrining(basis, formula(), True)["produksi"]
    for m in ("kempa_langsung", "granulasi_kering"):
        langkah = p["rencana"][m]["langkah"]
        judul = [l["judul"] for l in langkah]
        i = judul.index("Pemeriksaan massa cetak")
        assert judul[i + 1] == "Pencetakan tablet"
        assert "corong uji alir" in langkah[i]["rincian"] and "corong uji alir" not in langkah[i + 1]["rincian"]
        assert langkah[i + 1]["rincian"].startswith("Pasang punch")
    # granulasi basah sudah memeriksa sifat alir di langkah evaluasi granul
    assert "Pemeriksaan massa cetak" not in [l["judul"] for l in p["rencana"]["granulasi_basah"]["langkah"]]


def test_kontrol_proses_dan_evaluasi_tablet_jadi(basis):
    p = skrining(basis, formula(), True)["produksi"]
    for m, r in p["rencana"].items():
        judul = [l["judul"] for l in r["langkah"]]
        assert judul[-1] == "Evaluasi tablet jadi" and judul[-2] == "Pencetakan tablet"
        assert "kontrol selama proses" in r["langkah"][-2]["rincian"]
    langkah_ev = p["rencana"]["kempa_langsung"]["langkah"][-1]
    uji = {x["judul"]: x for x in langkah_ev["poin"]}
    assert list(uji)[:3] == ["Pemeriksaan fisik", "Keseragaman kandungan", "Keseragaman bobot"]  # amlodipin 5% -> kandungan
    # 200 mg -> kolom A 7,5%, kolom B 15%
    assert "7,5%" in uji["Keseragaman bobot"]["syarat"] and "15%" in uji["Keseragaman bobot"]["syarat"]
    assert uji["Keseragaman bobot"]["sampel"] == "20 tablet" and uji["Keseragaman bobot"]["alat"] == "Timbangan analitik"
    assert uji["Kerapuhan"]["alat"] == "Friability tester" and "33 tablet" in uji["Kerapuhan"]["sampel"]
    assert uji["Waktu hancur"]["alat"].startswith("Disintegration tester tipe keranjang") and uji["Waktu hancur"]["sampel"] == "6 tablet"
    assert "Alat 2 tipe dayung" in uji["Disolusi"]["alat"] and "baku pembanding" in uji["Penetapan kadar"]["alat"]
    assert "saran umum" in uji["Catatan"]["teks"]
    # versi paragraf tetap ada untuk klien lama
    assert "Syarat:" in langkah_ev["rincian"]
    # teks pendek per poin, tidak lagi satu paragraf panjang
    assert all(len(x["teks"]) < 300 for x in langkah_ev["poin"])


def test_paragraf_panjang_dipecah_jadi_sub_langkah(basis):
    p = skrining(basis, formula(), True)["produksi"]
    for r in p["rencana"].values():
        for l in r["langkah"]:
            if len(l["rincian"]) > 200:
                assert l.get("poin"), l["judul"]
    utama = next(l for l in p["rencana"]["kempa_langsung"]["langkah"] if l["judul"].startswith("Pencampuran utama"))
    assert utama["poin"][0]["teks"].startswith("Masukkan ") and len(utama["poin"]) >= 3
    pengeringan = next(l for l in p["rencana"]["granulasi_basah"]["langkah"] if l["judul"] == "Pengeringan")
    assert any("(hlm. 17)" in x["teks"] for x in pengeringan["poin"])  # "hlm." tidak memecah kalimat


def test_tanpa_simbol_rujukan(basis):
    # Pengguna umum tidak paham simbol seperti §, <701>, ≤, ±: tulis dengan kata (permintaan tim, 16 Des 2026).
    import json
    teks = json.dumps(skrining(basis, formula(), True)["produksi"], ensure_ascii=False)
    for simbol in ("§", "≤", "≥", "±", "USP <"):
        assert simbol not in teks, simbol
    assert "Subbab 6.3" in teks


def test_alat_pencampur_ikut_besar_batch(basis):
    """Batch kecil (<= 200 g) memakai mortir; batch besar langsung cube mixer, tanpa menyebut mortir (masukan pengguna, 16 Des 2026)."""
    def langkah(**kw):
        return {l["judul"]: l["rincian"] for l in skrining(basis, formula(**kw), True)["produksi"]["rencana"]["kempa_langsung"]["langkah"]}

    kecil = langkah()  # 200 mg x 500 = 100 g
    assert "mortir" in kecil["Pencampuran utama (pengenceran geometris)"] and "cube mixer" not in kecil["Pencampuran utama (pengenceran geometris)"]
    assert "mortir" in kecil["Penambahan penghancur"]

    besar = langkah(jumlah_batch=10000)  # 2.000 g
    teks_besar = " ".join(besar.values())
    utama = besar["Pencampuran utama (pengenceran geometris)"]
    assert "cube mixer" in utama and "mortir" not in utama and "2.000 g" in utama
    assert "mesin penggiling" in besar["Penghalusan dan pengayakan (pre-milling)"]
    assert "V-mixer" not in teks_besar and "Untuk batch besar" not in teks_besar
    # penetapan kadar tetap menggerus 20 tablet di mortir; selain itu tidak ada mortir
    assert teks_besar.count("mortir") == 1

    p = skrining(basis, formula(jumlah_batch=10000), True)["produksi"]["rencana"]
    assert "Mixer granulator" in {a["nama"] for a in p["granulasi_basah"]["alat"]}
    assert "Mortir dan stamper" not in {a["nama"] for a in p["kempa_langsung"]["alat"]}


def test_durasi_aduk_di_tiap_pencampuran(basis):
    def rencana(**kw):
        return skrining(basis, formula(**kw), True)["produksi"]["rencana"]

    for r in (rencana(), rencana(jumlah_batch=10000)):
        for m, isi in r.items():
            for l in isi["langkah"]:
                if l["judul"].startswith(("Pencampuran", "Penambahan")):
                    assert "menit" in l["rincian"], f"{m}: {l['judul']}"
    kecil = {l["judul"]: l["rincian"] for l in rencana()["kempa_langsung"]["langkah"]}
    assert "1–2 menit" in kecil["Pencampuran utama (pengenceran geometris)"]
    assert "sekitar 1 menit" in kecil["Penambahan lubricant (paling akhir)"]
    besar = {l["judul"]: l["rincian"] for l in rencana(jumlah_batch=10000)["kempa_langsung"]["langkah"]}
    assert "10–15 menit pada 20–25 rpm" in besar["Pencampuran utama (pengenceran geometris)"]
    assert "2–5 menit" in besar["Penambahan lubricant (paling akhir)"]
