import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { PoinLangkah, Rekaman, Status, StatusHalal } from "@/lib/tipe";
import { labelKategori, labelSediaan } from "@/lib/tipe";
import { cekKadarFormula } from "@/lib/kadar-lazim";
import { cekKelengkapan } from "@/lib/kelengkapan";
import { bobotPerBatch, bobotPerSatuan, fmtBobot, infoSatuan, teksUkuran } from "@/lib/satuan";
import { MODE_DEMO, versiData } from "@/lib/demo";

const WARNA: Record<Status, { bg: string; fg: string }> = {
  merah: { bg: "#B3261E", fg: "#FFFFFF" },
  kuning: { bg: "#F2C94C", fg: "#3A2A00" },
  hijau: { bg: "#2E7D4F", fg: "#FFFFFF" },
  abu: { bg: "#C9CED6", fg: "#2B3036" },
};
const LABEL: Record<Status, string> = { merah: "Merah", kuning: "Kuning", hijau: "Hijau", abu: "Abu-abu" };
const HALAL: Record<StatusHalal, { bg: string; fg: string; teks: string }> = {
  titik_kritis: { bg: "#FCE8D8", fg: "#8A3B00", teks: "Titik kritis halal" },
  perlu_cek: { bg: "#FFF4D6", fg: "#6B4E00", teks: "Perlu cek sumber/proses" },
  risiko_rendah: { bg: "#E1F3EF", fg: "#0F5E50", teks: "Umumnya nabati/sintetis" },
  belum_dinilai: { bg: "#EEF1F5", fg: "#556274", teks: "Halal belum dinilai" },
};

const s = StyleSheet.create({
  hal: { padding: 44, fontSize: 10, lineHeight: 1.5, fontFamily: "Helvetica", color: "#14202E" },
  kepala: { flexDirection: "row", justifyContent: "space-between", borderBottom: "2pt solid #1D5FD1", paddingBottom: 8, marginBottom: 12 },
  logo: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  abu: { color: "#556274" },
  h1: { fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  h2: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 12, marginBottom: 4 },
  baris: { flexDirection: "row", gap: 8, marginBottom: 4 },
  lencana: { width: 52, textAlign: "center", borderRadius: 3, paddingVertical: 1, fontFamily: "Helvetica-Bold", fontSize: 9 },
  sel: { borderBottom: "0.5pt solid #DCE2EA", paddingVertical: 3 },
  kaki: { position: "absolute", bottom: 24, left: 44, right: 44, fontSize: 8, color: "#556274", borderTop: "0.5pt solid #DCE2EA", paddingTop: 6 },
});

/** Sub-langkah (a, b, c) atau uji berjudul dengan alat, sampel, dan syarat di baris terpisah. */
function PoinPdf({ poin }: { poin: PoinLangkah[] }) {
  if (!poin.some((p) => p.judul)) {
    return (
      <>
        {poin.map((p, i) => (
          <View key={i} style={{ marginLeft: 12, marginTop: 1 }}>
            <Text>
              {poin.length > 1 ? `${String.fromCharCode(97 + i)}. ` : ""}
              {p.teks}
            </Text>
            {(p.daftar ?? []).map((d) => (
              <Text key={d} style={{ marginLeft: 12 }}>
                - {d}
              </Text>
            ))}
          </View>
        ))}
      </>
    );
  }
  return (
    <>
      {poin.map((p, i) => (
        <View key={i} style={{ marginLeft: 12, marginTop: 4 }} wrap={false}>
          {p.judul ? <Text style={{ fontFamily: "Helvetica-Bold" }}>{p.judul}</Text> : null}
          <Text>{p.teks}</Text>
          {(
            [
              ["Alat", p.alat],
              ["Sampel", p.sampel],
              ["Syarat", p.syarat],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <View key={k} style={{ flexDirection: "row" }}>
                <Text style={{ width: 44, color: "#556274" }}>{k}</Text>
                <Text style={{ flex: 1 }}>{v}</Text>
              </View>
            ))}
        </View>
      ))}
    </>
  );
}

function Lencana({ st }: { st: Status }) {
  return <Text style={[s.lencana, { backgroundColor: WARNA[st].bg, color: WARNA[st].fg }]}>{LABEL[st]}</Text>;
}

export function LaporanPdf({ rek }: { rek: Rekaman }) {
  const h = rek.hasil!;
  const tgl = new Date(rek.dibuat_pada).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const bobotMg = rek.formula.bobot_satuan_mg ?? h.bobot_satuan_mg ?? null;
  const jumlahBatch = rek.formula.jumlah_batch ?? h.jumlah_batch ?? null;
  const { satuan } = infoSatuan(rek.bentuk_sediaan);
  const ukuran = teksUkuran(rek.bentuk_sediaan, bobotMg, jumlahBatch);
  const cekItem = rek.bentuk_sediaan === "tablet" ? cekKadarFormula(h.item) : null;
  const kelengkapan = rek.bentuk_sediaan === "tablet" ? cekKelengkapan(h.item) : null;
  const perhatian = h.pasangan.filter((p) => p.status !== "hijau");
  const prod = h.produksi?.tersedia ? h.produksi : null;
  const rencana = prod ? prod.rencana[prod.saran.metode] : null;
  let n = 3;
  const noHalal = h.halal ? ++n : 0;
  const noProduksi = prod ? ++n : 0;
  const noMatriks = ++n;
  const noSumber = ++n;
  const noBatasan = ++n;
  const sumber = new Map<string, { rujukan: string; doi?: string | null; draf: boolean }>();
  h.pasangan.forEach((p) =>
    p.sumber.forEach((x) => {
      if (x.rujukan) sumber.set(x.kode ?? x.rujukan, { rujukan: x.rujukan, doi: x.doi, draf: x.status_tinjauan === "belum_ditinjau" });
    }),
  );

  return (
    <Document title={`Laporan FormuSense - ${rek.nama}`} author="FormuSense" language="id">
      <Page size="A4" style={s.hal}>
        <View style={s.kepala} fixed>
          <Text style={s.logo}>
            <Text style={{ color: "#1D5FD1" }}>Formu</Text>Sense
          </Text>
          <Text style={s.abu}>Laporan skrining · {tgl}</Text>
        </View>
        <Text style={s.h1}>
          {rek.nama} · versi {rek.versi}
        </Text>
        <Text style={s.abu}>
          {labelSediaan(rek.bentuk_sediaan)} · versi data {versiData(h.versi_data)}
          {h.mode_draf && !MODE_DEMO ? " · mode draf (termasuk entri belum ditinjau)" : ""}
        </Text>
        <View style={[s.baris, { marginTop: 8 }]}>
          {(["merah", "kuning", "hijau", "abu"] as Status[]).map((st) => (
            <Text key={st} style={[s.lencana, { width: 70, backgroundColor: WARNA[st].bg, color: WARNA[st].fg }]}>
              {h.jumlah[st]} {LABEL[st]}
            </Text>
          ))}
        </View>
        <Text style={{ marginTop: 6 }}>{h.ringkasan}</Text>

        <Text style={s.h2}>1. Komposisi</Text>
        {ukuran && <Text style={[s.abu, { marginBottom: 2 }]}>{ukuran}</Text>}
        <View style={[s.baris, s.sel, { fontFamily: "Helvetica-Bold" }]}>
          <Text style={{ flex: 1 }}>Bahan</Text>
          <Text style={{ width: 90 }}>Peran</Text>
          <Text style={{ width: 50, textAlign: "right" }}>% b/b</Text>
          {cekItem ? <Text style={{ width: 62, textAlign: "right" }}>Kadar lazim</Text> : null}
          {bobotMg ? <Text style={{ width: 70, textAlign: "right" }}>mg/{satuan}</Text> : null}
          {bobotMg && jumlahBatch ? <Text style={{ width: 70, textAlign: "right" }}>Per batch</Text> : null}
        </View>
        {h.item.map((it, i) => (
          <View key={i} style={[s.baris, s.sel]}>
            <Text style={{ flex: 1 }}>
              {it.nama}
              {it.dikenali ? "" : " (belum dikenali)"}
              {it.halal_status === "titik_kritis" || it.halal_status === "perlu_cek" ? (
                <Text style={{ color: HALAL[it.halal_status].fg }}> · {HALAL[it.halal_status].teks.toLowerCase()}</Text>
              ) : null}
            </Text>
            <Text style={{ width: 90, color: "#556274" }}>{it.jenis === "zat_aktif" ? "Zat aktif" : labelKategori(it.kategori, it.kode) || "-"}</Text>
            <Text style={{ width: 50, textAlign: "right" }}>{it.persen == null ? "-" : `${it.persen.toLocaleString("id-ID")}%`}</Text>
            {cekItem ? (
              <Text style={{ width: 62, textAlign: "right", color: "#556274" }}>
                {cekItem[i].teks.replace(" %", "%")}
                {cekItem[i].status === "rendah" || cekItem[i].status === "tinggi" ? (
                  <Text style={{ color: "#8A5A00", fontFamily: "Helvetica-Bold" }}>{cekItem[i].status === "rendah" ? "\n(di bawah)" : "\n(di atas)"}</Text>
                ) : null}
              </Text>
            ) : null}
            {bobotMg ? (
              <Text style={{ width: 70, textAlign: "right" }}>{it.persen == null ? "-" : fmtBobot(bobotPerSatuan(it.persen, bobotMg)!)}</Text>
            ) : null}
            {bobotMg && jumlahBatch ? (
              <Text style={{ width: 70, textAlign: "right" }}>{it.persen == null ? "-" : fmtBobot(bobotPerBatch(it.persen, bobotMg, jumlahBatch)!)}</Text>
            ) : null}
          </View>
        ))}

        {cekItem ? (
          <Text style={[s.abu, { marginTop: 3 }]}>
            Kadar lazim eksipien tablet menurut Handbook of Pharmaceutical Excipients ed. 6{MODE_DEMO ? "" : " (draf, belum diverifikasi tim)"}. “Sisa” = pengisi yang melengkapi 100%. Zat aktif mengikuti dosis.
          </Text>
        ) : null}

        {kelengkapan ? (
          <View style={{ marginTop: 8 }} wrap={false}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>Cek kelengkapan eksipien</Text>
            <Text style={{ color: kelengkapan.jumlahPerhatian ? "#8A5A00" : "#0F5E50" }}>{kelengkapan.ringkasan}</Text>
            {kelengkapan.fungsi.map((f) => (
              <View key={f.fungsi} style={[s.baris, { marginBottom: 1 }]}>
                <Text style={{ width: 62, fontFamily: "Helvetica-Bold", color: f.status === "kurang" ? "#8A5A00" : f.status === "ada" ? "#0F5E50" : "#556274" }}>
                  {f.status === "ada" ? "Ada" : f.status === "kurang" ? "Kurang" : "Opsional"}
                </Text>
                <Text style={{ width: 62 }}>{f.label}</Text>
                <Text style={[s.abu, { flex: 1 }]}>{f.pesan}</Text>
              </View>
            ))}
            {kelengkapan.kadar.map((k) => (
              <View key={k.nama} style={[s.baris, { marginBottom: 1 }]}>
                <Text style={{ width: 62, fontFamily: "Helvetica-Bold", color: "#8A5A00" }}>Kadar</Text>
                <Text style={[s.abu, { flex: 1 }]}>{k.pesan}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={s.h2}>2. Temuan yang perlu perhatian</Text>
        {perhatian.length === 0 && <Text>Tidak ditemukan indikasi risiko pada sumber yang tersedia.</Text>}
        {perhatian.map((p, i) => (
          <View key={i} style={{ marginBottom: 6 }} wrap={false}>
            <View style={s.baris}>
              <Lencana st={p.status} />
              <Text style={{ flex: 1, fontFamily: "Helvetica-Bold" }}>
                {p.a} × {p.b}
              </Text>
            </View>
            <View style={{ marginLeft: 60 }}>
              <Text style={s.abu}>
                {p.arti} · asal: {p.asal_label} · tingkat bukti: {p.tingkat_bukti_label}
              </Text>
              {p.alasan.map((a, j) => (
                <Text key={j}>{a}</Text>
              ))}
              {p.alternatif.length > 0 && <Text style={s.abu}>Alternatif: {p.alternatif.join("; ")}</Text>}
            </View>
          </View>
        ))}

        <Text style={s.h2}>3. Rencana uji laboratorium</Text>
        {h.prioritas_uji.length === 0 && <Text>Uji kompatibilitas standar tetap disarankan.</Text>}
        {h.prioritas_uji.map((u, i) => (
          <Text key={i}>
            {i + 1}. {u}
          </Text>
        ))}

        {h.halal ? (
          <>
            <Text style={s.h2}>{noHalal}. Titik kritis halal eksipien</Text>
            <Text style={{ marginBottom: 4 }}>{h.halal.ringkasan}</Text>
            {h.halal.item.map((x, i) => (
              <View key={i} style={[s.baris, s.sel]} wrap={false}>
                <Text style={[s.lencana, { width: 110, backgroundColor: HALAL[x.status].bg, color: HALAL[x.status].fg }]}>{HALAL[x.status].teks}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>
                    {x.nama}
                    {x.draf && !MODE_DEMO ? <Text style={{ fontFamily: "Helvetica", color: "#556274" }}> (draf, belum diverifikasi)</Text> : null}
                  </Text>
                  {x.catatan ? <Text style={s.abu}>{x.catatan}</Text> : null}
                  {x.status !== "risiko_rendah" ? <Text>{x.saran}</Text> : null}
                  {x.alternatif.length > 0 ? <Text style={s.abu}>Alternatif yang tetap kompatibel: {x.alternatif.map((a) => a.nama).join("; ")}</Text> : null}
                </View>
              </View>
            ))}
            <Text style={[s.abu, { marginTop: 4, fontSize: 9 }]}>{h.halal.catatan}</Text>
            {h.halal.draf && !MODE_DEMO ? <Text style={[s.abu, { fontSize: 9 }]}>{h.halal.catatan_draf}</Text> : null}
          </>
        ) : null}

        {prod && rencana ? (
          <>
            <Text style={s.h2}>{noProduksi}. Rencana produksi (saran umum)</Text>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>Metode yang disarankan: {prod.saran.label}</Text>
            {prod.saran.alasan.map((a, i) => (
              <Text key={i}>• {a}</Text>
            ))}
            {rencana.peringatan.map((a, i) => (
              <Text key={i} style={{ color: "#6B4E00" }}>
                Perhatian: {a}
              </Text>
            ))}
            <Text style={{ fontFamily: "Helvetica-Bold", marginTop: 6 }}>Prosedur dan urutan masuk bahan</Text>
            {rencana.langkah.map((l, i) => (
              <View key={i} style={{ marginBottom: 6 }} wrap={!!l.poin?.some((p) => p.judul)}>
                <Text style={{ fontFamily: "Helvetica-Bold" }} minPresenceAhead={40}>
                  {i + 1}. {l.judul}
                </Text>
                {l.poin && l.poin.length > 0 ? <PoinPdf poin={l.poin} /> : <Text>{l.rincian}</Text>}
                {l.bahan.length > 0 ? <Text style={{ marginTop: 2, fontFamily: "Helvetica-Bold", fontSize: 9 }}>Urutan masuk bahan:</Text> : null}
                {l.bahan.map((b, j) => (
                  <Text key={j} style={{ marginLeft: 12 }}>
                    {j + 1}. {b.nama} ({b.peran})
                    {b.mg_satuan != null ? ` · ${fmtBobot(b.mg_satuan)}/${satuan}` : ""}
                    {b.g_batch != null ? ` · ${fmtBobot(b.g_batch * 1000)}/batch` : ""}
                    {b.catatan ? ` · ${b.catatan}` : ""}
                  </Text>
                ))}
                <Text style={[s.abu, { fontSize: 8 }]}>Rujukan: {l.sumber}</Text>
              </View>
            ))}
            <Text style={{ fontFamily: "Helvetica-Bold", marginTop: 6 }}>Ringkasan semua alat</Text>
            {rencana.alat.map((a, i) => (
              <View key={i} style={[s.baris, s.sel]} wrap={false}>
                <Text style={{ width: 95, color: "#556274" }}>{a.tahap}</Text>
                <Text style={{ width: 170, fontFamily: "Helvetica-Bold" }}>{a.nama}</Text>
                <Text style={{ flex: 1 }}>{a.fungsi}</Text>
              </View>
            ))}
            <Text style={[s.abu, { marginTop: 4, fontSize: 9 }]}>{prod.catatan}</Text>
            {prod.sumber.map((x, i) => (
              <Text key={i} style={[s.abu, { fontSize: 9 }]}>
                - {x}
              </Text>
            ))}
          </>
        ) : null}

        <Text style={s.h2}>{noMatriks}. Matriks lengkap</Text>
        {h.pasangan.map((p, i) => (
          <View key={i} style={[s.baris, s.sel]} wrap={false}>
            <Lencana st={p.status} />
            <Text style={{ flex: 1 }}>
              {p.a} × {p.b}
            </Text>
            <Text style={{ width: 150, color: "#556274" }}>{p.asal_label}</Text>
          </View>
        ))}

        <Text style={s.h2}>{noSumber}. Sumber</Text>
        {sumber.size === 0 && <Text>Tidak ada sumber langsung yang dirujuk.</Text>}
        {[...sumber.values()].map((x, i) => (
          <Text key={i} style={{ marginBottom: 3 }}>
            [{i + 1}] {x.rujukan}
            {x.doi ? " " : ""}
            {x.doi ? <Link src={`https://doi.org/${x.doi}`}>doi:{x.doi}</Link> : ""}
            {x.draf && !MODE_DEMO ? " (draf, belum ditinjau)" : ""}
          </Text>
        ))}

        <Text style={s.h2}>{noBatasan}. Batasan</Text>
        <Text>{h.disclaimer}</Text>
        <Text>Status hijau berarti tidak ditemukan indikasi risiko pada sumber yang tersedia, bukan berarti terbukti aman.</Text>

        <Text style={s.kaki} fixed render={({ pageNumber, totalPages }) => `FormuSense · versi data ${versiData(h.versi_data)} · halaman ${pageNumber} dari ${totalPages}`} />
      </Page>
    </Document>
  );
}
