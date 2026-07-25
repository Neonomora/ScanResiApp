// src/lib/db-pool.js
// Production-ready database abstraction layer
// Supports both SQLite (dev) and PostgreSQL (production)

import Database from "better-sqlite3";
import pkg from "pg";
const { Pool } = pkg;

let db = null;
let pool = null;
const USE_POSTGRES = process.env.DATABASE_URL ? true : false;

// Initialize Database Connection
async function initDb() {
  if (USE_POSTGRES) {
    // PostgreSQL Connection Pool
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on("error", (err) => {
      console.error("Unexpected error on idle client", err);
    });

    // Create table if not exists
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS resi (
          id SERIAL PRIMARY KEY,
          no_resi TEXT NOT NULL,
          penerima TEXT,
          pengirim TEXT,
          telepon TEXT,
          nama_barang TEXT,
          status TEXT DEFAULT 'PENDING',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_resi_status ON resi(status);
        CREATE INDEX IF NOT EXISTS idx_resi_created ON resi(created_at DESC);
      `);
      console.log("✓ PostgreSQL tables initialized");
    } catch (err) {
      console.error("Error creating PostgreSQL tables:", err);
    }
  } else {
    // SQLite Connection (Development)
    db = new Database(process.env.SQLITE_PATH || "resi.db");
    db.pragma("journal_mode = WAL");

    db.exec(`
      CREATE TABLE IF NOT EXISTS resi (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        no_resi TEXT NOT NULL,
        penerima TEXT,
        pengirim TEXT,
        telepon TEXT,
        nama_barang TEXT,
        status TEXT DEFAULT 'PENDING',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("✓ SQLite database initialized");
  }
}

export async function getDb() {
  if (!db && !pool) {
    await initDb();
  }
  return { db, pool, isPostgres: USE_POSTGRES };
}

// Generic query function
export async function queryDb(sql, params = []) {
  const { db: sqliteDb, pool: pgPool, isPostgres } = await getDb();

  if (isPostgres) {
    const result = await pgPool.query(sql, params);
    return result.rows;
  } else {
    const stmt = sqliteDb.prepare(sql);
    if (params.length > 0) {
      return stmt.all(...params);
    }
    return stmt.all();
  }
}

// Insert function
export async function insertDb(sql, params) {
  const { db: sqliteDb, pool: pgPool, isPostgres } = await getDb();

  if (isPostgres) {
    const result = await pgPool.query(sql, params);
    return result.rows[0];
  } else {
    const stmt = sqliteDb.prepare(sql);
    const info = stmt.run(...params);
    return { id: info.lastInsertRowid };
  }
}

// Batch insert function
export async function batchInsertDb(sql, dataList) {
  const { db: sqliteDb, pool: pgPool, isPostgres } = await getDb();

  if (isPostgres) {
    let successCount = 0;
    for (const data of dataList) {
      try {
        await pgPool.query(sql, data);
        successCount++;
      } catch (err) {
        console.error("Batch insert error:", err);
      }
    }
    return { success: successCount };
  } else {
    const stmt = sqliteDb.prepare(sql);
    const insertMany = sqliteDb.transaction((items) => {
      for (const item of items) {
        stmt.run(...item);
      }
    });
    insertMany(dataList);
    return { success: dataList.length };
  }
}

// Update function
export async function updateDb(sql, params) {
  const { db: sqliteDb, pool: pgPool, isPostgres } = await getDb();

  if (isPostgres) {
    await pgPool.query(sql, params);
  } else {
    const stmt = sqliteDb.prepare(sql);
    stmt.run(...params);
  }
}

export default { getDb, queryDb, insertDb, batchInsertDb, updateDb };
