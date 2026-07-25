// src/components/ResiScanner.jsx
"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, Loader2, Sparkles, AlertTriangle } from "lucide-react";

export default function ResiScanner({ onDataScanned }) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Batas Maksimal 5MB (dalam bytes)
  const MAX_FILE_SIZE = 5 * 1024 * 1024;

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });

  const processImage = async (files) => {
    setLoading(true);
    setErrorMessage("");
    const scannedResults = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Pengecekan ukuran file di Client
      if (file.size > MAX_FILE_SIZE) {
        alert(
          `File "${file.name}" melebihi batas 5MB (${(file.size / (1024 * 1024)).toFixed(2)} MB). Mohon kompres atau pilih file lain.`,
        );
        continue; // Ketinggalan/Lewati file ini
      }

      setProgress(
        `Memproses scan resi ${i + 1} dari ${files.length} via OCR.Space...`,
      );

      try {
        const imageBase64 = await fileToBase64(file);

        const res = await fetch("/api/scan-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64 }),
        });

        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          alert(
            `Server Error (${res.status}): API Route /api/scan-ai tidak merespon JSON.`,
          );
          break;
        }

        const resData = await res.json();
        console.log("OCR Result:", resData);

        if (resData.success && resData.data) {
          scannedResults.push({
            id: Date.now() + i,
            ...resData.data,
            status: "PENDING",
          });
        } else {
          alert(`Gagal memproses ${file.name}: ${resData.message}`);
        }
      } catch (err) {
        console.error("Gagal OCR:", err);
        alert(`Gagal memproses ${file.name}: ${err.message}`);
      }
    }

    setLoading(false);
    setProgress("");

    if (scannedResults.length > 0) {
      onDataScanned(scannedResults);
    }
  };

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    // Tangani file yang ditolak oleh dropzone (misal ukuran > 5MB)
    if (rejectedFiles && rejectedFiles.length > 0) {
      const oversizedFiles = rejectedFiles.filter(
        (r) => r.file.size > MAX_FILE_SIZE,
      );
      if (oversizedFiles.length > 0) {
        setErrorMessage(`Beberapa file ditolak karena ukurannya melebihi 5MB.`);
      }
    }

    if (acceptedFiles?.length > 0) {
      processImage(acceptedFiles);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp"] },
    maxSize: MAX_FILE_SIZE, // Set max size dropzone
  });

  return (
    <div className="w-full max-w-5xl mx-auto p-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          isDragActive
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400 bg-white"
        }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center gap-3">
          <UploadCloud className="w-12 h-12 text-blue-600" />
          {isDragActive ? (
            <p className="text-lg font-semibold text-blue-600">
              Lepaskan file resi di sini...
            </p>
          ) : (
            <div>
              <p className="text-lg font-medium text-gray-700">
                Tarik & Taruh (Drag & Drop) foto resi di sini, atau{" "}
                <span className="text-blue-600 underline">
                  klik untuk memilih
                </span>
              </p>
              <p className="text-sm text-gray-500 mt-1 flex items-center justify-center gap-1">
                <Sparkles className="w-4 h-4 text-amber-500" /> Maksimal ukuran
                per file:{" "}
                <span className="font-semibold text-gray-700">5 MB</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMessage}</span>
        </div>
      )}

      {loading && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3 text-blue-700">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span className="font-medium">{progress}</span>
        </div>
      )}
    </div>
  );
}
