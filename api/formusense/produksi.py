"""Rencana produksi tablet: saran metode, urutan masuk bahan, alat per langkah, dan daftar alat.

Semua aturan berbasis modul praktikum dan rujukan baku, tanpa prediksi angka:
- Modul Teori FTSO Buku 1 (Prodi Farmasi UII): §3.2 eksipien tablet, §3.3 granulasi,
  Tabel 3.1 fase dalam/fase luar, Topik 1 prosedur granulasi basah (hlm. 61–64).
- Modul Teori FTSO Buku 2: §6.2 kempa langsung, §6.3 evaluasi mutu.
- Handbook of Pharmaceutical Excipients, monografi magnesium stearat (lama pencampuran lubricant).

Hasilnya selalu berlabel "saran umum", bukan SOP produksi.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from . import teks

Pilihan3 = Literal["ya", "tidak", "tidak_tahu"]


class SifatProses(BaseModel):
    """Sifat zat aktif yang menentukan metode. Diisi pengguna; 'tidak_tahu' bila belum diketahui."""

    tahan_panas: Pilihan3 = "tidak_tahu"
    tahan_lembap: Pilihan3 = "tidak_tahu"
    sifat_alir: Literal["baik", "cukup", "buruk", "tidak_tahu"] = "tidak_tahu"


METODE = ("kempa_langsung", "granulasi_basah", "granulasi_kering")
LABEL_METODE = {
    "kempa_langsung": "Kempa langsung",
    "granulasi_basah": "Granulasi basah",
    "granulasi_kering": "Granulasi kering",
}

B1 = "Modul FTSO Buku 1"
B2 = "Modul FTSO Buku 2"
SUMBER = [
    "Modul Teori Formulasi dan Teknologi Sediaan Obat Buku 1, Prodi Farmasi UII: §3.2 Eksipien tablet, §3.3 Granulasi, Topik 1 (prosedur granulasi basah).",
    "Modul Teori Formulasi dan Teknologi Sediaan Obat Buku 2, Prodi Farmasi UII: §6.2 Metode kempa langsung, §6.3 Evaluasi mutu.",
    "Handbook of Pharmaceutical Excipients, monografi magnesium stearat (pengaruh lama pencampuran lubricant).",
]

# Peran proses per bahan. Talk dipakai sebagai glidan/antiadheren, bukan lubricant utama (Buku 1 §3.2).
KODE_GLIDAN = {"talk", "silikon_dioksida_koloidal"}
KODE_CAIR = {"polisorbat_80", "gliserin"}
KODE_AMILUM = {"amilum_jagung"}
PERAN_LABEL = {
    "zat_aktif": "zat aktif",
    "pengisi": "pengisi",
    "pengikat": "pengikat",
    "penghancur": "penghancur",
    "glidan": "glidan",
    "pelincir": "lubricant",
    "pembasah": "pembasah",
    "penyalut": "bahan penyalut",
    "lain": "bahan tambahan",
    "tak_dikenal": "peran belum dikenal",
}


def _peran(i: dict) -> str:
    if i["jenis"] == "zat_aktif":
        return "zat_aktif"
    if not i["dikenali"]:
        return "tak_dikenal"
    if i["kode"] in KODE_GLIDAN:
        return "glidan"
    k = (i["kategori"] or "").lower()
    return {
        "pengisi": "pengisi",
        "pengikat": "pengikat",
        "penghancur": "penghancur",
        "lubricant": "pelincir",
        "pelicin": "pelincir",  # nama lama kategori, sebelum migrasi 0005
        "glidan": "glidan",
        "pembasah": "pembasah",
        "pemlastis": "penyalut",
    }.get(k, "lain")


def _jumlah(persen: float | None, bobot: float | None, batch: int | None, bagian: float = 1.0) -> dict:
    mg = persen * bobot / 100 * bagian if persen is not None and bobot else None
    return {
        "persen": None if persen is None else round(persen * bagian, 4),
        "mg_satuan": None if mg is None else round(mg, 3),
        "g_batch": None if mg is None or not batch else round(mg * batch / 1000, 3),
    }


def _baris(i: dict, bobot, batch, bagian: float = 1.0, catatan: str | None = None) -> dict:
    return {"nama": i["nama"], "peran": PERAN_LABEL[i["peran"]], **_jumlah(i["persen"], bobot, batch, bagian), "catatan": catatan}


def _urut_kecil_dulu(daftar: list[dict]) -> list[dict]:
    """Pengenceran geometris: bahan dengan jumlah terkecil masuk lebih dulu (Buku 1 hlm. 17)."""
    return sorted(daftar, key=lambda x: (x["persen"] is None, x["persen"] or 0))


def saran_metode(s: SifatProses, proporsi_za: float | None) -> dict:
    """Pohon keputusan dari Buku 1 §3.3: sifat alir, ketahanan panas/lembap, dan dosis zat aktif."""
    alasan: list[str] = []
    besar = proporsi_za is not None and proporsi_za >= 50
    peka = "tidak" in (s.tahan_panas, s.tahan_lembap)
    if besar:
        alasan.append(f"Zat aktif mengisi sekitar {proporsi_za:.0f}% bobot tablet, jadi sifat alir dan kompresibilitas campuran banyak ditentukan oleh zat aktif.")
    elif proporsi_za is not None:
        alasan.append(f"Zat aktif sekitar {proporsi_za:.0f}% bobot tablet (kurang dari separuh), jadi sifat campuran tidak didominasi zat aktif.")

    if peka:
        yang = " dan ".join(x for x, v in (("panas", s.tahan_panas), ("lembap", s.tahan_lembap)) if v == "tidak")
        alasan.append(f"Zat aktif tidak tahan {yang}, jadi granulasi basah (memakai cairan dan pengeringan) sebaiknya dihindari ({B1} §3.3).")
        if s.sifat_alir == "baik" and not besar:
            metode = "kempa_langsung"
            alasan.append(f"Sifat alir baik dan proporsi zat aktif yang tidak dominan memenuhi syarat kempa langsung, yang tidak memakai cairan maupun panas ({B1} §3.3.1).")
        else:
            metode = "granulasi_kering"
            alasan.append(f"Granulasi kering memperbaiki sifat alir tanpa cairan pengikat dan tanpa pemanasan, sesuai untuk bahan yang peka lembap dan panas ({B1} §3.3.3).")
    elif s.sifat_alir == "buruk" or besar:
        metode = "granulasi_basah"
        if s.sifat_alir == "buruk":
            alasan.append("Sifat alir buruk perlu diperbaiki lewat granulasi agar aliran ke cetakan konstan dan bobot tablet seragam.")
        if s.tahan_panas == "ya" and s.tahan_lembap == "ya":
            alasan.append(f"Zat aktif tahan panas dan lembap, jadi granulasi basah dapat dipakai ({B1} §3.3).")
        else:
            alasan.append(f"Granulasi basah dipilih dengan syarat zat aktif tahan panas dan lembap. Bila ternyata tidak, gunakan granulasi kering ({B1} §3.3.3).")
    else:
        metode = "kempa_langsung"
        if s.sifat_alir in ("baik", "cukup"):
            alasan.append(f"Sifat alir {s.sifat_alir} dan proporsi zat aktif yang tidak dominan memenuhi syarat kempa langsung, metode yang paling sederhana dan cepat ({B1} §3.3.1).")
            if s.sifat_alir == "cukup":
                alasan.append("Karena sifat alir hanya cukup, pertimbangkan glidan. Bila keseragaman bobot bermasalah, beralih ke granulasi.")
        else:
            alasan.append(f"Karena zat aktif tidak dominan, kempa langsung adalah pilihan paling sederhana, asalkan sifat alir dan kompresibilitas campuran baik ({B1} §3.3.1).")
            alasan.append("Bila hasil uji sifat alir ternyata buruk, gunakan granulasi basah, atau granulasi kering bila zat aktif peka panas/lembap.")
    return {"metode": metode, "label": LABEL_METODE[metode], "alasan": alasan}


def _rencana_kempa_langsung(g: dict, bobot, batch) -> dict:
    campur = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["pengikat"] + g["lain"] + g["pembasah"])
    langkah = [
        {"judul": "Penghalusan dan pengayakan (pre-milling)", "rincian": "Haluskan bahan bila perlu dan ayak agar distribusi ukuran partikel seragam. Ukuran partikel menentukan sifat kompresi campuran.",
         "bahan": [], "sumber": f"{B2} §6.2.3; {B1} §3.3.1"},
        {"judul": "Penimbangan", "rincian": "Timbang setiap bahan sesuai jumlah per batch.", "bahan": [], "sumber": f"{B1} Topik 1"},
        {"judul": "Pencampuran utama (pengenceran geometris)", "rincian": "Masukkan bahan dari jumlah terkecil, lalu tambahkan bahan berikutnya bertahap sampai homogen. Untuk zat aktif dosis kecil, campur dulu dengan sebagian pengisi dalam jumlah setara.",
         "bahan": [_baris(i, bobot, batch) for i in campur], "sumber": f"{B1} hlm. 17; {B2} §6.2.3"},
    ]
    if g["penghancur"]:
        langkah.append({"judul": "Penambahan penghancur", "rincian": "Tambahkan penghancur ke campuran utama, lalu campur sampai homogen.",
                        "bahan": [_baris(i, bobot, batch) for i in g["penghancur"]], "sumber": f"{B2} §6.2.2"})
    if g["glidan"]:
        langkah.append({"judul": "Penambahan glidan", "rincian": "Tambahkan glidan untuk memperbaiki aliran serbuk dari hopper ke cetakan.",
                        "bahan": [_baris(i, bobot, batch) for i in g["glidan"]], "sumber": f"{B2} §6.2.2"})
    langkah += _langkah_akhir(g, bobot, batch, "campuran serbuk")
    return {"langkah": _pasang_alat(langkah, "kempa_langsung"), "alat": _alat("kempa_langsung")}


def _rencana_granulasi_basah(g: dict, bobot, batch) -> dict:
    dalam = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["lain"] + [x for x in g["pembasah"] if x["kode"] not in KODE_CAIR])
    cair = [x for x in g["pembasah"] if x["kode"] in KODE_CAIR]
    pecah = "Contoh pembagian 50:50, sesuaikan dengan formula acuan."
    langkah = [
        {"judul": "Penghalusan dan penimbangan", "rincian": "Haluskan bahan yang akan digunakan, lalu timbang zat aktif dan eksipien sesuai jumlah per batch.",
         "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 63)"},
        {"judul": "Pencampuran fase dalam", "rincian": "Di cube mixer, masukkan bahan dari jumlah terkecil lebih dulu (pengenceran geometris). Campur penghancur bagian dalam sekitar 10 menit, lalu tambahkan zat aktif bertahap dan campur lagi sekitar 10 menit.",
         "bahan": [_baris(i, bobot, batch) for i in dalam] + [_baris(i, bobot, batch, 0.5, f"Bagian intragranular. {pecah}") for i in g["penghancur"]],
         "sumber": f"{B1} Tabel 3.1 (hlm. 17), Topik 1 (hlm. 63)"},
        {"judul": "Pembuatan larutan pengikat", "rincian": "Larutkan atau dispersikan pengikat dalam pelarut sampai homogen. Bila memakai amilum, gunakan air panas dan aduk sampai terbentuk massa seperti gel jernih (musilago).",
         "bahan": [_baris(i, bobot, batch) for i in g["pengikat"]] + [_baris(i, bobot, batch, catatan="Dilarutkan dalam cairan pengikat.") for i in cair],
         "sumber": f"{B1} §3.2, Topik 1 (hlm. 63)"},
        {"judul": "Granulasi (pembentukan massa basah)", "rincian": "Tambahkan larutan pengikat sedikit demi sedikit sambil diaduk perlahan sampai terbentuk massa granul. Cek kelembapan massa; pengikat berlebih dapat memperlama waktu hancur, sedangkan pengikat terlalu sedikit membuat tablet rapuh.",
         "bahan": [], "sumber": f"{B1} §3.2 (hlm. 13), Topik 1 (hlm. 63)"},
        {"judul": "Pengayakan basah", "rincian": "Ayak massa basah dengan ayakan mesh 12 (atau 14).", "bahan": [], "sumber": f"{B1} hlm. 17 dan 63"},
        {"judul": "Pengeringan", "rincian": "Keringkan granul di oven pada wadah yang permukaannya luas, sekitar 50–60 °C. Modul mencantumkan 60 °C ±30 menit (hlm. 17) dan 50 °C 2 × 30 menit dengan pengayakan mesh 16 di tengah (hlm. 63). Keringkan sampai kadar lembap sesuai target.",
         "bahan": [], "sumber": f"{B1} hlm. 17 dan 63"},
        {"judul": "Pengayakan kering dan evaluasi granul", "rincian": "Ayak granul kering dengan mesh 22/44 untuk memisahkan serbuk halus. Bila serbuk halus lebih dari 10% bobot granul, ulangi granulasi (recycle). Periksa kadar lembap, kerapatan, kompresibilitas, laju alir, dan sudut diam.",
         "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 64)"},
    ]
    luar = [_baris(i, bobot, batch, 0.5, f"Bagian ekstragranular. {pecah}") for i in g["penghancur"]] + [_baris(i, bobot, batch) for i in g["glidan"]]
    if luar:
        langkah.append({"judul": "Pencampuran fase luar", "rincian": "Hitung fase luar berdasarkan bobot granul yang diperoleh. Masukkan penghancur bagian luar dan glidan satu per satu, lalu campur sekitar 10 menit.",
                        "bahan": luar, "sumber": f"{B1} Tabel 3.1 (hlm. 17), Topik 1 (hlm. 64)"})
    langkah += _langkah_akhir(g, bobot, batch, "granul")
    return {"langkah": _pasang_alat(langkah, "granulasi_basah"), "alat": _alat("granulasi_basah")}


def _rencana_granulasi_kering(g: dict, bobot, batch) -> dict:
    dalam = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["pengikat"] + g["lain"] + g["pembasah"])
    pecah = "Contoh pembagian 50:50, sesuaikan dengan formula acuan."
    langkah = [
        {"judul": "Penghalusan, pengayakan, dan penimbangan", "rincian": "Haluskan dan ayak bahan, lalu timbang sesuai jumlah per batch.", "bahan": [], "sumber": f"{B1} §3.3.3"},
        {"judul": "Pencampuran sebelum kompaksi", "rincian": "Campur bahan dari jumlah terkecil lebih dulu (pengenceran geometris), termasuk penghancur bagian dalam. Tidak memakai cairan pengikat.",
         "bahan": [_baris(i, bobot, batch) for i in dalam] + [_baris(i, bobot, batch, 0.5, f"Bagian intragranular. {pecah}") for i in g["penghancur"]],
         "sumber": f"{B1} §3.3.3"},
        {"judul": "Kompaksi", "rincian": "Padatkan campuran dengan roller compaction menjadi lembaran (cara yang umum), atau dengan slugging menjadi slug berdiameter sekitar 25 mm dan tebal 10–15 mm. Slugging kurang cocok untuk serbuk berkerapatan rendah karena bobot slug mudah bervariasi.",
         "bahan": [], "sumber": f"{B1} §3.3.3 (hlm. 18)"},
        {"judul": "Penggilingan dan pengayakan", "rincian": "Giling lembaran atau slug, lalu ayak menjadi granul dengan ukuran yang diinginkan. Serbuk halus yang lolos dapat dikompaksi ulang.",
         "bahan": [], "sumber": f"{B1} §3.3.3 (hlm. 18)"},
    ]
    luar = [_baris(i, bobot, batch, 0.5, f"Bagian ekstragranular. {pecah}") for i in g["penghancur"]] + [_baris(i, bobot, batch) for i in g["glidan"]]
    if luar:
        langkah.append({"judul": "Pencampuran bahan ekstragranular", "rincian": "Campurkan granul dengan penghancur bagian luar dan glidan.", "bahan": luar, "sumber": f"{B1} §3.3.3 (hlm. 18)"})
    langkah += _langkah_akhir(g, bobot, batch, "granul")
    return {"langkah": _pasang_alat(langkah, "granulasi_kering"), "alat": _alat("granulasi_kering")}


def _langkah_akhir(g: dict, bobot, batch, massa: str) -> list[dict]:
    akhir = []
    if g["pelincir"]:
        akhir.append({
            "judul": "Penambahan lubricant (paling akhir)",
            "rincian": f"Tambahkan lubricant paling akhir ke {massa}, dengan waktu campur lebih singkat dari tahap sebelumnya. Pencampuran lubricant hidrofobik seperti magnesium stearat yang terlalu lama dapat menurunkan kekerasan tablet dan memperlambat waktu hancur dan disolusi.",
            "bahan": [_baris(i, bobot, batch) for i in g["pelincir"]],
            "sumber": f"{B1} Tabel 3.1; Handbook of Pharmaceutical Excipients (magnesium stearat)",
        })
    akhir.append({
        "judul": "Pencetakan tablet",
        "rincian": "Optimasi bobot dengan mencetak satu tablet, lalu atur kekerasan (target praktikum di modul 70–120 N). Setelah sesuai, masukkan massa cetak ke hopper mesin tablet dan cetak sampai habis. Catat semua hasil pada lembar kerja.",
        "bahan": [],
        "sumber": f"{B1} Topik 1 (hlm. 64)",
    })
    akhir.append({
        "judul": "Evaluasi tablet",
        "rincian": "Periksa tampilan fisik, keseragaman bobot, ketebalan dan diameter, kekerasan, kerapuhan, waktu hancur, kadar, dan disolusi sesuai farmakope.",
        "bahan": [],
        "sumber": f"{B2} §6.3",
    })
    return akhir


ALAT_UMUM_AWAL = [
    ("Timbangan analitik", "Menimbang zat aktif dan eksipien", "Penyiapan"),
    ("Mortir dan stamper atau mesin penggiling (mill)", "Menghaluskan bahan", "Penyiapan"),
    ("Ayakan", "Menyeragamkan ukuran partikel", "Penyiapan"),
    ("Cube mixer atau V-mixer", "Mencampur serbuk atau granul", "Pencampuran"),
]
ALAT_METODE = {
    "kempa_langsung": [],
    "granulasi_basah": [
        ("Gelas beaker, pengaduk, dan penangas atau hot plate", "Membuat larutan atau musilago pengikat", "Granulasi"),
        ("Granulator", "Membentuk massa basah menjadi granul", "Granulasi"),
        ("Ayakan mesh 12, 16, dan 22/44", "Mengayak granul basah, granul setengah kering, dan memisahkan serbuk halus", "Granulasi"),
        ("Oven", "Mengeringkan granul", "Pengeringan"),
        ("Moisture balance", "Mengukur kadar lembap granul", "Evaluasi granul"),
    ],
    "granulasi_kering": [
        ("Roller compactor atau mesin slugging", "Memadatkan campuran serbuk tanpa cairan", "Kompaksi"),
        ("Mesin penggiling dan ayakan", "Mengubah lembaran atau slug menjadi granul", "Kompaksi"),
    ],
}
ALAT_UMUM_AKHIR = [
    ("Gelas ukur atau alat uji kerapatan mampat (tapped density tester)", "Mengukur kerapatan, Indeks Carr, dan Rasio Hausner", "Evaluasi massa cetak"),
    ("Corong uji alir", "Mengukur laju alir dan sudut diam", "Evaluasi massa cetak"),
    ("Mesin tablet single punch", "Mencetak tablet", "Pencetakan"),
    ("Jangka sorong atau mikrometer", "Mengukur ketebalan dan diameter tablet", "Evaluasi tablet"),
    ("Hardness tester", "Mengukur kekerasan tablet", "Evaluasi tablet"),
    ("Friability tester", "Mengukur kerapuhan tablet", "Evaluasi tablet"),
    ("Alat uji waktu hancur", "Mengukur waktu hancur tablet", "Evaluasi tablet"),
    ("Alat uji disolusi", "Mengukur pelepasan zat aktif", "Evaluasi tablet"),
]


# Alat per langkah: saran umum, mengikuti alat yang disebut modul praktikum (cube mixer, oven, ayakan mesh 12/16/22/44,
# mesin tablet single punch) dan alat laboratorium farmasetika yang lazim. Kunci = judul langkah; "*" berlaku untuk semua metode.
TIMBANGAN = ("Timbangan analitik", "menimbang tiap bahan sesuai jumlah per batch")
WADAH_TIMBANG = ("Kertas timbang atau cawan, sendok tanduk/spatula", "wadah dan alat ambil bahan saat menimbang")
MORTIR = ("Mortir dan stamper atau mesin penggiling (mill)", "menghaluskan bahan yang menggumpal atau berukuran besar")
AYAKAN = ("Ayakan (mesh sesuai ukuran partikel target)", "menyeragamkan ukuran partikel serbuk")
MIXER = ("Cube mixer atau V-mixer", "mencampur serbuk sampai homogen")
MIXER_KECIL = ("Mortir dan stamper (skala kecil) atau cube mixer/V-mixer", "pengenceran geometris, bahan masuk bertahap sampai homogen")
AYAKAN_HALUS = ("Ayakan halus", "memecah gumpalan bahan sebelum ditambahkan agar tersebar merata")
UJI_ALIR = ("Gelas ukur/tapped density tester dan corong uji alir", "memeriksa kerapatan, Indeks Carr, laju alir, dan sudut diam massa cetak")

ALAT_LANGKAH: dict[str, dict[str, list[tuple[str, str]]]] = {
    "*": {
        "Penambahan penghancur": [MIXER],
        "Penambahan glidan": [AYAKAN_HALUS, MIXER],
        "Penambahan lubricant (paling akhir)": [AYAKAN_HALUS, ("Cube mixer atau V-mixer", "mencampur lubricant dengan waktu singkat, lebih pendek dari tahap sebelumnya")],
        "Pencetakan tablet": [
            ("Mesin tablet single punch (punch dan die)", "mencetak tablet; atur bobot dan tekanan kompresi"),
            TIMBANGAN[:1] + ("menimbang tablet saat optimasi bobot",),
            ("Hardness tester", "memeriksa kekerasan saat penyetelan (target modul 70–120 N)"),
        ],
        "Evaluasi tablet": [
            ("Timbangan analitik", "keseragaman bobot"),
            ("Jangka sorong atau mikrometer", "ketebalan dan diameter"),
            ("Hardness tester", "kekerasan"),
            ("Friability tester", "kerapuhan"),
            ("Alat uji waktu hancur (disintegration tester)", "waktu hancur"),
            ("Alat uji disolusi dan spektrofotometer UV-Vis atau HPLC", "disolusi dan penetapan kadar"),
        ],
    },
    "kempa_langsung": {
        "Penghalusan dan pengayakan (pre-milling)": [MORTIR, AYAKAN],
        "Penimbangan": [TIMBANGAN, WADAH_TIMBANG],
        "Pencampuran utama (pengenceran geometris)": [MIXER_KECIL, ("Spatula/sudip", "mengumpulkan serbuk yang menempel di dinding wadah")],
        "Pencetakan tablet": [UJI_ALIR],  # ditambahkan di depan alat umum pencetakan
    },
    "granulasi_basah": {
        "Penghalusan dan penimbangan": [MORTIR, TIMBANGAN, WADAH_TIMBANG],
        "Pencampuran fase dalam": [("Cube mixer", "mencampur fase dalam, sekitar 10 menit per tahap (alat yang dipakai di modul)")],
        "Pembuatan larutan pengikat": [
            ("Gelas beaker dan batang pengaduk", "melarutkan atau mendispersikan pengikat"),
            ("Gelas ukur", "mengukur volume pelarut"),
            ("Hot plate atau penangas air", "memanaskan air untuk musilago amilum"),
        ],
        "Granulasi (pembentukan massa basah)": [
            ("Mortir dan stamper besar atau mixer granulator", "mengaduk serbuk sambil larutan pengikat ditambahkan sedikit demi sedikit"),
            ("Pipet atau gelas ukur", "menambahkan larutan pengikat secara bertahap"),
        ],
        "Pengayakan basah": [("Ayakan mesh 12 (atau 14)", "membentuk granul dari massa basah")],
        "Pengeringan": [
            ("Oven", "mengeringkan granul pada sekitar 50–60 °C"),
            ("Nampan/loyang berpermukaan luas", "menebar granul tipis agar kering merata"),
            ("Ayakan mesh 16", "mengayak granul setengah kering di tengah pengeringan"),
            ("Moisture balance", "memastikan kadar lembap granul sesuai target"),
        ],
        "Pengayakan kering dan evaluasi granul": [
            ("Ayakan mesh 22/44", "memisahkan granul dari serbuk halus"),
            ("Timbangan analitik", "menimbang fraksi serbuk halus (batas 10%) dan bobot granul"),
            ("Moisture balance", "kadar lembap granul"),
            UJI_ALIR,
        ],
        "Pencampuran fase luar": [TIMBANGAN[:1] + ("menimbang fase luar sesuai bobot granul yang diperoleh",), ("Cube mixer", "mencampur granul dengan fase luar sekitar 10 menit")],
    },
    "granulasi_kering": {
        "Penghalusan, pengayakan, dan penimbangan": [MORTIR, AYAKAN, TIMBANGAN, WADAH_TIMBANG],
        "Pencampuran sebelum kompaksi": [MIXER_KECIL],
        "Kompaksi": [
            ("Roller compactor", "memadatkan campuran menjadi lembaran (cara yang umum)"),
            ("Mesin tablet dengan punch besar (sekitar 25 mm)", "membuat slug bila memakai cara slugging"),
        ],
        "Penggilingan dan pengayakan": [
            ("Mesin penggiling (mill/oscillating granulator) atau mortir dan stamper", "memecah lembaran atau slug"),
            ("Ayakan (mesh sesuai ukuran granul target)", "menyeragamkan ukuran granul; serbuk halus dikompaksi ulang"),
        ],
        "Pencampuran bahan ekstragranular": [TIMBANGAN[:1] + ("menimbang bahan ekstragranular sesuai bobot granul",), MIXER],
        "Pencetakan tablet": [UJI_ALIR],
    },
}


def _pasang_alat(langkah: list[dict], metode: str) -> list[dict]:
    """Tambahkan daftar alat ke setiap langkah. Alat khusus metode didahulukan, lalu alat umum."""
    for l in langkah:
        daftar = ALAT_LANGKAH[metode].get(l["judul"], []) + ALAT_LANGKAH["*"].get(l["judul"], [])
        l["alat"] = [{"nama": n, "guna": g} for n, g in daftar]
    return langkah


def _alat(metode: str) -> list[dict]:
    return [{"nama": n, "fungsi": f, "tahap": t} for n, f, t in ALAT_UMUM_AWAL + ALAT_METODE[metode] + ALAT_UMUM_AKHIR]


def _peringatan(g: dict, metode: str) -> list[str]:
    p = []
    if not g["zat_aktif"]:
        p.append("Belum ada zat aktif yang dikenali, jadi urutan pencampuran belum lengkap.")
    if metode == "granulasi_basah" and not g["pengikat"]:
        p.append(f"Formula belum punya pengikat, padahal granulasi basah membutuhkan larutan pengikat (mis. PVP, gelatin 10–20%, atau musilago amilum 10–20%) ({B1} §3.2).")
    if metode == "kempa_langsung":
        p.append(f"Kempa langsung memerlukan eksipien dengan grade khusus kempa langsung, misalnya MCC PH 102, laktosa anhidrat, atau pati pregelatinasi ({B2} §6.2.2).")
    if not g["penghancur"]:
        p.append(f"Formula belum punya penghancur; tablet berisiko lama hancur ({B1} §3.2).")
    if not g["pelincir"]:
        p.append(f"Formula belum punya lubricant; tablet bisa melekat pada cetakan ({B1} §3.2).")
    for i in g["tak_dikenal"]:
        p.append(f"Peran {i['nama']} belum dikenal sistem, jadi belum ditempatkan dalam urutan. Tempatkan secara manual.")
    for i in g["penyalut"]:
        p.append(f"{i['nama']} umumnya dipakai pada larutan penyalut, jadi tidak dimasukkan ke tahap pencetakan inti.")
    return p


def rencana_produksi(item: list[dict], bentuk: str, bobot: float | None, batch: int | None, sifat: SifatProses | None) -> dict:
    if bentuk != "tablet":
        return {"tersedia": False, "pesan": teks.produksi_di_luar_cakupan(bentuk)}
    s = sifat or SifatProses()
    g: dict[str, list[dict]] = {k: [] for k in PERAN_LABEL}
    for i in item:
        x = {"nama": i["nama"], "kode": i["kode"], "persen": i["persen"], "peran": _peran(i)}
        g[x["peran"]].append(x)
    # Amilum lazim juga sebagai penghancur 5–20% (Buku 1 §3.2). Bila formula tidak punya penghancur lain, anggap amilum sebagai penghancur.
    if not g["penghancur"]:
        for x in [x for x in g["pengisi"] if x["kode"] in KODE_AMILUM]:
            g["pengisi"].remove(x)
            x["peran"] = "penghancur"
            g["penghancur"].append(x)
    pz = [x["persen"] for x in g["zat_aktif"]]
    proporsi = sum(pz) if pz and all(v is not None for v in pz) else None
    saran = saran_metode(s, proporsi)
    pembuat = {"kempa_langsung": _rencana_kempa_langsung, "granulasi_basah": _rencana_granulasi_basah, "granulasi_kering": _rencana_granulasi_kering}
    rencana = {}
    for m in METODE:
        r = pembuat[m](g, bobot, batch)
        r["label"] = LABEL_METODE[m]
        r["peringatan"] = _peringatan(g, m)
        rencana[m] = r
    return {
        "tersedia": True,
        "sifat": s.model_dump(),
        "saran": saran,
        "rencana": rencana,
        "ada_jumlah": bool(bobot),
        "ada_batch": bool(bobot and batch),
        "catatan": teks.CATATAN_PRODUKSI,
        "sumber": SUMBER,
    }
