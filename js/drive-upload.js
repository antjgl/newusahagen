/**
 * Usaha GEN Z — Google Drive Evidence Uploader (Client Module)
 * Compresses images from gallery or clipboard paste and uploads to a Google Apps Script Web App.
 */
(function (global) {
  'use strict';

  const MAX_DIMENSION = 1600;
  const JPEG_QUALITY = 0.82;
  const TIMEOUT_MS = 30000;

  function compressImageToJpegBase64(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//i.test(file.type || '')) {
        return reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Gambar tidak valid atau rusak.'));
        img.onload = () => {
          let w = img.naturalWidth || img.width || 800;
          let h = img.naturalHeight || img.height || 800;
          if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
            const scale = MAX_DIMENSION / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
          const base64 = dataUrl.split(',')[1] || '';
          resolve({
            dataBase64: base64,
            mimeType: 'image/jpeg',
            width: w,
            height: h
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function postJson(scriptUrl, payload) {
    const cleanUrl = String(scriptUrl || '').trim();
    if (!cleanUrl || !/^https:\/\/script\.google\.com\//i.test(cleanUrl)) {
      throw new Error('URL Google Apps Script belum valid (harus berawalan https://script.google.com/).');
    }
    if (global.navigator && global.navigator.onLine === false) {
      throw new Error('Perangkat sedang offline. Sambungkan internet untuk upload bukti ke Google Drive.');
    }
    const hasAbort = typeof AbortController === 'function';
    const controller = hasAbort ? new AbortController() : null;
    const timer = hasAbort ? global.setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
    try {
      // text/plain avoids CORS preflight issues on Google Apps Script Web Apps
      const res = await fetch(cleanUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch (_) {
        throw new Error('Respons Apps Script bukan JSON valid. Pastikan deploy Web App dengan akses "Anyone".');
      }
      if (!json || !json.success) {
        throw new Error((json && json.message) ? json.message : 'Upload ke Google Drive gagal.');
      }
      return json;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Upload Google Drive timeout (30 detik). Coba ulangi saat sinyal lebih stabil.');
      }
      throw err;
    } finally {
      if (timer) global.clearTimeout(timer);
    }
  }

  async function ping(scriptUrl, token) {
    return postJson(scriptUrl, {
      action: 'ping',
      token: String(token || '').trim()
    });
  }

  async function uploadImageFile(file, scriptUrl, token, labelName) {
    const compressed = await compressImageToJpegBase64(file);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const prefix = String(labelName || 'bukti').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'bukti';
    return postJson(scriptUrl, {
      action: 'upload',
      token: String(token || '').trim(),
      filename: `${prefix}-${stamp}.jpg`,
      mimeType: compressed.mimeType,
      dataBase64: compressed.dataBase64
    });
  }

  global.GZDriveUpload = Object.freeze({
    compressImageToJpegBase64,
    ping,
    uploadImageFile
  });
})(window);
