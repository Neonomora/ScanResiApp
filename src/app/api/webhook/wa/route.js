// src/app/api/webhook/wa/route.js
import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request) {
  try {
    const body = await request.json();

    // Parameter pesan dari Fonnte (sender: nomor pengirim, message: isi balasan)
    const { sender, message } = body;

    if (!sender || !message) {
      return NextResponse.json({ success: false, message: 'Payload tidak valid' }, { status: 400 });
    }

    // Bersihkan nomor HP pengirim agar cocok dengan format database (misal: 0812 -> 62812)
    let cleanSender = sender.replace(/[^0-9]/g, '');
    if (cleanSender.startsWith('0')) {
      cleanSender = '62' + cleanSender.substring(1);
    }

    // Normalisasi isi pesan
    const replyText = message.trim().toUpperCase();

    // Cari resi yang sedang menunggu konfirmasi berdasarkan nomor telepon pembeli
    const resi = db.prepare(`
      SELECT * FROM resi 
      WHERE (telepon = ? OR telepon = ?) AND status = 'WAITING_CONFIRMATION'
      ORDER BY created_at DESC LIMIT 1
    `).get(sender, cleanSender);

    if (!resi) {
      return NextResponse.json({ success: true, message: 'Tidak ada pesanan pending yang cocok' });
    }

    // Tentukan status baru berdasarkan balasan
    if (replyText.includes('YA') || replyText === 'Y') {
      // Jika "Ya" -> barang akan dikirim
      db.prepare("UPDATE resi SET status = 'DIKIRIM' WHERE id = ?").run(resi.id);
    } else if (replyText.includes('TIDAK') || replyText === 'T') {
      // Jika "Tidak" -> masuk notifikasi pertimbangan/dikaji ulang
      db.prepare("UPDATE resi SET status = 'PERTIMBANGAN' WHERE id = ?").run(resi.id);
    }

    return NextResponse.json({ success: true, message: 'Status resi berhasil diperbarui' });

  } catch (error) {
    console.error("Webhook WA Error:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}