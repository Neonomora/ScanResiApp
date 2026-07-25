"use client";

import { useState, useEffect } from "react";
import ResiScanner from "@/components/ResiScanner";
import ResiTable from "@/components/ResiTable";

export default function Home() {
  const [resiList, setResiList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. Fungsi Fetch/Load Data Resi dari Database
  const fetchResiData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/resi");
      const data = await res.json();
      if (data.success) {
        setResiList(data.data);
      } else {
        setError(data.message || "Gagal memuat data resi.");
      }
    } catch (err) {
      console.error("Gagal memuat data resi:", err);
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  // 1b. Fungsi Simpan Data Resi Hasil Scan
  const handleSaveScannedData = async (scannedResults) => {
    try {
      console.log("Mengirim data ke server:", scannedResults);
      const res = await fetch("/api/resi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scannedResults),
      });
      const data = await res.json();
      console.log("Response dari server:", data);

      if (data.success) {
        alert(`✅ ${data.message}`);
        // Refresh data setelah berhasil menyimpan
        await fetchResiData();
      } else {
        alert(`❌ ${data.message || "Gagal menyimpan data resi."}`);
      }
    } catch (err) {
      console.error("Gagal menyimpan data resi:", err);
      alert(`❌ Gagal menyimpan data ke server: ${err.message}`);
    }
  };

  // 2. Fetch Data saat Halaman Pertama Kali Dibuat
  useEffect(() => {
    fetchResiData();
  }, []);

  return (
    <main className="min-h-screen bg-gray-100 p-4 md:p-8">
      {/* Container Utama */}
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Dashboard */}
        <header className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h1 className="text-2xl font-bold text-gray-800">
            Dashboard Seller - System Scan Resi & Konfirmasi WA
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Unggah atau scan foto resi pengiriman, lalu kirimkan pesan
            konfirmasi otomatis ke WhatsApp pembeli.
          </p>
        </header>

        {/* 1. Komponen Upload & Scan Resi */}
        <section>
          <ResiScanner onDataScanned={handleSaveScannedData} />
        </section>

        {/* 2. Komponen Tabel Resi & Tombol Kirim WA */}
        <section>
          {loading ? (
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 text-center text-gray-500">
              Memuat data resi...
            </div>
          ) : error ? (
            <div className="bg-red-50 text-red-600 p-6 rounded-xl border border-red-200 text-center">
              <p>{error}</p>
              <button
                onClick={fetchResiData}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <ResiTable resiList={resiList} onRefresh={fetchResiData} />
          )}
        </section>
      </div>
    </main>
  );
}
