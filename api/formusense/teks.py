"""Template kalimat penjelasan. Semua teks keluaran mesin skrining lewat modul ini.

Frasa terlarang diuji otomatis (tests/test_frasa_terlarang.py).
"""

FRASA_TERLARANG = [
    "dijamin aman",
    "pasti aman",
    "pasti stabil",
    "siap diproduksi",
    "memenuhi standar bpom",
    "tidak perlu uji",
    # Penanda halal hanya menunjukkan titik kritis; status halal ditetapkan lewat sertifikat halal.
    "pasti halal",
    "dijamin halal",
    "terjamin halal",
    "100% halal",
    "bahan halal resmi",
]

LABEL_STATUS = {
    "merah": "Merah",
    "kuning": "Kuning",
    "hijau": "Hijau",
    "abu": "Abu-abu",
}

ARTI_STATUS = {
    "merah": "Bukti risiko relevan",
    "kuning": "Bukti terbatas, perlu ditinjau",
    "hijau": "Tidak ditemukan indikasi risiko",
    "abu": "Data belum memadai",
}

TINGKAT_BUKTI = {
    "eksperimen_langsung": "Uji eksperimen langsung",
    "handbook": "Pernyataan inkompatibilitas di Handbook",
    "studi_pendukung": "Studi pendukung",
    "sekunder": "Sumber sekunder / pernyataan kelas senyawa",
    "gugus": "Deteksi gugus reaktif (RDKit), tanpa bukti langsung",
}

ASAL = {
    "cakupan": "Gerbang cakupan",
    "bukti": "Basis bukti",
    "gugus": "Deteksi gugus reaktif (RDKit)",
    "tidak_ada": "Basis bukti + deteksi gugus (RDKit)",
}

DISCLAIMER = (
    "Hasil skrining adalah dukungan keputusan awal, bukan bukti stabilitas atau jaminan keamanan. "
    "Keputusan akhir tetap pada formulator dan hasil uji laboratorium."
)

HIJAU = "Tidak ditemukan indikasi risiko pada sumber yang tersedia. Ini bukan berarti pasangan terbukti aman."


def di_luar_cakupan_bahan(nama: str) -> str:
    return f"{nama} tidak ada di basis data FormuSense, jadi sistem tidak mengeluarkan penilaian untuk pasangan ini."


def di_luar_cakupan_sediaan(bentuk: str) -> str:
    return f"Bentuk sediaan \"{bentuk}\" belum masuk cakupan data (prototipe hanya mencakup tablet nonsteril)."


def kalimat_bukti(eks: str, za: str, mekanisme: str, tingkat: str, sumber: str) -> str:
    return f"{eks} dan {za}: {mekanisme} ({sumber}; tingkat bukti: {TINGKAT_BUKTI.get(tingkat, tingkat)})."


def kalimat_tidak_ada_interaksi(eks: str, za: str, sumber: str) -> str:
    return f"{sumber} melaporkan tidak ada interaksi bermakna antara {eks} dan {za} pada kondisi ujinya."


def kalimat_gugus(eks: str, za: str, gugus: str, reaksi: str, keterangan: str) -> str:
    return (
        f"{eks} dapat bereaksi dengan gugus {gugus.lower()} pada {za} melalui {reaksi.lower()}. "
        f"{keterangan} Belum ada bukti langsung untuk pasangan ini."
    )


def kalimat_konflik() -> str:
    return "Sumber yang tersedia saling bertentangan: ada yang melaporkan risiko, ada yang tidak. Semua sumber ditampilkan."


def belum_diketahui(status: str) -> str:
    return {
        "merah": "Besarnya pengaruh pada formula ini (proporsi bahan, kelembapan, dan proses) belum diketahui.",
        "kuning": "Relevansi temuan pada komposisi dan kondisi proses formula ini belum diketahui.",
        "hijau": "Interaksi pada kondisi proses tertentu atau dengan pengotor bahan belum tercakup.",
        "abu": "Identitas, struktur, atau data interaksi bahan belum tersedia.",
    }[status]


def uji_biner(a: str, b: str) -> str:
    return f"Campuran biner {a}–{b}, misalnya 1:1, disimpan pada 40 °C/75% RH lalu dianalisis (DSC/FTIR dan penetapan kadar)"


def uji_identitas(nama: str) -> str:
    return f"Lengkapi identitas kimia {nama}, lalu jalankan skrining ulang"


def ringkasan(jumlah: dict[str, int]) -> str:
    bagian = [f"{jumlah[k]} {n}" for k, n in (("merah", "merah"), ("kuning", "kuning"), ("abu", "abu-abu")) if jumlah[k]]
    if not bagian:
        return "Tidak ditemukan indikasi risiko pada sumber yang tersedia untuk semua pasangan. Uji laboratorium tetap diperlukan."
    total = jumlah["merah"] + jumlah["kuning"] + jumlah["abu"]
    return f"Ada {total} pasangan yang perlu perhatian sebelum uji laboratorium: " + ", ".join(bagian) + "."


# ---------- Penanda titik kritis halal ----------
# Bukan sertifikasi: hanya membantu formulator mengenali bahan yang sumbernya perlu dipastikan.

LABEL_HALAL = {
    "titik_kritis": "Titik kritis halal",
    "perlu_cek": "Perlu cek sumber/proses",
    "risiko_rendah": "Umumnya nabati/sintetis",
    "belum_dinilai": "Belum dinilai",
}

ARTI_HALAL = {
    "titik_kritis": "Sumbernya bisa hewani. Perlu sertifikat halal pemasok.",
    "perlu_cek": "Umumnya nabati atau sintetis, tetapi sumber atau bahan penolong proses tertentu perlu dicek.",
    "risiko_rendah": "Umumnya bersumber nabati, sintetis, atau mineral.",
    "belum_dinilai": "Status halal bahan ini belum dinilai di basis data FormuSense.",
}

SARAN_HALAL = {
    "titik_kritis": "Minta sertifikat halal dari pemasok, atau pertimbangkan alternatif nabati/sintetis yang tetap kompatibel.",
    "perlu_cek": "Tanyakan sumber bahan baku dan bahan penolong prosesnya ke pemasok, lalu minta sertifikat halalnya.",
    "risiko_rendah": "Tetap minta sertifikat halal pemasok, karena bahan penolong dan fasilitas produksi ikut dinilai.",
    "belum_dinilai": "Tanyakan sumber bahan dan sertifikat halalnya ke pemasok.",
}

CATATAN_HALAL = (
    "Penanda halal FormuSense menunjukkan titik kritis bahan untuk membantu memilih eksipien, bukan sertifikasi halal. "
    "Status halal suatu bahan ditetapkan oleh sertifikat halal BPJPH (melalui pemeriksaan LPH seperti LPPOM MUI) "
    "untuk bahan dari pemasok yang dipakai."
)

DRAF_HALAL = "Data penanda halal masih draf dan sedang diverifikasi tim dengan rujukan LPPOM MUI dan BPJPH."


def bahan_tak_dikenal_halal(nama: str) -> str:
    return f"{nama} tidak ada di basis data, jadi titik kritis halalnya belum dapat dinilai."


def ringkasan_halal(jumlah: dict[str, int]) -> str:
    kritis, cek, belum = jumlah.get("titik_kritis", 0), jumlah.get("perlu_cek", 0), jumlah.get("belum_dinilai", 0)
    bagian = []
    if kritis:
        bagian.append(f"{kritis} eksipien dengan titik kritis halal")
    if cek:
        bagian.append(f"{cek} eksipien yang sumber/prosesnya perlu dicek")
    if belum:
        bagian.append(f"{belum} eksipien yang belum dinilai")
    if not bagian:
        return "Eksipien pada formula ini umumnya bersumber nabati, sintetis, atau mineral. Sertifikat halal pemasok tetap perlu diperiksa."
    return "Ada " + ", ".join(bagian) + ". Pastikan sertifikat halal pemasok untuk bahan-bahan ini."


CATATAN_PRODUKSI = (
    "Rencana produksi ini adalah saran umum berdasarkan modul praktikum skala laboratorium, bukan SOP produksi. "
    "Sesuaikan dengan SOP laboratorium, spesifikasi alat, dan hasil uji preformulasi."
)


def produksi_di_luar_cakupan(bentuk: str) -> str:
    return f"Rencana produksi saat ini baru tersedia untuk tablet. Bentuk sediaan {bentuk} belum dicakup."
