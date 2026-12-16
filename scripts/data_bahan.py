"""Draf data awal FormuSense (disusun tim, diperiksa Naila).

Semua interaksi di sini berstatus `belum_ditinjau`. Mesin skrining hanya
memakai entri `ditinjau`/`tervalidasi`, kecuali mode draf dinyalakan.
Jalankan `python scripts/buat_seed.py` setelah mengubah file ini.
"""

# kode, nama baku, kelas/fungsi, sinonim, SMILES (bentuk induk tanpa garam)
ZAT_AKTIF = [
    ("parasetamol", "Parasetamol", "Analgesik", ["Paracetamol", "Acetaminophen", "Asetaminofen"], "CC(=O)Nc1ccc(O)cc1"),
    ("ibuprofen", "Ibuprofen", "AINS", [], "CC(C)Cc1ccc(cc1)C(C)C(=O)O"),
    ("asetosal", "Asetosal (asam asetilsalisilat)", "AINS, antiplatelet", ["Aspirin", "Acetylsalicylic acid", "Asam asetilsalisilat"], "CC(=O)Oc1ccccc1C(=O)O"),
    ("diklofenak_na", "Natrium diklofenak", "AINS", ["Diclofenac sodium", "Diklofenak"], "OC(=O)Cc1ccccc1Nc1c(Cl)cccc1Cl"),
    ("asam_mefenamat", "Asam mefenamat", "AINS", ["Mefenamic acid"], "Cc1cccc(Nc2ccccc2C(=O)O)c1C"),
    ("meloksikam", "Meloksikam", "AINS", ["Meloxicam"], "CN1C(C(=O)Nc2ncc(C)s2)=C(O)c2ccccc2S1(=O)=O"),
    ("amlodipin_besilat", "Amlodipin besilat", "Antihipertensi", ["Amlodipine besylate", "Amlodipin", "Amlodipine"], "CCOC(=O)C1=C(COCCN)NC(C)=C(C(=O)OC)C1c1ccccc1Cl"),
    ("kaptopril", "Kaptopril", "Antihipertensi", ["Captopril"], "CC(CS)C(=O)N1CCCC1C(=O)O"),
    ("lisinopril", "Lisinopril", "Antihipertensi", [], "NCCCCC(NC(CCc1ccccc1)C(=O)O)C(=O)N1CCCC1C(=O)O"),
    ("enalapril_maleat", "Enalapril maleat", "Antihipertensi", ["Enalapril maleate", "Enalapril"], "CCOC(=O)C(CCc1ccccc1)NC(C)C(=O)N1CCCC1C(=O)O"),
    ("propranolol_hcl", "Propranolol HCl", "Beta-bloker", ["Propranolol hydrochloride", "Propranolol"], "CC(C)NCC(O)COc1cccc2ccccc12"),
    ("atenolol", "Atenolol", "Beta-bloker", [], "CC(C)NCC(O)COc1ccc(CC(N)=O)cc1"),
    ("hidroklorotiazid", "Hidroklorotiazid", "Diuretik", ["Hydrochlorothiazide", "HCT", "HCTZ"], "NS(=O)(=O)c1cc2c(cc1Cl)NCNS2(=O)=O"),
    ("furosemid", "Furosemid", "Diuretik", ["Furosemide"], "NS(=O)(=O)c1cc(C(=O)O)c(NCc2ccco2)cc1Cl"),
    ("metformin_hcl", "Metformin HCl", "Antidiabetes", ["Metformin hydrochloride", "Metformin"], "CN(C)C(=N)NC(=N)N"),
    ("glibenklamid", "Glibenklamid", "Antidiabetes", ["Glibenclamide", "Glyburide"], "COc1ccc(Cl)cc1C(=O)NCCc1ccc(cc1)S(=O)(=O)NC(=O)NC1CCCCC1"),
    ("simvastatin", "Simvastatin", "Antilipid", [], "CCC(C)(C)C(=O)OC1CC(C)C=C2C=CC(C)C(CCC3CC(O)CC(=O)O3)C12"),
    ("atorvastatin_ca", "Atorvastatin kalsium", "Antilipid", ["Atorvastatin calcium", "Atorvastatin"], "CC(C)c1c(C(=O)Nc2ccccc2)c(-c2ccccc2)c(-c2ccc(F)cc2)n1CCC(O)CC(O)CC(=O)O"),
    ("omeprazol", "Omeprazol", "Antitukak", ["Omeprazole"], "COc1ccc2[nH]c(nc2c1)S(=O)Cc1ncc(C)c(OC)c1C"),
    ("famotidin", "Famotidin", "Antitukak", ["Famotidine"], "NC(N)=Nc1nc(CSCCC(N)=NS(N)(=O)=O)cs1"),
    ("amoksisilin", "Amoksisilin trihidrat", "Antibiotik", ["Amoxicillin trihydrate", "Amoksisilin", "Amoxicillin"], "CC1(C)SC2C(NC(=O)C(N)c3ccc(O)cc3)C(=O)N2C1C(=O)O"),
    ("siprofloksasin_hcl", "Siprofloksasin HCl", "Antibiotik", ["Ciprofloxacin hydrochloride", "Siprofloksasin", "Ciprofloxacin"], "OC(=O)c1cn(C2CC2)c2cc(N3CCNCC3)c(F)cc2c1=O"),
    ("sulfametoksazol", "Sulfametoksazol", "Antibiotik", ["Sulfamethoxazole"], "Cc1cc(NS(=O)(=O)c2ccc(N)cc2)no1"),
    ("isoniazid", "Isoniazid", "Antituberkulosis", ["INH"], "NNC(=O)c1ccncc1"),
    ("klorfeniramin_maleat", "Klorfeniramin maleat", "Antihistamin", ["Chlorpheniramine maleate", "CTM", "Klorfeniramin"], "CN(C)CCC(c1ccc(Cl)cc1)c1ccccn1"),
    ("loratadin", "Loratadin", "Antihistamin", ["Loratadine"], "CCOC(=O)N1CCC(=C2c3ccc(Cl)cc3CCc3cccnc23)CC1"),
    ("deksametason", "Deksametason", "Kortikosteroid", ["Dexamethasone"], "CC1CC2C3CCC4=CC(=O)C=CC4(C)C3(F)C(O)CC2(C)C1(O)C(=O)CO"),
    ("metoklopramid_hcl", "Metoklopramid HCl", "Antiemetik", ["Metoclopramide hydrochloride", "Metoklopramid"], "CCN(CC)CCNC(=O)c1cc(Cl)c(N)cc1OC"),
    ("gabapentin", "Gabapentin", "Antiepilepsi", [], "NCC1(CC(=O)O)CCCCC1"),
    ("asam_askorbat", "Asam askorbat", "Vitamin", ["Ascorbic acid", "Vitamin C"], "OCC(O)C1OC(=O)C(O)=C1O"),
]

# kode, nama baku, kategori fungsi, sinonim, SMILES (kosong untuk polimer/campuran)
EKSIPIEN = [
    ("laktosa_monohidrat", "Laktosa monohidrat", "Pengisi", ["Lactose monohydrate", "Laktosa", "Lactose"], "OCC1OC(OC2C(CO)OC(O)C(O)C2O)C(O)C(O)C1O"),
    ("mcc", "Selulosa mikrokristalin (MCC)", "Pengisi", ["Microcrystalline cellulose", "Avicel", "Mikrokristalin selulosa"], ""),
    ("manitol", "Manitol", "Pengisi", ["Mannitol"], "OCC(O)C(O)C(O)C(O)CO"),
    ("dikalsium_fosfat", "Dikalsium fosfat dihidrat", "Pengisi", ["Dibasic calcium phosphate dihydrate", "Kalsium hidrogen fosfat"], ""),
    ("kalsium_karbonat", "Kalsium karbonat", "Pengisi", ["Calcium carbonate"], ""),
    ("amilum_jagung", "Amilum jagung", "Pengisi", ["Corn starch", "Maize starch", "Pati jagung"], ""),
    ("pati_pregelatinasi", "Pati pregelatinasi", "Pengikat", ["Pregelatinized starch", "Starch 1500"], ""),
    ("sukrosa", "Sukrosa", "Pengisi", ["Sucrose", "Gula"], "OCC1OC(OC2(CO)OC(CO)C(O)C2O)C(O)C(O)C1O"),
    ("povidon", "Povidon (PVP K30)", "Pengikat", ["Povidone", "PVP", "Polivinilpirolidon"], ""),
    ("hpmc", "HPMC", "Pengikat", ["Hipromelosa", "Hypromellose", "Hidroksipropil metilselulosa"], ""),
    ("gelatin", "Gelatin", "Pengikat", [], ""),
    ("gom_arab", "Gom arab (akasia)", "Pengikat", ["Acacia", "Gum arabic", "Gom akasia"], ""),
    ("natrium_amilum_glikolat", "Natrium amilum glikolat", "Penghancur", ["Sodium starch glycolate", "Natrium pati glikolat", "Explotab", "SSG"], ""),
    ("kroskarmelosa_na", "Kroskarmelosa natrium", "Penghancur", ["Croscarmellose sodium", "Ac-Di-Sol"], ""),
    ("krospovidon", "Krospovidon", "Penghancur", ["Crospovidone"], ""),
    ("magnesium_stearat", "Magnesium stearat", "Lubricant", ["Magnesium stearate", "Mg stearat"], "CCCCCCCCCCCCCCCCCC(=O)[O-].CCCCCCCCCCCCCCCCCC(=O)[O-].[Mg+2]"),
    ("asam_stearat", "Asam stearat", "Lubricant", ["Stearic acid"], "CCCCCCCCCCCCCCCCCC(=O)O"),
    ("talk", "Talk", "Glidan", ["Talc", "Talkum"], ""),
    ("natrium_stearil_fumarat", "Natrium stearil fumarat", "Lubricant", ["Sodium stearyl fumarate", "Pruv"], "CCCCCCCCCCCCCCCCCCOC(=O)/C=C/C(=O)[O-].[Na+]"),
    ("silikon_dioksida_koloidal", "Koloidal silikon dioksida", "Glidan", ["Colloidal silicon dioxide", "Aerosil", "Silika koloidal"], ""),
    ("peg_6000", "PEG 6000", "Lubricant", ["Polyethylene glycol 6000", "Makrogol 6000", "Polietilen glikol 6000"], ""),
    ("natrium_lauril_sulfat", "Natrium lauril sulfat", "Pembasah", ["Sodium lauryl sulfate", "SLS", "Natrium dodesil sulfat"], "CCCCCCCCCCCCOS(=O)(=O)[O-].[Na+]"),
    ("asam_sitrat", "Asam sitrat", "Pengasam", ["Citric acid"], "OC(=O)CC(O)(CC(=O)O)C(=O)O"),
    ("aspartam", "Aspartam", "Pemanis", ["Aspartame"], "COC(=O)C(Cc1ccccc1)NC(=O)C(N)CC(=O)O"),
    ("magnesium_oksida", "Magnesium oksida", "Pengisi", ["Magnesium oxide", "MgO"], "[O-2].[Mg+2]"),
    ("gliserin", "Gliserin", "Pemlastis", ["Glycerin", "Glycerol", "Gliserol"], "OCC(O)CO"),
    ("polisorbat_80", "Polisorbat 80", "Pembasah", ["Polysorbate 80", "Tween 80"], ""),
]

# Penanda titik kritis halal eksipien (DRAF, menunggu verifikasi tim dengan rujukan
# LPPOM MUI / BPJPH). Ini penanda untuk membantu memilih bahan dan menanyakan
# sertifikat ke pemasok, BUKAN pernyataan status halal suatu produk.
#   titik_kritis  : sumber bisa hewani; wajib sertifikat halal pemasok
#   perlu_cek     : umumnya nabati/sintetis, tetapi sumber atau bahan penolong proses tertentu perlu dicek
#   risiko_rendah : umumnya nabati, sintetis, atau mineral
# Bahan yang tidak tercantum di sini berstatus belum_dinilai.
HALAL = {
    "laktosa_monohidrat": ("titik_kritis", "Dibuat dari whey susu sapi. Titik kritisnya enzim (rennet) dan bahan penolong pada pembuatan keju dan pemurnian laktosa."),
    "gelatin": ("titik_kritis", "Dibuat dari kulit atau tulang hewan (sapi, babi) atau ikan. Gunakan hanya gelatin bersertifikat halal dari pemasoknya."),
    "magnesium_stearat": ("titik_kritis", "Asam stearat penyusunnya bisa berasal dari lemak hewani (tallow) atau minyak nabati, tergantung pemasok."),
    "asam_stearat": ("titik_kritis", "Bisa berasal dari lemak hewani (tallow) atau minyak nabati (sawit, kelapa), tergantung pemasok."),
    "gliserin": ("titik_kritis", "Bisa hasil samping pengolahan lemak hewani atau minyak nabati, atau dibuat secara sintetis."),
    "polisorbat_80": ("titik_kritis", "Asam oleat penyusunnya bisa berasal dari lemak hewani atau minyak nabati."),
    "natrium_stearil_fumarat": ("perlu_cek", "Gugus stearilnya berasal dari alkohol lemak. Umumnya nabati atau sintetis, tetapi sumbernya perlu dipastikan ke pemasok."),
    "natrium_lauril_sulfat": ("perlu_cek", "Alkohol laurat umumnya dari minyak kelapa/sawit atau petrokimia. Pastikan bukan dari lemak hewani."),
    "sukrosa": ("perlu_cek", "Gula nabati, tetapi sebagian proses pemurnian memakai arang tulang (bone char). Tanyakan proses pemurniannya."),
    "dikalsium_fosfat": ("perlu_cek", "Umumnya mineral atau sintetis, tetapi ada yang dibuat dari tulang hewan. Pastikan sumbernya."),
    "asam_sitrat": ("perlu_cek", "Dibuat lewat fermentasi. Titik kritisnya media dan bahan penolong fermentasi."),
    "aspartam": ("perlu_cek", "Asam amino penyusunnya dibuat lewat fermentasi. Titik kritisnya media fermentasi."),
    "mcc": ("risiko_rendah", "Dari selulosa tumbuhan (kayu atau kapas)."),
    "manitol": ("risiko_rendah", "Umumnya dari hidrogenasi gula nabati."),
    "kalsium_karbonat": ("risiko_rendah", "Mineral."),
    "amilum_jagung": ("risiko_rendah", "Pati dari jagung."),
    "pati_pregelatinasi": ("risiko_rendah", "Pati tumbuhan yang dimasak dan dikeringkan."),
    "povidon": ("risiko_rendah", "Polimer sintetis."),
    "hpmc": ("risiko_rendah", "Turunan selulosa tumbuhan."),
    "gom_arab": ("risiko_rendah", "Getah pohon akasia."),
    "natrium_amilum_glikolat": ("risiko_rendah", "Turunan pati tumbuhan."),
    "kroskarmelosa_na": ("risiko_rendah", "Turunan selulosa tumbuhan."),
    "krospovidon": ("risiko_rendah", "Polimer sintetis."),
    "talk": ("risiko_rendah", "Mineral."),
    "silikon_dioksida_koloidal": ("risiko_rendah", "Mineral sintetis."),
    "peg_6000": ("risiko_rendah", "Polimer sintetis dari etilen oksida."),
    "magnesium_oksida": ("risiko_rendah", "Mineral."),
}

HPE = "Sheskey PJ, Hancock BC, Moss GP, Goldfarb DJ (ed.). Handbook of Pharmaceutical Excipients, edisi 9. London: Pharmaceutical Press; 2020"

# kode, jenis (buku/jurnal), rujukan, tahun, doi, catatan
SUMBER = [
    ("hpe_laktosa", "buku", f"{HPE}. Monografi Lactose Monohydrate, bagian Incompatibilities.", 2020, "", "Cantumkan nomor halaman."),
    ("hpe_mg_stearat", "buku", f"{HPE}. Monografi Magnesium Stearate, bagian Incompatibilities.", 2020, "", "Cantumkan nomor halaman."),
    ("hpe_kalsium_karbonat", "buku", f"{HPE}. Monografi Calcium Carbonate, bagian Incompatibilities.", 2020, "", "Cantumkan nomor halaman."),
    ("hpe_mg_oksida", "buku", f"{HPE}. Monografi Magnesium Oxide, bagian Incompatibilities.", 2020, "", "Cantumkan nomor halaman."),
    ("hpe_povidon", "buku", f"{HPE}. Monografi Povidone, bagian Incompatibilities.", 2020, "", "Cantumkan nomor halaman."),
    ("hpe_akasia", "buku", f"{HPE}. Monografi Acacia, bagian Incompatibilities.", 2020, "", "Cantumkan nomor halaman."),
    ("abdoh_2004", "jurnal", "Abdoh A, Al-Omari MM, Badwan AA, Jaber AMY. Amlodipine besylate–excipients interaction in solid dosage form. Pharm Dev Technol. 2004;9(1):15–24.", 2004, "", "Cari dan isi DOI, kondisi uji, dan metode analisis."),
    ("kararli_1989", "jurnal", "Kararli TT, Needham TE, Seul CJ, Finnegan PM. Solid-state interaction of magnesium oxide and ibuprofen to form a salt. Pharm Res. 1989;6(9):804–808.", 1989, "", "Cari dan isi DOI, kondisi uji, dan metode analisis."),
    ("kornblum_1967", "jurnal", "Kornblum SS, Zoglio MA. Pharmaceutical heterogeneous systems I. Hydrolysis of aspirin in combination with tablet lubricants in an aqueous suspension. J Pharm Sci. 1967;56(12):1569–1575.", 1967, "", "Cari dan isi DOI, kondisi uji, dan metode analisis."),
    ("wirth_1998", "jurnal", "Wirth DD, Baertschi SW, Johnson RA, dkk. Maillard reaction of lactose and fluoxetine hydrochloride, a secondary amine. J Pharm Sci. 1998;87(1):31–39.", 1998, "", "Bukti untuk amina sekunder secara umum (zat uji: fluoksetin)."),
]

# Sifat reaktif eksipien: eksipien, gugus pada zat aktif, jenis reaksi, keterangan,
# sumber Handbook (diisi = Handbook menyebut kelas ini secara tertulis, dipakai
# membuat draf entri interaksi tingkat "sekunder"; kosong = hanya untuk deteksi gugus).
SIFAT = [
    ("laktosa_monohidrat", "amina_primer", "Reaksi Maillard", "Gula pereduksi bereaksi dengan amina primer membentuk glikosilamin lalu produk Amadori yang berwarna kecokelatan.", "hpe_laktosa"),
    ("laktosa_monohidrat", "amina_sekunder", "Reaksi Maillard", "Amina sekunder juga dapat bereaksi dengan gula pereduksi, umumnya lebih lambat dari amina primer.", "wirth_1998"),
    ("laktosa_monohidrat", "hidrazida", "Kondensasi dengan gula pereduksi", "Gugus hidrazida bereaksi dengan gugus karbonil gula pereduksi membentuk hidrazon.", "hpe_laktosa"),
    ("laktosa_monohidrat", "amina_aromatik", "Reaksi Maillard", "Amina aromatik primer dapat bereaksi dengan gula pereduksi, umumnya lebih lambat.", ""),
    ("sukrosa", "amina_primer", "Reaksi Maillard setelah hidrolisis", "Sukrosa dapat terhidrolisis menjadi glukosa dan fruktosa yang merupakan gula pereduksi.", ""),
    ("sukrosa", "amina_sekunder", "Reaksi Maillard setelah hidrolisis", "Sukrosa dapat terhidrolisis menjadi gula pereduksi.", ""),
    ("sukrosa", "hidrazida", "Kondensasi setelah hidrolisis", "Produk hidrolisis sukrosa dapat bereaksi dengan gugus hidrazida.", ""),
    ("magnesium_stearat", "ester", "Hidrolisis ester dipercepat basa", "Lingkungan basa dan kandungan air dari magnesium stearat dapat mempercepat hidrolisis ikatan ester.", ""),
    ("magnesium_stearat", "beta_laktam", "Hidrolisis cincin beta-laktam", "Lingkungan basa dapat mempercepat pembukaan cincin beta-laktam.", ""),
    ("magnesium_stearat", "enediol", "Oksidasi dipercepat basa", "Senyawa enediol seperti vitamin C lebih mudah teroksidasi pada lingkungan basa.", ""),
    ("magnesium_oksida", "asam_karboksilat", "Reaksi asam-basa (pembentukan garam)", "Oksida basa kuat dapat bereaksi dengan zat aktif bersifat asam dalam keadaan padat.", "hpe_mg_oksida"),
    ("magnesium_oksida", "ester", "Hidrolisis ester dipercepat basa", "Basa kuat mempercepat hidrolisis ester bila ada air.", ""),
    ("kalsium_karbonat", "asam_karboksilat", "Reaksi asam-basa", "Karbonat bereaksi dengan zat bersifat asam dan dapat melepas karbon dioksida.", "hpe_kalsium_karbonat"),
    ("dikalsium_fosfat", "asam_karboksilat", "Reaksi asam-basa lemah", "Garam fosfat bersifat basa lemah dan dapat memengaruhi zat aktif asam.", ""),
    ("povidon", "tiol", "Oksidasi oleh peroksida", "Sisa peroksida pada povidon dapat mengoksidasi gugus yang mudah teroksidasi.", "hpe_povidon"),
    ("povidon", "enediol", "Oksidasi oleh peroksida", "Sisa peroksida pada povidon dapat mengoksidasi gugus enediol.", "hpe_povidon"),
    ("krospovidon", "tiol", "Oksidasi oleh peroksida", "Krospovidon dapat mengandung sisa peroksida.", ""),
    ("krospovidon", "enediol", "Oksidasi oleh peroksida", "Krospovidon dapat mengandung sisa peroksida.", ""),
    ("peg_6000", "tiol", "Oksidasi oleh peroksida", "PEG dapat mengandung peroksida dari autooksidasi.", ""),
    ("peg_6000", "enediol", "Oksidasi oleh peroksida", "PEG dapat mengandung peroksida dari autooksidasi.", ""),
    ("peg_6000", "amina_primer", "Formilasi oleh pengotor aldehida", "Pengotor formaldehida dan asam format pada PEG dapat bereaksi dengan amina primer.", ""),
    ("gom_arab", "fenol", "Oksidasi enzimatis", "Gom arab mengandung enzim oksidase yang dapat mengoksidasi senyawa fenolik.", "hpe_akasia"),
    ("gom_arab", "enediol", "Oksidasi enzimatis", "Enzim oksidase pada gom arab dapat mengoksidasi senyawa yang mudah teroksidasi.", "hpe_akasia"),
    ("asam_sitrat", "sulfoksida", "Degradasi dalam suasana asam", "Benzimidazol sulfoksida seperti omeprazol terurai cepat dalam suasana asam.", ""),
    ("asam_sitrat", "beta_laktam", "Hidrolisis cincin beta-laktam", "Suasana asam dapat mempercepat pembukaan cincin beta-laktam.", ""),
    ("asam_stearat", "sulfoksida", "Degradasi dalam suasana asam", "Eksipien asam dapat menurunkan stabilitas zat aktif yang labil asam.", ""),
    ("kroskarmelosa_na", "amina_tersier", "Ikatan ionik (adsorpsi)", "Polimer anionik dapat mengikat zat aktif basa sehingga pelepasan obat berubah.", ""),
    ("kroskarmelosa_na", "guanidin", "Ikatan ionik (adsorpsi)", "Polimer anionik dapat mengikat zat aktif kationik.", ""),
    ("natrium_amilum_glikolat", "amina_tersier", "Ikatan ionik (adsorpsi)", "Polimer anionik dapat mengikat zat aktif basa.", ""),
    ("natrium_amilum_glikolat", "guanidin", "Ikatan ionik (adsorpsi)", "Polimer anionik dapat mengikat zat aktif kationik.", ""),
    ("natrium_lauril_sulfat", "amina_tersier", "Pembentukan pasangan ion", "Surfaktan anionik dapat membentuk pasangan ion yang kurang larut dengan zat aktif kationik.", ""),
    ("natrium_lauril_sulfat", "guanidin", "Pembentukan pasangan ion", "Surfaktan anionik dapat membentuk pasangan ion dengan zat aktif kationik.", ""),
    ("polisorbat_80", "tiol", "Oksidasi oleh peroksida", "Polisorbat dapat mengandung peroksida dari autooksidasi.", ""),
    ("polisorbat_80", "enediol", "Oksidasi oleh peroksida", "Polisorbat dapat mengandung peroksida dari autooksidasi.", ""),
]

# Interaksi spesifik yang dikenal di literatur (prioritas verifikasi Naila).
# zat aktif, eksipien, tingkat bukti, hasil, mekanisme, dampak, kondisi uji, sumber
INTERAKSI_KHUSUS = [
    ("amlodipin_besilat", "laktosa_monohidrat", "eksperimen_langsung", "risiko", "Reaksi Maillard pada gugus amina primer amlodipin", "Terbentuk produk degradasi dan perubahan warna", "Campuran biner, kondisi dipercepat (isi detail dari artikel)", "abdoh_2004"),
    ("asetosal", "magnesium_stearat", "handbook", "risiko", "Hidrolisis ester asetosal dipercepat lingkungan basa", "Kadar asetosal turun, terbentuk asam salisilat dan asam asetat", "Pernyataan inkompatibilitas di monografi", "hpe_mg_stearat"),
    ("asetosal", "magnesium_stearat", "eksperimen_langsung", "risiko", "Hidrolisis asetosal dengan lubricant", "Laju hidrolisis asetosal meningkat", "Suspensi berair dengan lubricant tablet (isi detail dari artikel)", "kornblum_1967"),
    ("ibuprofen", "magnesium_oksida", "eksperimen_langsung", "risiko", "Reaksi asam-basa dalam keadaan padat membentuk garam magnesium", "Sifat fisik dan pelepasan ibuprofen berubah", "Campuran biner padat (isi detail dari artikel)", "kararli_1989"),
]

# Contoh formula untuk skenario demo
DEMO = [
    {
        "nama": "Tablet amlodipin 5 mg",
        "bentuk_sediaan": "tablet",
        "item": [
            ("amlodipin_besilat", 5.0), ("laktosa_monohidrat", 60.0), ("mcc", 30.0),
            ("natrium_amilum_glikolat", 4.0), ("magnesium_stearat", 1.0),
        ],
    },
    {
        "nama": "Tablet asetosal 80 mg",
        "bentuk_sediaan": "tablet",
        "item": [
            ("asetosal", 40.0), ("laktosa_monohidrat", 35.0), ("amilum_jagung", 18.9),
            ("talk", 5.0), ("magnesium_stearat", 1.0), ("Pewarna X", 0.1),
        ],
    },
]
