// src/app/api/send-wa/route.js
import { NextResponse } from "next/server";
import { queryDb, updateDb } from "@/lib/db-pool";

export async function POST(request) {
  try {
    const { resiId } = await request.json();

    if (!resiId) {
      return NextResponse.json(
        { success: false, message: "ID Resi harus diisi" },
        { status: 400 },
      );
    }

    // Ambil data resi dari database
    const resiList = await queryDb("SELECT * FROM resi WHERE id = $1", [
      resiId,
    ]);
    const resi = resiList[0];

    if (!resi) {
      return NextResponse.json(
        { success: false, message: "Data resi tidak ditemukan" },
        { status: 404 },
      );
    }

    const apiKey = process.env.WA_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "WA_API_KEY belum dikonfigurasi di .env.local",
        },
        { status: 500 },
      );
    }

    // Format Pesan Konfirmasi ke Pembeli
    const message =
      `Halo Kak *${resi.penerima}*,\n\n` +
      `Pesanan Anda dengan rincian berikut sedang disiapkan:\n` +
      `📦 *Barang:* ${resi.nama_barang}\n` +
      `🧾 *No. Resi:* ${resi.no_resi}\n` +
      `👤 *Pengirim:* ${resi.pengirim}\n\n` +
      `Mohon konfirmasi pesanan Anda dengan membalas pesan ini:\n` +
      `Ketik *YA* jika pesanan sudah benar dan siap dikirim.\n` +
      `Ketik *TIDAK* jika ada perubahan / pembatalan.\n\n` +
      `Terima kasih!`;

    // Kirim request ke WA Gateway (Fonnte API)
    const waResponse = await fetch(
      process.env.WA_API_URL || "https://api.fonnte.com/send",
      {
        method: "POST",
        headers: {
          Authorization: apiKey,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          target: resi.telepon,
          message: message,
        }),
      },
    );

    const waResult = await waResponse.json();

    // Update status di database menjadi 'WAITING_CONFIRMATION'
    await updateDb(
      "UPDATE resi SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
      ["WAITING_CONFIRMATION", resiId],
    );

    return NextResponse.json({
      success: true,
      message: "Pesan konfirmasi WA berhasil dikirim!",
      waResult,
    });
  } catch (error) {
    console.error("Gagal mengirim WA:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Gagal mengirim pesan WhatsApp",
      },
      { status: 500 },
    );
  }
}
