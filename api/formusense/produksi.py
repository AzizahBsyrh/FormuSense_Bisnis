"""Rencana produksi tablet: saran metode, prosedur (bahan, jumlah, wadah, dan alat di tiap langkah), dan daftar alat.

Semua aturan berbasis modul praktikum dan rujukan baku, tanpa prediksi angka:
- Modul Teori FTSO Buku 1 (Prodi Farmasi UII): Subbab 3.2 eksipien tablet, Subbab 3.3 granulasi,
  Tabel 3.1 fase dalam/fase luar, Topik 1 prosedur granulasi basah (hlm. 61–64).
- Modul Teori FTSO Buku 2: Subbab 6.2 kempa langsung, Subbab 6.3 evaluasi mutu.
- Handbook of Pharmaceutical Excipients, monografi magnesium stearat (lama pencampuran lubricant).

Hasilnya selalu berlabel "saran umum", bukan SOP produksi.
"""

from __future__ import annotations

import re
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
    "Modul Teori Formulasi dan Teknologi Sediaan Obat Buku 1, Prodi Farmasi UII: Subbab 3.2 Eksipien tablet, Subbab 3.3 Granulasi, Topik 1 (prosedur granulasi basah).",
    "Modul Teori Formulasi dan Teknologi Sediaan Obat Buku 2, Prodi Farmasi UII: Subbab 6.2 Metode kempa langsung, Subbab 6.3 Evaluasi mutu.",
    "Handbook of Pharmaceutical Excipients, monografi magnesium stearat (pengaruh lama pencampuran lubricant).",
]

# Peran proses per bahan. Talk dipakai sebagai glidan/antiadheren, bukan lubricant utama (Buku 1 Subbab 3.2).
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
    """Pohon keputusan dari Buku 1 Subbab 3.3: sifat alir, ketahanan panas/lembap, dan dosis zat aktif."""
    alasan: list[str] = []
    besar = proporsi_za is not None and proporsi_za >= 50
    peka = "tidak" in (s.tahan_panas, s.tahan_lembap)
    if besar:
        alasan.append(f"Zat aktif mengisi sekitar {proporsi_za:.0f}% bobot tablet, jadi sifat alir dan kompresibilitas campuran banyak ditentukan oleh zat aktif.")
    elif proporsi_za is not None:
        alasan.append(f"Zat aktif sekitar {proporsi_za:.0f}% bobot tablet (kurang dari separuh), jadi sifat campuran tidak didominasi zat aktif.")

    if peka:
        yang = " dan ".join(x for x, v in (("panas", s.tahan_panas), ("lembap", s.tahan_lembap)) if v == "tidak")
        alasan.append(f"Zat aktif tidak tahan {yang}, jadi granulasi basah (memakai cairan dan pengeringan) sebaiknya dihindari ({B1} Subbab 3.3).")
        if s.sifat_alir == "baik" and not besar:
            metode = "kempa_langsung"
            alasan.append(f"Sifat alir baik dan proporsi zat aktif yang tidak dominan memenuhi syarat kempa langsung, yang tidak memakai cairan maupun panas ({B1} Subbab 3.3.1).")
        else:
            metode = "granulasi_kering"
            alasan.append(f"Granulasi kering memperbaiki sifat alir tanpa cairan pengikat dan tanpa pemanasan, sesuai untuk bahan yang peka lembap dan panas ({B1} Subbab 3.3.3).")
    elif s.sifat_alir == "buruk" or besar:
        metode = "granulasi_basah"
        if s.sifat_alir == "buruk":
            alasan.append("Sifat alir buruk perlu diperbaiki lewat granulasi agar aliran ke cetakan konstan dan bobot tablet seragam.")
        if s.tahan_panas == "ya" and s.tahan_lembap == "ya":
            alasan.append(f"Zat aktif tahan panas dan lembap, jadi granulasi basah dapat dipakai ({B1} Subbab 3.3).")
        else:
            alasan.append(f"Granulasi basah dipilih dengan syarat zat aktif tahan panas dan lembap. Bila ternyata tidak, gunakan granulasi kering ({B1} Subbab 3.3.3).")
    else:
        metode = "kempa_langsung"
        if s.sifat_alir in ("baik", "cukup"):
            alasan.append(f"Sifat alir {s.sifat_alir} dan proporsi zat aktif yang tidak dominan memenuhi syarat kempa langsung, metode yang paling sederhana dan cepat ({B1} Subbab 3.3.1).")
            if s.sifat_alir == "cukup":
                alasan.append("Karena sifat alir hanya cukup, pertimbangkan glidan. Bila keseragaman bobot bermasalah, beralih ke granulasi.")
        else:
            alasan.append(f"Karena zat aktif tidak dominan, kempa langsung adalah pilihan paling sederhana, asalkan sifat alir dan kompresibilitas campuran baik ({B1} Subbab 3.3.1).")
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


def _poin_timbang(g: dict, bobot, batch, awal: list[str] | None = None) -> list[dict]:
    """Sub-langkah penimbangan: kalimat pengantar lalu daftar bahan dengan jumlahnya (satu baris per bahan)."""
    poin = [_sub(k) for k in (awal or [])]
    bahan = _semua_bahan(g)
    if bahan:
        poin.append(_sub("Timbang setiap bahan dengan timbangan analitik di atas kertas timbang atau cawan, ambil dengan sendok tanduk atau spatula:",
                         [_sebut(x, bobot, batch) for x in bahan]))
    else:
        poin.append(_sub("Timbang setiap bahan sesuai formula dengan timbangan analitik."))
    return poin


def _sub(teks: str, daftar: list[str] | None = None) -> dict:
    """Sub-langkah tanpa judul (dirender a, b, c)."""
    return {"judul": None, "teks": teks, "alat": None, "sampel": None, "syarat": None, "daftar": daftar}


def _kalimat_timbang(g: dict, bobot, batch) -> str:
    bahan = _semua_bahan(g)
    if not bahan:
        return "Timbang setiap bahan sesuai formula dengan timbangan analitik."
    return (f"Timbang setiap bahan dengan timbangan analitik di atas kertas timbang atau cawan, ambil dengan sendok tanduk atau spatula: "
            f"{_daftar([_sebut(x, bobot, batch) for x in bahan])}.")


# Ambang skala alat: di atas sekitar 200 g serbuk, mortir dan stamper tidak lagi praktis (kapasitas mortir laboratorium
# terbatas, pengadukan manual tidak merata, dan lama). Batch praktikum FTSO umumnya puluhan sampai ratusan tablet
# (sekitar 20–150 g), jadi batch sebesar itu tetap memakai mortir; di atasnya langsung memakai mesin (cube mixer, mill).
BATAS_MORTIR_G = 200.0

# Durasi aduk. Yang berasal dari modul: granulasi basah, fase dalam dan fase luar masing-masing sekitar 10 menit di cube mixer
# (Buku 1 Topik 1, hlm. 63–64). Sisanya nilai lazim praktik formulasi (saran umum), bukan angka modul:
# - mortir: tiap penambahan pada pengenceran geometris diaduk sekitar 1–2 menit, campuran akhir sekitar 5 menit;
# - cube mixer pada kecepatan lazim 20–25 rpm: campur utama 10–15 menit, penghancur/glidan sekitar 5 menit;
# - lubricant dicampur paling singkat: 2–5 menit di mixer, sekitar 1 menit di mortir (pencampuran berlebih menurunkan kekerasan dan memperlambat disolusi).
RPM_MIXER = "20–25 rpm"


def _massa_batch(bobot, batch) -> float | None:
    """Total massa satu batch (g), atau None bila bobot/jumlah batch belum diisi."""
    return bobot * batch / 1000 if bobot and batch else None


def _skala_besar(bobot, batch) -> bool:
    """True bila batch lebih dari ambang mortir. Bila massa belum diketahui, dianggap skala praktikum (mortir)."""
    m = _massa_batch(bobot, batch)
    return m is not None and m > BATAS_MORTIR_G


def _kalimat_geometris(daftar: list[dict], bobot, batch, tambahan: list[tuple[str, str]] | None = None) -> str:
    """Pengenceran geometris: bahan terkecil masuk lebih dulu (Buku 1 hlm. 17).

    Alat dipilih dari massa batch: mortir dan stamper untuk skala praktikum, cube mixer untuk batch besar.
    tambahan: bahan yang masuk setelah daftar, sebagai pasangan (sebutan lengkap, nama pendek).
    """
    isi = [(_sebut(x, bobot, batch), _nama(x["nama"])) for x in daftar] + (tambahan or [])
    if not isi:
        return "Belum ada bahan yang dikenali untuk dicampur."
    (a, na) = isi[0]
    if _skala_besar(bobot, batch):
        if len(isi) == 1:
            return f"Masukkan {a} ke dalam cube mixer dan campur sekitar 10–15 menit pada {RPM_MIXER} sampai homogen."
        (b, nb) = isi[1]
        t = (f"Karena batch ini besar (sekitar {_angka(_massa_batch(bobot, batch))} g), pengenceran geometris dilakukan di dalam cube mixer. "
             f"Buat dulu pra-campuran {a} dengan sebagian dari {b} kira-kira sama banyak dengan {na} di dalam kantong plastik bersih yang tertutup, lalu kocok sekitar 1–2 menit sampai rata. "
             f"Masukkan pra-campuran itu ke dalam cube mixer, tambahkan sisa {nb} bertahap, setiap kali kira-kira sebanyak campuran yang sudah ada, dan campur sekitar 3–5 menit pada {RPM_MIXER} setiap kali menambah.")
        if len(isi) > 2:
            t += f" Lanjutkan dengan cara yang sama untuk {_daftar([x for x, _ in isi[2:]])}."
        return t + f" Setelah semua bahan masuk, campur lagi sekitar 10–15 menit pada {RPM_MIXER} sampai homogen."
    if len(isi) == 1:
        t = f"Masukkan {a} ke dalam mortir dan aduk dengan stamper sekitar 5 menit."
    else:
        (b, nb) = isi[1]
        t = (f"Masukkan {a} ke dalam mortir, tambahkan sebagian dari {b} kira-kira sama banyak dengan {na}, lalu aduk dengan stamper sekitar 1–2 menit sampai homogen. "
             f"Tambahkan sisa {nb} sedikit demi sedikit, setiap kali kira-kira sebanyak campuran yang sudah ada di mortir, dan aduk sekitar 1–2 menit setiap kali menambah.")
        if len(isi) > 2:
            t += f" Lanjutkan dengan cara yang sama untuk {_daftar([x for x, _ in isi[2:]])}."
        t += " Setelah semua bahan masuk, aduk lagi sekitar 5 menit."
    t += " Kerok serbuk yang menempel di dinding mortir dan stamper dengan sudip agar ikut tercampur."
    if _massa_batch(bobot, batch) is None:
        t += " Isi bobot tablet dan jumlah per batch agar alat pencampur disesuaikan dengan besar batch."
    return t


def _kalimat_giling(bobot, batch, awal: str = "Gerus bahan yang menggumpal atau berbutir kasar") -> str:
    if _skala_besar(bobot, batch):
        return awal.replace("Gerus", "Giling") + " dengan mesin penggiling (mill)"
    return awal + " di dalam mortir dengan stamper"


def _rencana_kempa_langsung(g: dict, bobot, batch) -> dict:
    campur = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["pengikat"] + g["lain"] + g["pembasah"])
    langkah = [
        {"judul": "Penghalusan dan pengayakan (pre-milling)",
         "rincian": _kalimat_giling(bobot, batch) + ", lalu ayak dengan ayakan agar ukuran partikel seragam. Ukuran partikel menentukan sifat kompresi campuran.",
         "bahan": [], "sumber": f"{B2} Subbab 6.2.3; {B1} Subbab 3.3.1"},
        {"judul": "Penimbangan", "rincian": _kalimat_timbang(g, bobot, batch), "poin": _poin_timbang(g, bobot, batch), "bahan": [], "sumber": f"{B1} Topik 1"},
        {"judul": "Pencampuran utama (pengenceran geometris)", "rincian": _kalimat_geometris(campur, bobot, batch),
         "bahan": [_baris(i, bobot, batch) for i in campur], "sumber": f"{B1} hlm. 17; {B2} Subbab 6.2.3"},
    ]
    besar = _skala_besar(bobot, batch)
    wadah = "campuran di dalam cube mixer" if besar else "campuran di dalam mortir"
    aduk = f"campur sekitar 5 menit pada {RPM_MIXER} sampai homogen" if besar else "aduk dengan stamper sekitar 2–3 menit sampai homogen"
    if g["penghancur"]:
        langkah.append({"judul": "Penambahan penghancur",
                        "rincian": f"Tambahkan {_daftar([_sebut(i, bobot, batch) for i in g['penghancur']])} ke {wadah}, lalu {aduk}.",
                        "bahan": [_baris(i, bobot, batch) for i in g["penghancur"]], "sumber": f"{B2} Subbab 6.2.2"})
    if g["glidan"]:
        langkah.append({"judul": "Penambahan glidan",
                        "rincian": f"Ayak {_daftar([_sebut(i, bobot, batch) for i in g['glidan']])} dengan ayakan halus untuk memecah gumpalan, lalu masukkan ke {wadah} dan {aduk}. Glidan memperbaiki aliran serbuk dari hopper ke cetakan.",
                        "bahan": [_baris(i, bobot, batch) for i in g["glidan"]], "sumber": f"{B2} Subbab 6.2.2"})
    langkah += _langkah_akhir(g, bobot, batch, wadah, uji_alir=True, wadah_mortir=not besar)
    return {"langkah": _rapikan(langkah), "alat": _alat("kempa_langsung", besar)}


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
        pra_g = 2 * sum(_jumlah(x["persen"], bobot, batch)["g_batch"] or 0 for x in za)
        if pra_g > BATAS_MORTIR_G:
            fase_dalam += (f"Bila dosis {_daftar([_nama(x['nama']) for x in za])} kecil, buat dulu pra-campuran dengan sebagian pengisi dalam jumlah setara "
                           "di dalam kantong plastik bersih yang tertutup dan kocok sekitar 1–2 menit sampai rata (pengenceran geometris). ")
        else:
            fase_dalam += (f"Bila dosis {_daftar([_nama(x['nama']) for x in za])} kecil, campur dulu di dalam mortir dengan sebagian pengisi dalam jumlah setara "
                           "dan aduk dengan stamper sekitar 1–2 menit untuk tiap penambahan sampai homogen (pengenceran geometris). ")
    if awal:
        fase_dalam += f"Masukkan {_daftar(awal)} ke dalam cube mixer, lalu campur sekitar 10 menit pada {RPM_MIXER}. "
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
         "rincian": _kalimat_giling(bobot, batch, "Gerus bahan yang menggumpal atau kasar") + ". " + _kalimat_timbang(g, bobot, batch),
         "poin": _poin_timbang(g, bobot, batch, [_kalimat_giling(bobot, batch, "Gerus bahan yang menggumpal atau kasar") + "."]),
         "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 63)"},
        {"judul": "Pencampuran fase dalam", "rincian": fase_dalam.strip() or "Belum ada bahan fase dalam yang dikenali.",
         "bahan": [_baris(i, bobot, batch) for i in dalam] + [_baris(i, bobot, batch, 0.5, f"Bagian intragranular. {pecah}") for i in g["penghancur"]],
         "sumber": f"{B1} Tabel 3.1 (hlm. 17), Topik 1 (hlm. 63)"},
        {"judul": "Pembuatan larutan pengikat", "rincian": larutan,
         "bahan": [_baris(i, bobot, batch) for i in g["pengikat"]] + [_baris(i, bobot, batch, catatan="Dilarutkan dalam cairan pengikat.") for i in cair],
         "sumber": f"{B1} Subbab 3.2, Topik 1 (hlm. 63)"},
        {"judul": "Granulasi (pembentukan massa basah)",
         "rincian": ("Pindahkan campuran fase dalam ke dalam mixer granulator. Tuangkan larutan pengikat sedikit demi sedikit sambil mixer berputar pelan sampai terbentuk massa granul."
                     if _skala_besar(bobot, batch) else
                     "Pindahkan campuran fase dalam ke dalam mortir besar. Tuangkan larutan pengikat sedikit demi sedikit dengan pipet atau gelas ukur sambil diaduk perlahan dengan stamper sampai terbentuk massa granul.")
                    + " Cek kelembapan massa; pengikat berlebih dapat memperlama waktu hancur, sedangkan pengikat terlalu sedikit membuat tablet rapuh.",
         "bahan": [], "sumber": f"{B1} Subbab 3.2 (hlm. 13), Topik 1 (hlm. 63)"},
        {"judul": "Pengayakan basah",
         "rincian": "Tekan massa basah melewati ayakan mesh 12 (atau 14) sampai terbentuk granul basah, lalu tampung granul di atas nampan atau loyang.",
         "bahan": [], "sumber": f"{B1} hlm. 17 dan 63"},
        {"judul": "Pengeringan",
         "rincian": "Ratakan granul tipis di atas nampan atau loyang berpermukaan luas, lalu keringkan di dalam oven sekitar 50–60 °C. Modul mencantumkan 60 °C selama sekitar 30 menit (hlm. 17) dan 50 °C selama 2 kali 30 menit dengan pengayakan mesh 16 di tengah (hlm. 63): setelah 30 menit pertama, ayak granul setengah kering dengan ayakan mesh 16, lalu keringkan lagi. Cek kadar lembap dengan moisture balance sampai sesuai target.",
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
    langkah += _langkah_akhir(g, bobot, batch, "granul di dalam cube mixer", uji_alir=False)
    return {"langkah": _rapikan(langkah), "alat": _alat("granulasi_basah", _skala_besar(bobot, batch))}


def _rencana_granulasi_kering(g: dict, bobot, batch) -> dict:
    dalam = _urut_kecil_dulu(g["zat_aktif"] + g["pengisi"] + g["pengikat"] + g["lain"] + g["pembasah"])
    pecah = "Contoh pembagian 50:50, sesuaikan dengan formula acuan."
    hancur_dalam = [(f"{_sebut(i, bobot, batch, 0.5)} (bagian dalam)", _nama(i["nama"])) for i in g["penghancur"]]
    langkah = [
        {"judul": "Penghalusan, pengayakan, dan penimbangan",
         "rincian": _kalimat_giling(bobot, batch, "Gerus bahan yang menggumpal atau kasar") + ", lalu ayak dengan ayakan. " + _kalimat_timbang(g, bobot, batch),
         "poin": _poin_timbang(g, bobot, batch, [_kalimat_giling(bobot, batch, "Gerus bahan yang menggumpal atau kasar") + ", lalu ayak dengan ayakan."]),
         "bahan": [], "sumber": f"{B1} Subbab 3.3.3"},
        {"judul": "Pencampuran sebelum kompaksi",
         "rincian": _kalimat_geometris(dalam, bobot, batch, hancur_dalam) + " Tahap ini tidak memakai cairan pengikat.",
         "bahan": [_baris(i, bobot, batch) for i in dalam] + [_baris(i, bobot, batch, 0.5, f"Bagian intragranular. {pecah}") for i in g["penghancur"]],
         "sumber": f"{B1} Subbab 3.3.3"},
        {"judul": "Kompaksi",
         "rincian": "Masukkan campuran ke hopper roller compactor dan padatkan menjadi lembaran (cara yang umum). Cara lain adalah slugging: cetak campuran dengan mesin tablet berpunch besar menjadi slug berdiameter sekitar 25 mm dan tebal 10–15 mm. Slugging kurang cocok untuk serbuk berkerapatan rendah karena bobot slug mudah bervariasi.",
         "bahan": [], "sumber": f"{B1} Subbab 3.3.3 (hlm. 18)"},
        {"judul": "Penggilingan dan pengayakan",
         "rincian": ("Pecah lembaran atau slug dengan oscillating granulator" if _skala_besar(bobot, batch) else "Pecah lembaran atau slug dengan menggerusnya kasar di dalam mortir dengan stamper") + ", lalu ayak dengan ayakan sampai granul berukuran sesuai keinginan. Serbuk halus yang lolos ayakan dapat dikompaksi ulang.",
         "bahan": [], "sumber": f"{B1} Subbab 3.3.3 (hlm. 18)"},
    ]
    luar_sebut = [f"{_sebut(i, bobot, batch, 0.5)} (bagian luar)" for i in g["penghancur"]] + [_sebut(i, bobot, batch) for i in g["glidan"]]
    luar = [_baris(i, bobot, batch, 0.5, f"Bagian ekstragranular. {pecah}") for i in g["penghancur"]] + [_baris(i, bobot, batch) for i in g["glidan"]]
    if luar:
        langkah.append({"judul": "Pencampuran bahan ekstragranular",
                        "rincian": f"Masukkan granul ke dalam cube mixer, tambahkan {_daftar(luar_sebut)}, lalu campur sekitar 5 menit pada {RPM_MIXER} sampai homogen.",
                        "bahan": luar, "sumber": f"{B1} Subbab 3.3.3 (hlm. 18)"})
    langkah += _langkah_akhir(g, bobot, batch, "granul di dalam cube mixer", uji_alir=True)
    return {"langkah": _rapikan(langkah), "alat": _alat("granulasi_kering", _skala_besar(bobot, batch))}


# Batas penyimpangan bobot tablet tidak bersalut (Farmakope Indonesia): (bobot maks mg, kolom A %, kolom B %).
BATAS_BOBOT_FI = [(25, 15, 30), (150, 10, 20), (300, 7.5, 15), (float("inf"), 5, 10)]


def _uji(judul: str, teks: str, alat: str | None = None, sampel: str | None = None, syarat: str | None = None) -> dict:
    return {"judul": judul, "teks": teks, "alat": alat, "sampel": sampel, "syarat": syarat, "daftar": None}


def _poin_evaluasi(g: dict, bobot) -> list[dict]:
    """Evaluasi tablet jadi, satu poin per uji (alat, sampel, dan syarat dipisah agar mudah dipindai). Saran umum."""
    poin = [_uji("Pemeriksaan fisik",
                 "Setelah semua tablet selesai dicetak, ambil sampel acak dari seluruh batch. Amati warna, permukaan, dan cacat seperti capping atau laminasi.",
                 sampel="Sampel acak dari awal, tengah, dan akhir pencetakan")]
    pz = [x["persen"] for x in g["zat_aktif"]]
    if any(p is not None and (p < 25 or (bobot and p * bobot / 100 < 25)) for p in pz):
        poin.append(_uji("Keseragaman kandungan",
                         "Diperlukan karena dosis zat aktif kurang dari 25 mg atau kurang dari 25% bobot tablet. Tetapkan kadar tiap tablet satu per satu, lalu hitung nilai penerimaan.",
                         "Spektrofotometer UV-Vis atau HPLC", "10 tablet", "Nilai penerimaan paling tinggi 15 (USP bab 905)"))
    if bobot:
        a, b = next((a, b) for batas, a, b in BATAS_BOBOT_FI if bobot <= batas)
        syarat = (f"Untuk tablet {_angka(bobot)} mg: paling banyak 2 tablet menyimpang lebih dari {_angka(a)}% dari bobot rata-rata, "
                  f"dan tidak satu pun menyimpang lebih dari {_angka(b)}% (Farmakope Indonesia)")
    else:
        syarat = "Bandingkan penyimpangan dengan tabel batas di Farmakope Indonesia sesuai bobot tablet"
    poin.append(_uji("Keseragaman bobot", "Timbang tablet satu per satu, hitung bobot rata-rata dan penyimpangan tiap tablet.",
                     "Timbangan analitik", "20 tablet", syarat))
    poin.append(_uji("Ketebalan dan diameter", "Ukur ketebalan dan diameter tiap tablet.", "Jangka sorong atau mikrometer", "Sekitar 10 tablet",
                     "Seragam dan sesuai spesifikasi formula"))
    poin.append(_uji("Kekerasan", "Ukur gaya yang dibutuhkan untuk memecah tablet.", "Hardness tester", "Sekitar 10 tablet",
                     "Sesuai target formula (target praktikum di modul 70–120 N)"))
    if bobot and bobot <= 650:
        n = -(-6500 // int(bobot))
        sampel = f"Tablet seberat total sekitar 6,5 g (kira-kira {n} tablet)"
    elif bobot:
        sampel = "10 tablet"
    else:
        sampel = "Sekitar 6,5 g tablet (bobot tablet sampai 650 mg) atau 10 tablet (lebih berat)"
    poin.append(_uji("Kerapuhan", "Bersihkan debu tablet dan timbang. Putar 100 putaran (25 rpm, 4 menit), bersihkan lagi, lalu timbang ulang.",
                     "Friability tester", sampel, "Kehilangan bobot paling banyak 1% (USP bab 1216)"))
    poin.append(_uji("Waktu hancur",
                     "Masukkan 1 tablet ke tiap tabung keranjang. Celupkan ke dalam gelas piala 1 L berisi air (atau medium sesuai monografi) bersuhu 35–39 °C, lalu naik-turunkan keranjang 29–32 kali per menit.",
                     "Disintegration tester tipe keranjang (basket-rack assembly, FI/USP bab 701)", "6 tablet",
                     "Tablet tidak bersalut umumnya hancur dalam 15 menit (Farmakope Indonesia)"))
    if g["zat_aktif"]:
        poin.append(_uji("Disolusi",
                         "Isi bejana dengan 900 mL medium bersuhu 36,5–37,5 °C (misalnya HCl 0,1 N atau dapar fosfat pH 6,8). Ambil cuplikan pada waktu yang ditentukan, lalu ukur kadar terlarut.",
                         "Dissolution tester Alat 1 tipe keranjang (umumnya 100 rpm) atau Alat 2 tipe dayung (umumnya 50 atau 75 rpm), FI/USP bab 711; spektrofotometer UV-Vis atau HPLC",
                         "6 tablet", "Medium, kecepatan, waktu, dan nilai Q mengikuti monografi zat aktif"))
        poin.append(_uji("Penetapan kadar",
                         "Ikuti monografi zat aktif dalam Farmakope Indonesia atau USP. Umumnya: serbukkan tablet dengan mortir dan stamper, timbang serbuk setara satu dosis, larutkan dalam pelarut sesuai monografi di labu ukur, saring, lalu ukur terhadap baku pembanding.",
                         "HPLC atau spektrofotometer UV-Vis, timbangan analitik, labu ukur, dan baku pembanding", "20 tablet diserbukkan",
                         "Dalam rentang monografi (sering 90–110% dari jumlah yang tertera)"))
    poin.append(_uji("Catatan", "Jumlah sampel dan kriteria di atas adalah saran umum. Selalu ikuti edisi farmakope dan modul praktikum yang berlaku."))
    return poin


def _teks_poin(poin: list[dict]) -> str:
    """Versi satu paragraf dari daftar poin (untuk pencarian dan klien lama)."""
    bagian = []
    for x in poin:
        t = f"{x['judul']}: {x['teks']}" if x.get("judul") else x["teks"]
        for k, label in (("alat", "Alat"), ("sampel", "Sampel"), ("syarat", "Syarat")):
            if x.get(k):
                t += f" {label}: {x[k]}."
        bagian.append(t)
    return " ".join(bagian)


# Langkah dengan paragraf lebih panjang dari ini dipecah menjadi sub-langkah per kalimat agar tidak padat dibaca.
BATAS_PARAGRAF = 200


def _pecah_kalimat(teks: str) -> list[str]:
    # Pisah di titik yang diikuti huruf kapital; "hlm. 17" tidak terpecah karena diikuti angka.
    return [k.strip() for k in re.split(r"(?<=\.)\s+(?=[A-Z])", teks) if k.strip()]


def _rapikan(langkah: list[dict]) -> list[dict]:
    """Tambahkan 'poin' (sub-langkah) untuk langkah yang paragrafnya panjang. 'rincian' tetap utuh."""
    for l in langkah:
        if "poin" not in l and len(l["rincian"]) > BATAS_PARAGRAF:
            kalimat = _pecah_kalimat(l["rincian"])
            if len(kalimat) > 1:
                l["poin"] = [_sub(k) for k in kalimat]
    return langkah


def _langkah_akhir(g: dict, bobot, batch, massa: str, uji_alir: bool, wadah_mortir: bool = False) -> list[dict]:
    akhir = []
    if g["pelincir"]:
        akhir.append({
            "judul": "Penambahan lubricant (paling akhir)",
            "rincian": f"Ayak {_daftar([_sebut(i, bobot, batch) for i in g['pelincir']])} dengan ayakan halus, lalu taburkan ke {massa}. {"Aduk perlahan dengan stamper sekitar 1 menit saja" if wadah_mortir else f"Campur hanya 2–5 menit pada {RPM_MIXER}"}, lebih singkat dari tahap sebelumnya. Pencampuran lubricant hidrofobik seperti magnesium stearat yang terlalu lama dapat menurunkan kekerasan tablet dan memperlambat waktu hancur dan disolusi.",
            "bahan": [_baris(i, bobot, batch) for i in g["pelincir"]],
            "sumber": f"{B1} Tabel 3.1; Handbook of Pharmaceutical Excipients (magnesium stearat)",
        })
    if uji_alir:
        akhir.append({
            "judul": "Pemeriksaan massa cetak",
            "rincian": "Sebelum mencetak, periksa massa cetak: ukur kerapatan, Indeks Carr, dan Rasio Hausner dengan gelas ukur atau tapped density tester, serta laju alir dan sudut diam dengan corong uji alir. Catat hasilnya pada lembar kerja.",
            "bahan": [],
            "sumber": f"{B1} Topik 1 (hlm. 64)",
        })
    target = f"{_angka(bobot)} mg" if bobot else "bobot target"
    cetak = (f"Pasang punch dan die pada mesin tablet single punch, masukkan sedikit massa cetak ke hopper, cetak satu tablet, lalu timbang dengan timbangan analitik dan atur bobot sampai {target}. "
             "Atur tekanan kompresi sambil mengecek kekerasan beberapa tablet dengan hardness tester sebagai kontrol selama proses (target praktikum di modul 70–120 N). "
             "Setelah sesuai, isi hopper dengan seluruh massa cetak dan cetak sampai habis. Catat semua hasil pada lembar kerja.")
    akhir.append({"judul": "Pencetakan tablet", "rincian": cetak, "bahan": [], "sumber": f"{B1} Topik 1 (hlm. 64)"})
    evaluasi = _poin_evaluasi(g, bobot)
    akhir.append({"judul": "Evaluasi tablet jadi", "rincian": _teks_poin(evaluasi), "poin": evaluasi, "bahan": [],
                  "sumber": f"{B2} Subbab 6.3; Farmakope Indonesia; USP bab 905, 1216, 701, dan 711"})
    return akhir


ALAT_UMUM_AWAL = [
    ("Timbangan analitik", "Menimbang zat aktif dan eksipien", "Penyiapan"),
    ("Ayakan", "Menyeragamkan ukuran partikel", "Penyiapan"),
]
ALAT_METODE = {
    "kempa_langsung": [],
    "granulasi_basah": [
        ("Gelas beaker, pengaduk, dan penangas atau hot plate", "Membuat larutan atau musilago pengikat", "Granulasi"),
        ("Ayakan mesh 12, 16, dan 22/44", "Mengayak granul basah, granul setengah kering, dan memisahkan serbuk halus", "Granulasi"),
        ("Oven", "Mengeringkan granul", "Pengeringan"),
        ("Moisture balance", "Mengukur kadar lembap granul", "Evaluasi granul"),
    ],
    "granulasi_kering": [
        ("Roller compactor atau mesin slugging", "Memadatkan campuran serbuk tanpa cairan", "Kompaksi"),
    ],
}
ALAT_UMUM_AKHIR = [
    ("Gelas ukur atau alat uji kerapatan mampat (tapped density tester)", "Mengukur kerapatan, Indeks Carr, dan Rasio Hausner", "Evaluasi massa cetak"),
    ("Corong uji alir", "Mengukur laju alir dan sudut diam", "Evaluasi massa cetak"),
    ("Mesin tablet single punch", "Mencetak tablet", "Pencetakan"),
    ("Jangka sorong atau mikrometer", "Mengukur ketebalan dan diameter tablet", "Evaluasi tablet jadi"),
    ("Hardness tester", "Mengukur kekerasan tablet", "Evaluasi tablet jadi"),
    ("Friability tester", "Mengukur kerapuhan tablet", "Evaluasi tablet jadi"),
    ("Disintegration tester tipe keranjang (basket-rack assembly, FI/USP bab 701)", "Mengukur waktu hancur tablet", "Evaluasi tablet jadi"),
    ("Dissolution tester Alat 1 keranjang atau Alat 2 dayung (FI/USP bab 711)", "Mengukur pelepasan zat aktif", "Evaluasi tablet jadi"),
    ("HPLC atau spektrofotometer UV-Vis, labu ukur, dan baku pembanding", "Penetapan kadar dan kadar terlarut sesuai monografi", "Evaluasi tablet jadi"),
]


def _alat(metode: str, besar: bool) -> list[dict]:
    """Ringkasan alat. Alat penghalus, pencampur, dan granulator mengikuti skala batch (lihat BATAS_MORTIR_G)."""
    skala = [("Mesin penggiling (mill)", "Menghaluskan bahan", "Penyiapan")] if besar else [("Mortir dan stamper", "Menghaluskan dan mencampur bahan skala praktikum", "Penyiapan")]
    if besar or metode != "kempa_langsung":
        skala.append(("Cube mixer", "Mencampur serbuk atau granul", "Pencampuran"))
    if metode == "granulasi_basah":
        skala.append(("Mixer granulator", "Membentuk massa basah menjadi granul", "Granulasi") if besar else ("Mortir besar dan stamper", "Membentuk massa basah menjadi granul", "Granulasi"))
    if metode == "granulasi_kering" and besar:
        skala.append(("Oscillating granulator", "Memecah lembaran atau slug menjadi granul", "Kompaksi"))
    return [{"nama": n, "fungsi": f, "tahap": t} for n, f, t in ALAT_UMUM_AWAL + skala + ALAT_METODE[metode] + ALAT_UMUM_AKHIR]


def _peringatan(g: dict, metode: str) -> list[str]:
    p = []
    if not g["zat_aktif"]:
        p.append("Belum ada zat aktif yang dikenali, jadi urutan pencampuran belum lengkap.")
    if metode == "granulasi_basah" and not g["pengikat"]:
        p.append(f"Formula belum punya pengikat, padahal granulasi basah membutuhkan larutan pengikat (mis. PVP, gelatin 10–20%, atau musilago amilum 10–20%) ({B1} Subbab 3.2).")
    if not g["penghancur"]:
        p.append(f"Formula belum punya penghancur; tablet berisiko lama hancur ({B1} Subbab 3.2).")
    if not g["pelincir"]:
        p.append(f"Formula belum punya lubricant; tablet bisa melekat pada cetakan ({B1} Subbab 3.2).")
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
    # Amilum lazim juga sebagai penghancur 5–20% (Buku 1 Subbab 3.2). Bila formula tidak punya penghancur lain, anggap amilum sebagai penghancur.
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
