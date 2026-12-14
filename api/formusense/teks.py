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
