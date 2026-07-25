// src/app/api/resi/route.js
import { NextResponse } from "next/server";
import { queryDb } from "@/lib/db-pool";

// GET: Ambil Semua Data Resi
export async function GET() {
  try {
    const resiList = await queryDb(
      "SELECT * FROM resi ORDER BY created_at DESC",
    );

    return NextResponse.json({ success: true, data: resiList });
  } catch (error) {
    console.error("GET /api/resi error:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}

// POST: Simpan Resi Sekaligus (Batch Insert)
export async function POST(request) {
  try {
    const body = await request.json();

    if (!Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Body harus berupa array" },
        { status: 400 },
      );
    }

    let successCount = 0;
    let skipCount = 0;
    const errors = [];

    // Process each resi
    for (const item of body) {
      if (item.noResi) {
        try {
          const sql = `
            INSERT INTO resi (no_resi, penerima, pengirim, telepon, nama_barang, status)
            VALUES ($1, $2, $3, $4, $5, 'PENDING')
            ON CONFLICT (no_resi) DO NOTHING
          `;

          const params = [
            item.noResi,
            item.namaPenerima || "Penerima",
            item.namaPengirim || "Pengirim",
            item.noHp || "-",
            item.namaBarang || "Barang",
          ];

          await queryDb(sql, params);
          successCount++;
        } catch (err) {
          errors.push(`Error insert ${item.noResi}: ${err.message}`);
          skipCount++;
        }
      } else {
        errors.push(`Item ditolak: noResi kosong`);
        skipCount++;
      }
    }

    const message = `${successCount} resi berhasil disimpan`;
    const details =
      skipCount > 0 ? ` (${skipCount} ditolak: ${errors.join("; ")})` : "";

    return NextResponse.json({
      success: successCount > 0,
      message: message + details,
      count: { success: successCount, skipped: skipCount },
    });
  } catch (error) {
    console.error("POST /api/resi error:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}
