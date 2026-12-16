"""Rencana produksi tablet: saran metode, prosedur (bahan, jumlah, wadah, dan alat di tiap langkah), dan daftar alat.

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


def _angka(v: float) -> str:
    """Angka gaya Indonesia: 1.234,5"""
    s = f"{round(v, 2):,.2f}".rstrip("0").rstrip(".")
    return s.replace(",", "_").replace(".", ",").replace("_", ".")


def _nama(n: str) -> str:
    """Huruf awal kecil untuk dipakai di tengah kalimat, kecuali singkatan (PVP, MCC)."""
    return n[0].lower() + n[1:] if len(n) > 1 and n[1].islower() else n


def _sebut(x: dict, bobot, batch, bagian: float = 1.0) -> str:
    """'amlodipin besilat 70 g': jumlah per batch bila ada, lalu per tablet, lalu % b/b."""
    j = _jumlah(x["persen"], bobot, batch, bagian)
    if j["g_batch"] is not None:
        g = j["g_batch"]
        jml = f"{_angka(g / 1000)} kg" if g >= 1000 else f"{_angka(g)} g" if g >= 1 else f"{_angka(g * 1000)} mg"
    elif j["mg_satuan"] is not None:
        jml = f"{_angka(j['mg_satuan'])} mg per tablet"
    elif j["persen"] is not None:
        jml = f"({_angka(j['persen'])}% b/b)"
    else:
        jml = ""
    return f"{_nama(x['nama'])} {jml}".strip()


def _daftar(kata: list[str]) -> str:
    if len(kata) <= 1:
        return "".join(kata)
    return ", ".join(kata[:-1]) + (", dan " if len(kata) > 2 else " dan ") + kata[-1]


def _semua_bahan(g: dict) -> list[dict]:
    return _urut_kecil_dulu([x for k in PERAN_LABEL if k not in ("tak_dikenal", "penyalut") for x in g[k]])


def _kalimat_timbang(g: dict, bobot, batch) -> str:
    bahan = _semua_bahan(g)
    if not bahan:
        return "Timbang setiap bahan sesuai formula dengan timbangan analitik."
    return (f"Timbang setiap bahan dengan timbangan analitik di atas kertas timbang atau cawan, ambil dengan sendok tanduk atau spatula: "
            f"{_daftar([_sebut(x, bobot, batch) for x in bahan])}.")


def _kalimat_geometris(daftar: list[dict], bobot, batch, tambahan: list[tuple[str, str]] | None = None) -> str:
    """Pengenceran geometris di mortir: bahan terkecil masuk lebih dulu (Buku 1 hlm. 17).

    tambahan: bahan yang masuk setelah daftar, sebagai pasangan (sebutan lengkap, nama pendek).
    """
    isi = [(_sebut(x, bobot, batch), _nama(x["nama"])) for x in daftar] + (tambahan or [])
    if not isi:
        return "Belum ada bahan yang dikenali untuk dicampur."
    (a, na) = isi[0]
    if len(isi) == 1:
        t = f"Masukkan {a} ke dalam mortir dan aduk dengan stamper."
    else:
        (b, nb) = isi[1]
        t = (f"Masukkan {a} ke dalam mortir, tambahkan sebagian dari {b} kira-kira sama banyak dengan {na}, lalu aduk dengan stamper sampai homogen. "
             f"Tambahkan sisa {nb} sedikit demi sedikit, setiap kali kira-kira sebanyak campuran yang sudah ada di mortir, sambil terus diaduk.")
        if len(isi) > 2:
            t += f" Lanjutkan dengan cara yang sama untuk {_daftar([x for x, _ in isi[2:]])}."
    return t + (" Kerok serbuk yang menempel di dinding mortir dan stamper dengan sudip agar ikut tercampur. "
                "Untuk batch besar, pindahkan campuran ke cube mixer atau V-mixer dan campur sampai homogen.")


def _rencana_kempa_langsung(g: dict, bobot, batch) -> dict:
    campur = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["pengikat"] + g["lain"] + g["pembasah"])
    langkah = [
        {"judul": "Penghalusan dan pengayakan (pre-milling)",
         "rincian": "Gerus bahan yang menggumpal atau berbutir kasar di dalam mortir dengan stamper (untuk jumlah besar, pakai mesin penggiling), lalu ayak dengan ayakan agar ukuran partikel seragam. Ukuran partikel menentukan sifat kompresi campuran.",
         "bahan": [], "sumber": f"{B2} §6.2.3; {B1} §3.3.1"},
        {"judul": "Penimbangan", "rincian": _kalimat_timbang(g, bobot, batch), "bahan": [], "sumber": f"{B1} Topik 1"},
        {"judul": "Pencampuran utama (pengenceran geometris)", "rincian": _kalimat_geometris(campur, bobot, batch),
         "bahan": [_baris(i, bobot, batch) for i in campur], "sumber": f"{B1} hlm. 17; {B2} §6.2.3"},
    ]
    if g["penghancur"]:
        langkah.append({"judul": "Penambahan penghancur",
                        "rincian": f"Masukkan campuran utama ke dalam cube mixer atau V-mixer, tambahkan {_daftar([_sebut(i, bobot, batch) for i in g['penghancur']])}, lalu campur sampai homogen.",
                        "bahan": [_baris(i, bobot, batch) for i in g["penghancur"]], "sumber": f"{B2} §6.2.2"})
    if g["glidan"]:
        langkah.append({"judul": "Penambahan glidan",
                        "rincian": f"Ayak {_daftar([_sebut(i, bobot, batch) for i in g['glidan']])} dengan ayakan halus untuk memecah gumpalan, lalu masukkan ke campuran di dalam cube mixer atau V-mixer dan campur sampai homogen. Glidan memperbaiki aliran serbuk dari hopper ke cetakan.",
                        "bahan": [_baris(i, bobot, batch) for i in g["glidan"]], "sumber": f"{B2} §6.2.2"})
    langkah += _langkah_akhir(g, bobot, batch, "campuran serbuk", uji_alir=True)
    return {"langkah": langkah, "alat": _alat("kempa_langsung")}


def _rencana_granulasi_basah(g: dict, bobot, batch) -> dict:
    dalam = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["lain"] + [x for x in g["pembasah"] if x["kode"] not in KODE_CAIR])
    cair = [x for x in g["pembasah"] if x["kode"] in KODE_CAIR]
    pecah = "Contoh pembagian 50:50, sesuaikan dengan formula acuan."
    za = [x for x in dalam if x["peran"] == "zat_aktif"]
    pembawa = [x for x in dalam if x["peran"] != "zat_aktif"]
    hancur_dalam = [f"{_sebut(i, bobot, batch, 0.5)} (bagian dalam)" for i in g["penghancur"]]
    awal = [_sebut(x, bobot, batch) for x in pembawa] + hancur_dalam
    fase_dalam = ""
    if za:
        fase_dalam += (f"Bila dosis {_daftar([_nama(x['nama']) for x in za])} kecil, campur dulu di dalam mortir dengan sebagian pengisi dalam jumlah setara "
                       "dan aduk dengan stamper sampai homogen (pengenceran geometris). ")
    if awal:
        fase_dalam += f"Masukkan {_daftar(awal)} ke dalam cube mixer, lalu campur sekitar 10 menit. "
    if za:
        fase_dalam += f"Tambahkan {_daftar([_sebut(x, bobot, batch) for x in za])} (atau pra-campurannya) sedikit demi sedikit ke dalam cube mixer, lalu campur lagi sekitar 10 menit."
    if g["pengikat"] or cair:
        pengikat = _daftar([_sebut(i, bobot, batch) for i in g["pengikat"] + cair])
        larutan = (f"Ukur pelarut (sesuai formula acuan, misalnya air) dengan gelas ukur dan tuang ke dalam gelas beaker. Masukkan {pengikat}, "
                   "lalu aduk dengan batang pengaduk sampai larut atau terdispersi homogen.")
    else:
        larutan = "Formula belum punya pengikat. Siapkan larutan pengikat sesuai formula acuan di dalam gelas beaker dan aduk dengan batang pengaduk sampai homogen."
    larutan += " Bila memakai amilum sebagai pengikat, panaskan airnya di atas hot plate atau penangas air dan aduk sampai terbentuk massa seperti gel jernih (musilago)."
    langkah = [
        {"judul": "Penghalusan dan penimbangan",
         "rincian": "Gerus bahan yang menggumpal atau kasar di dalam mortir dengan stamper. " + _kalimat_timbang(g, bobot, batch),
         "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 63)"},
        {"judul": "Pencampuran fase dalam", "rincian": fase_dalam.strip() or "Belum ada bahan fase dalam yang dikenali.",
         "bahan": [_baris(i, bobot, batch) for i in dalam] + [_baris(i, bobot, batch, 0.5, f"Bagian intragranular. {pecah}") for i in g["penghancur"]],
         "sumber": f"{B1} Tabel 3.1 (hlm. 17), Topik 1 (hlm. 63)"},
        {"judul": "Pembuatan larutan pengikat", "rincian": larutan,
         "bahan": [_baris(i, bobot, batch) for i in g["pengikat"]] + [_baris(i, bobot, batch, catatan="Dilarutkan dalam cairan pengikat.") for i in cair],
         "sumber": f"{B1} §3.2, Topik 1 (hlm. 63)"},
        {"judul": "Granulasi (pembentukan massa basah)",
         "rincian": "Pindahkan campuran fase dalam ke dalam mortir besar (atau mixer granulator). Tuangkan larutan pengikat sedikit demi sedikit dengan pipet atau gelas ukur sambil diaduk perlahan dengan stamper sampai terbentuk massa granul. Cek kelembapan massa; pengikat berlebih dapat memperlama waktu hancur, sedangkan pengikat terlalu sedikit membuat tablet rapuh.",
         "bahan": [], "sumber": f"{B1} §3.2 (hlm. 13), Topik 1 (hlm. 63)"},
        {"judul": "Pengayakan basah",
         "rincian": "Tekan massa basah melewati ayakan mesh 12 (atau 14) sampai terbentuk granul basah, lalu tampung granul di atas nampan atau loyang.",
         "bahan": [], "sumber": f"{B1} hlm. 17 dan 63"},
        {"judul": "Pengeringan",
         "rincian": "Ratakan granul tipis di atas nampan atau loyang berpermukaan luas, lalu keringkan di dalam oven sekitar 50–60 °C. Modul mencantumkan 60 °C ±30 menit (hlm. 17) dan 50 °C 2 × 30 menit dengan pengayakan mesh 16 di tengah (hlm. 63): setelah 30 menit pertama, ayak granul setengah kering dengan ayakan mesh 16, lalu keringkan lagi. Cek kadar lembap dengan moisture balance sampai sesuai target.",
         "bahan": [], "sumber": f"{B1} hlm. 17 dan 63"},
        {"judul": "Pengayakan kering dan evaluasi granul",
         "rincian": "Ayak granul kering dengan ayakan mesh 22/44 untuk memisahkan serbuk halus, lalu timbang granul dan serbuk halus dengan timbangan analitik. Bila serbuk halus lebih dari 10% bobot granul, ulangi granulasi (recycle). Periksa kadar lembap dengan moisture balance, kerapatan dan kompresibilitas (Indeks Carr, Rasio Hausner) dengan gelas ukur atau tapped density tester, serta laju alir dan sudut diam dengan corong uji alir.",
         "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 64)"},
    ]
    luar_sebut = [f"{_sebut(i, bobot, batch, 0.5)} (bagian luar)" for i in g["penghancur"]] + [_sebut(i, bobot, batch) for i in g["glidan"]]
    luar = [_baris(i, bobot, batch, 0.5, f"Bagian ekstragranular. {pecah}") for i in g["penghancur"]] + [_baris(i, bobot, batch) for i in g["glidan"]]
    if luar:
        langkah.append({"judul": "Pencampuran fase luar",
                        "rincian": f"Timbang granul yang diperoleh dengan timbangan analitik, lalu hitung ulang fase luar berdasarkan bobot granul itu. Masukkan granul ke dalam cube mixer, tambahkan {_daftar(luar_sebut)} satu per satu, lalu campur sekitar 10 menit.",
                        "bahan": luar, "sumber": f"{B1} Tabel 3.1 (hlm. 17), Topik 1 (hlm. 64)"})
    langkah += _langkah_akhir(g, bobot, batch, "granul", uji_alir=False)
    return {"langkah": langkah, "alat": _alat("granulasi_basah")}


def _rencana_granulasi_kering(g: dict, bobot, batch) -> dict:
    dalam = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["pengikat"] + g["lain"] + g["pembasah"])
    pecah = "Contoh pembagian 50:50, sesuaikan dengan formula acuan."
    hancur_dalam = [(f"{_sebut(i, bobot, batch, 0.5)} (bagian dalam)", _nama(i["nama"])) for i in g["penghancur"]]
    langkah = [
        {"judul": "Penghalusan, pengayakan, dan penimbangan",
         "rincian": "Gerus bahan yang menggumpal atau kasar di dalam mortir dengan stamper, lalu ayak dengan ayakan. " + _kalimat_timbang(g, bobot, batch),
         "bahan": [], "sumber": f"{B1} §3.3.3"},
        {"judul": "Pencampuran sebelum kompaksi",
         "rincian": _kalimat_geometris(dalam, bobot, batch, hancur_dalam) + " Tahap ini tidak memakai cairan pengikat.",
         "bahan": [_baris(i, bobot, batch) for i in dalam] + [_baris(i, bobot, batch, 0.5, f"Bagian intragranular. {pecah}") for i in g["penghancur"]],
         "sumber": f"{B1} §3.3.3"},
        {"judul": "Kompaksi",
         "rincian": "Masukkan campuran ke hopper roller compactor dan padatkan menjadi lembaran (cara yang umum). Cara lain adalah slugging: cetak campuran dengan mesin tablet berpunch besar menjadi slug berdiameter sekitar 25 mm dan tebal 10–15 mm. Slugging kurang cocok untuk serbuk berkerapatan rendah karena bobot slug mudah bervariasi.",
         "bahan": [], "sumber": f"{B1} §3.3.3 (hlm. 18)"},
        {"judul": "Penggilingan dan pengayakan",
         "rincian": "Pecah lembaran atau slug dengan mesin penggiling (mill atau oscillating granulator), atau gerus kasar di dalam mortir dengan stamper, lalu ayak dengan ayakan sampai granul berukuran sesuai keinginan. Serbuk halus yang lolos ayakan dapat dikompaksi ulang.",
         "bahan": [], "sumber": f"{B1} §3.3.3 (hlm. 18)"},
    ]
    luar_sebut = [f"{_sebut(i, bobot, batch, 0.5)} (bagian luar)" for i in g["penghancur"]] + [_sebut(i, bobot, batch) for i in g["glidan"]]
    luar = [_baris(i, bobot, batch, 0.5, f"Bagian ekstragranular. {pecah}") for i in g["penghancur"]] + [_baris(i, bobot, batch) for i in g["glidan"]]
    if luar:
        langkah.append({"judul": "Pencampuran bahan ekstragranular",
                        "rincian": f"Masukkan granul ke dalam cube mixer atau V-mixer, tambahkan {_daftar(luar_sebut)}, lalu campur sampai homogen.",
                        "bahan": luar, "sumber": f"{B1} §3.3.3 (hlm. 18)"})
    langkah += _langkah_akhir(g, bobot, batch, "granul", uji_alir=True)
    return {"langkah": langkah, "alat": _alat("granulasi_kering")}


def _langkah_akhir(g: dict, bobot, batch, massa: str, uji_alir: bool) -> list[dict]:
    akhir = []
    if g["pelincir"]:
        akhir.append({
            "judul": "Penambahan lubricant (paling akhir)",
            "rincian": f"Ayak {_daftar([_sebut(i, bobot, batch) for i in g['pelincir']])} dengan ayakan halus, lalu taburkan ke {massa} di dalam cube mixer atau V-mixer. Campur sebentar saja, lebih singkat dari tahap sebelumnya. Pencampuran lubricant hidrofobik seperti magnesium stearat yang terlalu lama dapat menurunkan kekerasan tablet dan memperlambat waktu hancur dan disolusi.",
            "bahan": [_baris(i, bobot, batch) for i in g["pelincir"]],
            "sumber": f"{B1} Tabel 3.1; Handbook of Pharmaceutical Excipients (magnesium stearat)",
        })
    cetak = ""
    if uji_alir:
        cetak += "Periksa dulu massa cetak: ukur kerapatan, Indeks Carr, dan Rasio Hausner dengan gelas ukur atau tapped density tester, serta laju alir dan sudut diam dengan corong uji alir. "
    target = f"{_angka(bobot)} mg" if bobot else "bobot target"
    cetak += (f"Pasang punch dan die pada mesin tablet single punch, masukkan sedikit massa cetak ke hopper, cetak satu tablet, lalu timbang dengan timbangan analitik dan atur bobot sampai {target}. "
              "Periksa kekerasannya dengan hardness tester dan atur tekanan kompresi sampai sesuai (target praktikum di modul 70–120 N). "
              "Setelah sesuai, isi hopper dengan seluruh massa cetak dan cetak sampai habis. Catat semua hasil pada lembar kerja.")
    akhir.append({"judul": "Pencetakan tablet", "rincian": cetak, "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 64)"})
    akhir.append({
        "judul": "Evaluasi tablet",
        "rincian": "Amati tampilan fisik tablet. Timbang tablet satu per satu dengan timbangan analitik untuk keseragaman bobot, ukur ketebalan dan diameter dengan jangka sorong atau mikrometer, kekerasan dengan hardness tester, kerapuhan dengan friability tester, dan waktu hancur dengan alat uji waktu hancur. Uji disolusi dengan alat uji disolusi, dan tetapkan kadar dengan spektrofotometer UV-Vis atau HPLC. Jumlah sampel dan syarat mengikuti farmakope.",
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
