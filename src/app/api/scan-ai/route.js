// src/app/api/scan-ai/route.js
import { NextResponse } from 'next/server';
import { parseResiText } from '@/lib/parser';

export async function POST(request) {
  try {
    const body = await request.json();
    const { imageBase64 } = body;

    const apiKey = process.env.OCR_SPACE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: 'OCR_SPACE_API_KEY belum dipasang di .env.local' },
        { status: 400 }
      );
    }

    if (!imageBase64) {
      return NextResponse.json(
        { success: false, message: 'Data gambar tidak ditemukan' },
        { status: 400 }
      );
    }

    // Perkiraan ukuran file dari Base64 string (~1.37 kali ukuran file asli)
    const approxSizeBytes = (imageBase64.length * 3) / 4;
    const MAX_ALLOWED_BYTES = 5 * 1024 * 1024; // 5MB

    if (approxSizeBytes > MAX_ALLOWED_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Ukuran file gambar melebihi batas maksimum 5MB.' },
        { status: 400 }
      );
    }

    const formData = new URLSearchParams();
    formData.append('apikey', apiKey);
    formData.append('base64Image', imageBase64);
    formData.append('language', 'eng');
    formData.append('isOverlayRequired', 'false');
    formData.append('OCREngine', '2'); 
    formData.append('scale', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    let response;
    try {
      response = await fetch('https://api.ocr.space/parse/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
        signal: controller.signal
      });
    } catch (err) {
      response = await fetch('https://api2.ocr.space/parse/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const result = await response.json();

    if (result.IsErroredOnProcessing) {
      const errMsg = result.ErrorMessage?.[0] || 'Gagal memproses gambar pada OCR.Space';
      return NextResponse.json({ success: false, message: errMsg }, { status: 422 });
    }

    const rawText = result.ParsedResults?.[0]?.ParsedText || '';
    const parsedData = parseResiText(rawText);

    return NextResponse.json({ success: true, data: parsedData, rawText });
  } catch (error) {
    console.error("API OCR Error:", error);
    
    let message = error.message || 'Internal Server Error';
    if (error.name === 'AbortError') {
      message = 'Koneksi ke OCR.Space Timeout (30 Detik). Coba kompres gambar Anda.';
    }

    return NextResponse.json(
      { success: false, message },
      { status: 500 }
    );
  }
}