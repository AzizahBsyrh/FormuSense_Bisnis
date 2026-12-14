import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Rekaman, Status } from "@/lib/tipe";
import { labelSediaan } from "@/lib/tipe";
import { bobotPerBatch, bobotPerSatuan, fmtBobot, infoSatuan, teksUkuran } from "@/lib/satuan";

const WARNA: Record<Status, { bg: string; fg: string }> = {
  merah: { bg: "#B3261E", fg: "#FFFFFF" },
  kuning: { bg: "#F2C94C", fg: "#3A2A00" },
  hijau: { bg: "#2E7D4F", fg: "#FFFFFF" },
  abu: { bg: "#C9CED6", fg: "#2B3036" },
};
const LABEL: Record<Status, string> = { merah: "Merah", kuning: "Kuning", hijau: "Hijau", abu: "Abu-abu" };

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
  const perhatian = h.pasangan.filter((p) => p.status !== "hijau");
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
          {labelSediaan(rek.bentuk_sediaan)} · versi data {h.versi_data}
          {h.mode_draf ? " · mode draf (termasuk entri belum ditinjau)" : ""}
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
          {bobotMg ? <Text style={{ width: 70, textAlign: "right" }}>mg/{satuan}</Text> : null}
          {bobotMg && jumlahBatch ? <Text style={{ width: 70, textAlign: "right" }}>Per batch</Text> : null}
        </View>
        {h.item.map((it, i) => (
          <View key={i} style={[s.baris, s.sel]}>
            <Text style={{ flex: 1 }}>
              {it.nama}
              {it.dikenali ? "" : " (belum dikenali)"}
            </Text>
            <Text style={{ width: 90, color: "#556274" }}>{it.jenis === "zat_aktif" ? "Zat aktif" : it.kategori ?? "-"}</Text>
            <Text style={{ width: 50, textAlign: "right" }}>{it.persen == null ? "-" : `${it.persen.toLocaleString("id-ID")}%`}</Text>
            {bobotMg ? (
              <Text style={{ width: 70, textAlign: "right" }}>{it.persen == null ? "-" : fmtBobot(bobotPerSatuan(it.persen, bobotMg)!)}</Text>
            ) : null}
            {bobotMg && jumlahBatch ? (
              <Text style={{ width: 70, textAlign: "right" }}>{it.persen == null ? "-" : fmtBobot(bobotPerBatch(it.persen, bobotMg, jumlahBatch)!)}</Text>
            ) : null}
          </View>
        ))}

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

        <Text style={s.h2}>4. Matriks lengkap</Text>
        {h.pasangan.map((p, i) => (
          <View key={i} style={[s.baris, s.sel]} wrap={false}>
            <Lencana st={p.status} />
            <Text style={{ flex: 1 }}>
              {p.a} × {p.b}
            </Text>
            <Text style={{ width: 150, color: "#556274" }}>{p.asal_label}</Text>
          </View>
        ))}

        <Text style={s.h2}>5. Sumber</Text>
        {sumber.size === 0 && <Text>Tidak ada sumber langsung yang dirujuk.</Text>}
        {[...sumber.values()].map((x, i) => (
          <Text key={i} style={{ marginBottom: 3 }}>
            [{i + 1}] {x.rujukan}
            {x.doi ? " " : ""}
            {x.doi ? <Link src={`https://doi.org/${x.doi}`}>doi:{x.doi}</Link> : ""}
            {x.draf ? " (draf, belum ditinjau)" : ""}
          </Text>
        ))}

        <Text style={s.h2}>6. Batasan</Text>
        <Text>{h.disclaimer}</Text>
        <Text>Status hijau berarti tidak ditemukan indikasi risiko pada sumber yang tersedia, bukan berarti terbukti aman.</Text>

        <Text style={s.kaki} fixed render={({ pageNumber, totalPages }) => `FormuSense · versi data ${h.versi_data} · halaman ${pageNumber} dari ${totalPages}`} />
      </Page>
    </Document>
  );
}
