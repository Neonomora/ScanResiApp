// src/lib/db.js
import Database from 'better-sqlite3';

const db = new Database('resi.db');

// Inisialisasi tabel jika belum ada
db.exec(`
  CREATE TABLE IF NOT EXISTS resi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no_resi TEXT,
    penerima TEXT,
    pengirim TEXT,
    telepon TEXT,
    nama_barang TEXT,
    status TEXT DEFAULT 'PENDING',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

export function getDb() {
  return db;
}

// Tambahkan baris ini di bagian paling bawah:
export default db;