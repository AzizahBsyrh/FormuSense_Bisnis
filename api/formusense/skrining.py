"""Mesin skrining FormuSense: aturan status berurutan (lihat README, bagian Aturan status)."""

from __future__ import annotations

from itertools import combinations

from pydantic import BaseModel, Field

from . import teks
from .basis import Bahan, Basis
from .gugus import GUGUS_BY_KODE, deteksi
from .produksi import SifatProses, rencana_produksi

BENTUK_DALAM_CAKUPAN = {"tablet"}
URUTAN = {"merah": 0, "kuning": 1, "abu": 2, "hijau": 3}


class ItemMasuk(BaseModel):
    bahan: str | None = Field(None, description="Kode bahan di basis data; kosong bila bahan tidak dikenal")
    nama: str = Field(..., min_length=1, max_length=120)
    persen: float | None = Field(None, ge=0, le=100)


class FormulaMasuk(BaseModel):
    nama: str = Field("Formula tanpa nama", max_length=160)
    bentuk_sediaan: str = "tablet"
    bobot_satuan_mg: float | None = Field(None, gt=0, le=1_000_000, description="Bobot satu satuan sediaan (mis. 1 tablet) dalam mg")
    jumlah_batch: int | None = Field(None, gt=0, le=100_000_000, description="Jumlah satuan sediaan per batch")
    item: list[ItemMasuk] = Field(..., min_length=2, max_length=30)
    proses: SifatProses | None = Field(None, description="Sifat zat aktif untuk saran metode pembuatan (opsional)")


def _sumber_ringkas(basis: Basis, kode: str | None) -> dict | None:
    if not kode:
        return None
    s = basis.sumber.get(kode)
    if not s:
        return None
    return {"kode": kode, "jenis": s.get("jenis"), "rujukan": s.get("rujukan"), "tahun": s.get("tahun"), "doi": s.get("doi")}


def _label_sumber(s: dict | None) -> str:
    if not s:
        return "sumber belum dicatat"
    if s["jenis"] == "buku":
        return "Handbook of Pharmaceutical Excipients"
    penulis = (s.get("rujukan") or "").split(",")[0]
    return f"{penulis} dkk., {s.get('tahun')}"


def _gugus_cocok(basis: Basis, za: Bahan, eks: Bahan) -> list[dict]:
    gugus = set(deteksi(za.smiles))
    return [s for s in basis.sifat if s["eksipien"] == eks.kode and s["gugus"] in gugus]


def _risiko_terhadap(basis: Basis, kandidat: Bahan, zat: list[Bahan], draf: bool) -> bool:
    for za in zat:
        if za.kode == kandidat.kode:
            continue
        if any(i["hasil"] == "risiko" for i in basis.bukti(za.kode, kandidat.kode, draf)):
            return True
        if _gugus_cocok(basis, za, kandidat) or _gugus_cocok(basis, kandidat, za):
            return True
    return False


URUTAN_HALAL = {"titik_kritis": 0, "perlu_cek": 1, "belum_dinilai": 2, "risiko_rendah": 3}


def _alternatif_halal(basis: Basis, b: Bahan, zat: list[Bahan], di_formula: set[str], draf: bool) -> list[dict]:
    """Eksipien sefungsi yang umumnya nabati/sintetis dan tidak punya catatan risiko dengan zat aktif di formula."""
    calon = [
        c for c in basis.bahan.values()
        if c.jenis == "eksipien" and c.kategori == b.kategori and c.kode not in di_formula
        and c.halal_status in ("risiko_rendah", "perlu_cek") and not _risiko_terhadap(basis, c, zat, draf)
    ]
    calon.sort(key=lambda c: (URUTAN_HALAL[c.halal_status], c.nama))
    return [{"kode": c.kode, "nama": c.nama, "status": c.halal_status, "label": teks.LABEL_HALAL[c.halal_status]} for c in calon[:3]]


def penanda_halal(basis: Basis, item: list[dict], zat: list[Bahan], di_formula: set[str], draf: bool) -> dict:
    daftar = []
    for i in item:
        if i["jenis"] == "zat_aktif":
            continue
        b: Bahan | None = i["bahan_obj"]
        status = b.halal_status if b else "belum_dinilai"
        if status not in teks.LABEL_HALAL:
            status = "belum_dinilai"
        daftar.append({
            "kode": i["kode"], "nama": i["nama"], "kategori": i["kategori"], "status": status,
            "label": teks.LABEL_HALAL[status], "arti": teks.ARTI_HALAL[status],
            "catatan": (b.halal_catatan if b else None) or (None if b else teks.bahan_tak_dikenal_halal(i["nama"])),
            "saran": teks.SARAN_HALAL[status],
            "draf": (b.halal_tinjauan if b else "belum_ditinjau") == "belum_ditinjau",
            "alternatif": _alternatif_halal(basis, b, zat, di_formula, draf) if b and status in ("titik_kritis", "perlu_cek") else [],
        })
        i["halal_status"] = status
        i["halal_label"] = teks.LABEL_HALAL[status]
    daftar.sort(key=lambda x: URUTAN_HALAL[x["status"]])
    jumlah = {s: sum(x["status"] == s for x in daftar) for s in URUTAN_HALAL}
    return {
        "jumlah": jumlah,
        "ringkasan": teks.ringkasan_halal(jumlah),
        "item": daftar,
        "draf": any(x["draf"] for x in daftar),
        "catatan": teks.CATATAN_HALAL,
        "catatan_draf": teks.DRAF_HALAL,
    }


def nilai_pasangan(basis: Basis, a: dict, b: dict, bentuk: str, draf: bool) -> dict:
    pa, pb = a.get("bahan_obj"), b.get("bahan_obj")
    dasar = {"a": a["nama"], "b": b["nama"], "kode_a": a.get("kode"), "kode_b": b.get("kode"), "sumber": [], "draf": False}

    # 1. Gerbang cakupan
    if bentuk not in BENTUK_DALAM_CAKUPAN or pa is None or pb is None:
        alasan = []
        if bentuk not in BENTUK_DALAM_CAKUPAN:
            alasan.append(teks.di_luar_cakupan_sediaan(bentuk))
        for x, p in ((a, pa), (b, pb)):
            if p is None:
                alasan.append(teks.di_luar_cakupan_bahan(x["nama"]))
        return {**dasar, "status": "abu", "asal": "cakupan", "alasan": alasan, "tingkat_bukti": None}

    # Urutkan agar zat aktif di posisi pertama untuk kalimat
    za, eks = (pa, pb) if pa.jenis == "zat_aktif" or pb.jenis != "zat_aktif" else (pb, pa)
    bukti = basis.bukti(pa.kode, pb.kode, draf)
    sumber = []
    for i in bukti:
        s = _sumber_ringkas(basis, i.get("sumber"))
        sumber.append({
            **(s or {}), "tingkat_bukti": i["tingkat_bukti"], "hasil": i["hasil"], "mekanisme": i.get("mekanisme"),
            "kondisi_uji": i.get("kondisi_uji"), "status_tinjauan": i.get("status_tinjauan"),
        })
    dasar = {**dasar, "sumber": sumber, "draf": any(i.get("status_tinjauan") == "belum_ditinjau" for i in bukti)}
    risiko = [i for i in bukti if i["hasil"] == "risiko"]
    aman = [i for i in bukti if i["hasil"] != "risiko"]

    def kal(i: dict) -> str:
        return teks.kalimat_bukti(eks.nama, za.nama, i.get("mekanisme") or "interaksi tercatat", i["tingkat_bukti"],
                                  _label_sumber(_sumber_ringkas(basis, i.get("sumber"))))

    # 2. Sumber bertentangan
    if risiko and aman:
        alasan = [teks.kalimat_konflik()] + [kal(i) for i in risiko] + [
            teks.kalimat_tidak_ada_interaksi(eks.nama, za.nama, _label_sumber(_sumber_ringkas(basis, i.get("sumber")))) for i in aman
        ]
        return {**dasar, "status": "kuning", "asal": "bukti", "alasan": alasan, "tingkat_bukti": "bertentangan", "label_khusus": "Bukti bertentangan"}

    # 3. Bukti kuat
    kuat = [i for i in risiko if i["tingkat_bukti"] in ("eksperimen_langsung", "handbook")]
    if kuat:
        tingkat = "eksperimen_langsung" if any(i["tingkat_bukti"] == "eksperimen_langsung" for i in kuat) else "handbook"
        return {**dasar, "status": "merah", "asal": "bukti", "alasan": [kal(i) for i in risiko], "tingkat_bukti": tingkat}

    # 4. Bukti terbatas
    if risiko:
        return {**dasar, "status": "kuning", "asal": "bukti", "alasan": [kal(i) for i in risiko], "tingkat_bukti": risiko[0]["tingkat_bukti"], "label_khusus": "Bukti terbatas"}

    if aman:
        return {**dasar, "status": "hijau", "asal": "bukti",
                "alasan": [teks.kalimat_tidak_ada_interaksi(eks.nama, za.nama, _label_sumber(_sumber_ringkas(basis, i.get("sumber")))) for i in aman] + [teks.HIJAU],
                "tingkat_bukti": aman[0]["tingkat_bukti"]}

    # 5. Deteksi gugus reaktif (dua arah)
    temuan = []
    for x, y in ((pa, pb), (pb, pa)):
        for s in _gugus_cocok(basis, x, y):
            g = GUGUS_BY_KODE.get(s["gugus"])
            temuan.append(teks.kalimat_gugus(y.nama, x.nama, g.nama if g else s["gugus"], s["jenis_reaksi"], s["keterangan"]))
    if temuan:
        return {**dasar, "status": "kuning", "asal": "gugus", "alasan": temuan, "tingkat_bukti": "gugus", "label_khusus": "Bukti terbatas, hasil deteksi gugus reaktif"}

    # 6. Tidak ada temuan
    return {**dasar, "status": "hijau", "asal": "tidak_ada", "alasan": [teks.HIJAU], "tingkat_bukti": None}


def skrining(basis: Basis, f: FormulaMasuk, draf: bool) -> dict:
    bentuk = f.bentuk_sediaan.strip().lower()
    item = []
    for it in f.item:
        b = basis.bahan.get(it.bahan) if it.bahan else None
        if b is None:
            b = basis.cari(it.nama)
        item.append({
            "kode": b.kode if b else None, "nama": b.nama if b else it.nama.strip(), "persen": it.persen,
            "jenis": b.jenis if b else None, "kategori": b.kategori if b else None, "dikenali": b is not None,
            "gugus": list(deteksi(b.smiles)) if b else [], "bahan_obj": b,
        })

    validasi = []
    total = sum(i["persen"] or 0 for i in item)
    if all(i["persen"] is not None for i in item):
        if abs(total - 100) <= 0.5:
            validasi.append({"tingkat": "ok", "pesan": f"Total komposisi {total:.1f}%".replace(".", ",")})
        else:
            validasi.append({"tingkat": "peringatan", "pesan": f"Total komposisi {total:.1f}%, bukan 100%".replace(".", ",")})
    else:
        validasi.append({"tingkat": "peringatan", "pesan": "Sebagian konsentrasi belum diisi"})
    if not any(i["jenis"] == "zat_aktif" for i in item):
        validasi.append({"tingkat": "peringatan", "pesan": "Belum ada zat aktif yang dikenali"})
    if bentuk in BENTUK_DALAM_CAKUPAN:
        validasi.append({"tingkat": "ok", "pesan": "Bentuk sediaan dalam cakupan data"})
    else:
        validasi.append({"tingkat": "peringatan", "pesan": teks.di_luar_cakupan_sediaan(f.bentuk_sediaan)})
    dikenali = sum(i["dikenali"] for i in item)
    validasi.append({"tingkat": "ok" if dikenali == len(item) else "peringatan", "pesan": f"{dikenali} dari {len(item)} bahan teridentifikasi"})
    for i in item:
        if not i["dikenali"]:
            validasi.append({"tingkat": "peringatan", "pesan": f"{i['nama']} akan berstatus abu-abu"})

    pasangan = [nilai_pasangan(basis, a, b, bentuk, draf) for a, b in combinations(item, 2)]

    zat = [i["bahan_obj"] for i in item if i["bahan_obj"] and i["bahan_obj"].jenis == "zat_aktif"]
    di_formula = {i["kode"] for i in item if i["kode"]}
    for p in pasangan:
        p["label"] = teks.LABEL_STATUS[p["status"]]
        p["arti"] = p.pop("label_khusus", None) or teks.ARTI_STATUS[p["status"]]
        p["asal_label"] = teks.ASAL[p["asal"]]
        if p["status"] == "abu":
            p["tingkat_bukti_label"] = "Data tidak memadai"
        elif p["tingkat_bukti"] == "bertentangan":
            p["tingkat_bukti_label"] = "Bukti bertentangan"
        else:
            p["tingkat_bukti_label"] = teks.TINGKAT_BUKTI.get(p["tingkat_bukti"] or "", "Tidak ada laporan interaksi yang relevan")
        p["belum_diketahui"] = teks.belum_diketahui(p["status"])
        p["alternatif"] = []
        p["uji"] = []
        if p["status"] in ("merah", "kuning"):
            p["uji"].append(teks.uji_biner(p["a"], p["b"]))
            for kode in (p["kode_a"], p["kode_b"]):
                b = basis.bahan.get(kode or "")
                if not b or b.jenis != "eksipien":
                    continue
                calon = [
                    c for c in basis.bahan.values()
                    if c.jenis == "eksipien" and c.kategori == b.kategori and c.kode not in di_formula
                    and not _risiko_terhadap(basis, c, zat, draf)
                ]
                p["alternatif"] += [f"{c.nama} ({c.kategori.lower()})" for c in sorted(calon, key=lambda c: (sum(s["eksipien"] == c.kode for s in basis.sifat), c.nama))[:3]]
        if p["status"] == "abu":
            for kode, nama in ((p["kode_a"], p["a"]), (p["kode_b"], p["b"])):
                if not kode:
                    p["uji"].append(teks.uji_identitas(nama))

    pasangan.sort(key=lambda p: URUTAN[p["status"]])
    jumlah = {s: sum(p["status"] == s for p in pasangan) for s in ("merah", "kuning", "hijau", "abu")}
    prioritas, terlihat = [], set()
    for p in pasangan:
        for u in p["uji"]:
            if u not in terlihat:
                terlihat.add(u)
                prioritas.append(u)

    halal = penanda_halal(basis, item, zat, di_formula, draf)
    produksi = rencana_produksi(item, bentuk, f.bobot_satuan_mg, f.jumlah_batch, f.proses)
    for i in item:
        i.pop("bahan_obj")
    return {
        "nama": f.nama,
        "bentuk_sediaan": f.bentuk_sediaan,
        "bobot_satuan_mg": f.bobot_satuan_mg,
        "jumlah_batch": f.jumlah_batch,
        "versi_data": basis.versi_data,
        "mode_draf": draf,
        "jumlah": jumlah,
        "ringkasan": teks.ringkasan(jumlah),
        "disclaimer": teks.DISCLAIMER,
        "validasi": validasi,
        "item": item,
        "pasangan": pasangan,
        "prioritas_uji": prioritas,
        "halal": halal,
        "produksi": produksi,
    }
