// src/lib/parser.js

export function parseResiText(text) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const fullText = text.replace(/\n/g, " ");

  // 1. Ekstraksi Nomor Resi (Mendukung IDS..., JNT..., JP..., SPX..., TKP..., dll)
  const resiRegex =
    /(?:NO\.?\s*RESI|RESI|WAYBILL|SPX|JP|JX|TKP|CGK|JNE|JNT|IDS)?[:\s]*([A-Z0-9]{10,22})/i;
  const resiMatch = fullText.match(resiRegex);

  // 2. Ekstraksi Nomor Telepon (berbagai format: 08xx, +6282xx, 628xx, dll)
  const phoneRegex = /(?:\+62|62|0)8[1-9][0-9]{7,11}/g;
  const phoneMatches = fullText.match(phoneRegex);

  // Jika tidak ketemu, coba format lain (hanya angka 11-13 digit yang dimulai 8)
  let noHp = phoneMatches ? phoneMatches[0] : "";
  if (!noHp) {
    const altPhoneRegex = /\b8[1-9][0-9]{8,11}\b/;
    const altMatch = fullText.match(altPhoneRegex);
    if (altMatch) noHp = altMatch[0];
  }

  let namaPenerima = "";
  let namaPengirim = "";
  let namaBarang = "";

  lines.forEach((line, index) => {
    const lower = line.toLowerCase();

    // Pencarian Penerima / Kepada / Receiver
    if (
      lower.includes("penerima") ||
      lower.includes("kepada") ||
      lower.includes("to:")
    ) {
      const val = line.split(":")[1] || lines[index + 1] || "";
      if (!namaPenerima && val) namaPenerima = val;
    }

    // Pencarian Pengirim / Dari / Sender
    if (
      lower.includes("pengirim") ||
      lower.includes("dari") ||
      lower.includes("from:")
    ) {
      const val = line.split(":")[1] || lines[index + 1] || "";
      if (!namaPengirim && val) namaPengirim = val;
    }

    // Pencarian Barang / Isi Paket / Content / Item
    if (
      lower.includes("barang") ||
      lower.includes("isi") ||
      lower.includes("paket") ||
      lower.includes("item")
    ) {
      const val = line.split(":")[1] || lines[index + 1] || "";
      if (!namaBarang && val) namaBarang = val;
    }
  });

  return {
    noResi: resiMatch ? resiMatch[1] : "",
    namaPenerima:
      namaPenerima.replace(/[^a-zA-Z0-9\s]/g, "").trim() || "Tidak terdeteksi",
    namaPengirim:
      namaPengirim.replace(/[^a-zA-Z0-9\s]/g, "").trim() || "Tidak terdeteksi",
    noHp: noHp,
    namaBarang:
      namaBarang.replace(/[^a-zA-Z0-9\s]/g, "").trim() || "Tidak terdeteksi",
  };
}
