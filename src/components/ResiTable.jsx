// src/components/ResiTable.jsx
'use client';

import { useState } from 'react';
import { Send, Loader2, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

export default function ResiTable({ resiList, onRefresh }) {
  const [loadingId, setLoadingId] = useState(null); // ID resi yang sedang dikirim WA-nya
  const [batchLoading, setBatchLoading] = useState(false);

  // 1. Fungsi Kirim WA per Individu
  const handleSendWA = async (resiId) => {
    setLoadingId(resiId);
    try {
      const res = await fetch('/api/send-wa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resiId })
      });

      const data = await res.json();

      if (data.success) {
        alert('Pesan WhatsApp berhasil dikirim!');
        if (onRefresh) onRefresh(); // Refresh data di UI
      } else {
        alert(`Gagal mengirim WA: ${data.message}`);
      }
    } catch (err) {
      console.error("Error sending WA:", err);
      alert('Terjadi kesalahan jaringan.');
    } finally {
      setLoadingId(null);
    }
  };

  // 2. Fungsi Kirim WA Massal (Semua status PENDING)
  const handleSendBatchWA = async () => {
    const pendingItems = resiList.filter(item => item.status === 'PENDING');
    
    if (pendingItems.length === 0) {
      alert('Tidak ada resi pending yang perlu dikirim WA.');
      return;
    }

    if (!confirm(`Kirim pesan WA konfirmasi ke ${pendingItems.length} penerima?`)) return;

    setBatchLoading(true);
    for (const item of pendingItems) {
      try {
        await fetch('/api/send-wa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resiId: item.id })
        });
      } catch (err) {
        console.error(`Gagal kirim ke ID ${item.id}:`, err);
      }
    }
    setBatchLoading(false);
    alert('Pengiriman WhatsApp massal selesai!');
    if (onRefresh) onRefresh();
  };

  // Render Badge Status Berwarna
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-gray-700 bg-gray-100 rounded-full">
            <Clock className="w-3 h-3 text-gray-500" /> Belum Dikirim WA
          </span>
        );
      case 'WAITING_CONFIRMATION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-amber-800 bg-amber-100 rounded-full">
            <Loader2 className="w-3 h-3 animate-spin text-amber-600" /> Menunggu Balasan
          </span>
        );
      case 'DIKIRIM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-green-800 bg-green-100 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-green-600" /> Siap Dikirim (Setuju)
          </span>
        );
      case 'PERTIMBANGAN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-800 bg-red-100 rounded-full">
            <AlertCircle className="w-3 h-3 text-red-600" /> Pertimbangan (Ditolak)
          </span>
        );
      default:
        return <span className="px-2.5 py-1 text-xs bg-gray-100 rounded-full">{status}</span>;
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header Tabel & Tombol Kirim Massal */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Daftar Scan Resi</h2>
          <p className="text-xs text-gray-500">Kelola dan kirim konfirmasi pesan WhatsApp ke pembeli</p>
        </div>

        <button
          onClick={handleSendBatchWA}
          disabled={batchLoading}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-50"
        >
          {batchLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          Kirim WA Ke Semua (Pending)
        </button>
      </div>

      {/* Tabel Data Resi */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="bg-gray-100 text-gray-700 font-semibold uppercase text-xs">
            <tr>
              <th className="p-3">No. Resi</th>
              <th className="p-3">Penerima & HP</th>
              <th className="p-3">Pengirim</th>
              <th className="p-3">Nama Barang</th>
              <th className="p-3">Status Balasan</th>
              <th className="p-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {resiList.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-6 text-center text-gray-400">
                  Belum ada data resi. Silakan upload/scan foto resi terlebih dahulu.
                </td>
              </tr>
            ) : (
              resiList.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-3 font-mono font-medium text-gray-900">{item.no_resi || '-'}</td>
                  <td className="p-3">
                    <div className="font-semibold text-gray-800">{item.penerima || '-'}</div>
                    <div className="text-xs text-gray-500">{item.telepon || '-'}</div>
                  </td>
                  <td className="p-3">{item.pengirim || '-'}</td>
                  <td className="p-3">{item.nama_barang || '-'}</td>
                  <td className="p-3">{renderStatusBadge(item.status)}</td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => handleSendWA(item.id)}
                      disabled={loadingId === item.id || item.status === 'DIKIRIM'}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 mx-auto transition-all ${
                        item.status === 'DIKIRIM'
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                      }`}
                    >
                      {loadingId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {item.status === 'PENDING' ? 'Kirim WA' : 'Kirim Ulang'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}