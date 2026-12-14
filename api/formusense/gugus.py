"""Deteksi gugus reaktif dengan pola SMARTS (RDKit).

Setiap pola punya kode yang dirujuk tabel `gugus_reaktif` dan
`sifat_reaktif_eksipien`. Ubah pola di sini dan di migrasi SQL bersamaan.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache

from rdkit import Chem, RDLogger

RDLogger.DisableLog("rdApp.*")


@dataclass(frozen=True)
class Gugus:
    kode: str
    nama: str
    smarts: str
    deskripsi: str


GUGUS: list[Gugus] = [
    Gugus(
        "amina_primer",
        "Amina primer alifatik",
        "[NX3;H2;!$(N-C=[O,S,N]);!$(N-a);!$(N-N);!$(N-S)][CX4]",
        "Nitrogen dengan dua hidrogen yang terikat pada karbon jenuh; nukleofil kuat.",
    ),
    Gugus(
        "amina_sekunder",
        "Amina sekunder alifatik",
        "[NX3;H1;!$(N-C=[O,S,N]);!$(N-a);!$(N-N);!$(N-S)]([CX4])[CX4]",
        "Nitrogen dengan satu hidrogen di antara dua karbon jenuh.",
    ),
    Gugus(
        "amina_aromatik",
        "Amina primer aromatik",
        "[NX3;H2;!$(N-S)]-c",
        "Gugus -NH2 pada cincin aromatik; nukleofil lebih lemah dari amina alifatik.",
    ),
    Gugus(
        "hidrazida",
        "Hidrazida",
        "[NX3;H2][NX3;H1]C(=O)",
        "Gugus -C(=O)NHNH2, sangat reaktif terhadap gugus karbonil gula pereduksi.",
    ),
    Gugus(
        "amina_tersier",
        "Amina tersier alifatik",
        "[NX3;H0;!$(N-C=[O,S,N]);!$(N-a);!$(N-S)]([CX4])([CX4])[CX4]",
        "Nitrogen basa tanpa hidrogen; dapat membentuk pasangan ion atau N-oksida.",
    ),
    Gugus(
        "guanidin",
        "Guanidin atau biguanid",
        "[NX3]C(=[NX2])[NX3]",
        "Gugus sangat basa yang bermuatan positif pada pH fisiologis.",
    ),
    Gugus(
        "asam_karboksilat",
        "Asam karboksilat",
        "[CX3](=O)[OX2H1]",
        "Gugus asam yang dapat bereaksi dengan eksipien basa.",
    ),
    Gugus(
        "ester",
        "Ester atau lakton",
        "[#6][CX3](=O)[OX2][#6]",
        "Ikatan ester yang dapat terhidrolisis, dipercepat oleh basa dan air.",
    ),
    Gugus(
        "tiol",
        "Tiol",
        "[SX2;H1]",
        "Gugus -SH yang mudah teroksidasi menjadi disulfida.",
    ),
    Gugus(
        "enediol",
        "Enediol",
        "[OX2H1]C=C[OX2H1]",
        "Gugus enol ganda yang mudah teroksidasi (misalnya pada asam askorbat).",
    ),
    Gugus(
        "fenol",
        "Fenol",
        "[OX2H1]c",
        "Gugus -OH aromatik yang dapat teroksidasi.",
    ),
    Gugus(
        "sulfoksida",
        "Sulfoksida",
        "[#6][SX3](=O)[#6]",
        "Gugus sulfoksida; pada benzimidazol (misalnya omeprazol) tidak stabil dalam suasana asam.",
    ),
    Gugus(
        "beta_laktam",
        "Cincin beta-laktam",
        "O=C1[#6][#6]N1",
        "Cincin empat anggota yang mudah terbuka oleh air, asam, atau basa.",
    ),
]

GUGUS_BY_KODE = {g.kode: g for g in GUGUS}


@lru_cache(maxsize=64)
def _pola(smarts: str) -> Chem.Mol:
    pola = Chem.MolFromSmarts(smarts)
    if pola is None:  # pragma: no cover - dijaga oleh tes
        raise ValueError(f"SMARTS tidak valid: {smarts}")
    return pola


@lru_cache(maxsize=512)
def deteksi(smiles: str | None) -> tuple[str, ...]:
    """Kembalikan kode gugus reaktif yang ditemukan pada SMILES."""
    if not smiles:
        return ()
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return ()
    return tuple(g.kode for g in GUGUS if mol.HasSubstructMatch(_pola(g.smarts)))


def smiles_valid(smiles: str) -> bool:
    return Chem.MolFromSmiles(smiles) is not None


def svg_struktur(smiles: str, lebar: int = 320, tinggi: int = 220) -> str | None:
    from rdkit.Chem.Draw import rdMolDraw2D

    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return None
    gambar = rdMolDraw2D.MolDraw2DSVG(lebar, tinggi)
    opsi = gambar.drawOptions()
    opsi.clearBackground = False
    gambar.DrawMolecule(mol)
    gambar.FinishDrawing()
    return gambar.GetDrawingText()
