import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/status', (_req, res) => {
  res.json({ configured: Boolean(process.env.GEMINI_API_KEY), model: MODEL });
});

app.post('/api/chat', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'API key belum dipasang. Isi GEMINI_API_KEY di file .env lalu jalankan ulang server.' });
    const { messages = [], useSearch = true } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) return res.status(400).json({ error: 'Pesan masih kosong.' });
    const contents = messages.slice(-20).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '').slice(0, 12000) }]
    })).filter((m) => m.parts[0].text.trim());
    if (!contents.length || contents.at(-1).role !== 'user') return res.status(400).json({ error: 'Pesan terakhir harus dari pengguna.' });

    const payload = {
      system_instruction: { parts: [{ text: `Kamu adalah AMBA AI, asisten yang membantu, teliti, dan komunikatif. Jawab dalam bahasa yang digunakan pengguna; utamakan bahasa Indonesia yang alami. Pahami konteks percakapan. Untuk pertanyaan tentang fakta umum, jelaskan dengan jelas. Untuk informasi yang berubah, berita terbaru, tokoh/jabatan saat ini, harga, jadwal, atau pertanyaan yang membutuhkan verifikasi, gunakan Google Search grounding bila tersedia. Jangan mengarang fakta, kutipan, atau sumber. Jika bukti tidak cukup, katakan terus terang. Bedakan fakta, perkiraan, dan opini. Sertakan sumber web yang benar-benar dipakai bila tersedia. Jangan mengaku sudah mencari web jika tidak menggunakan pencarian.` }] },
      contents,
      generationConfig: { temperature: 0.6, maxOutputTokens: 1800 }
    };
    if (useSearch) payload.tools = [{ google_search: {} }];

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || `Gemini API error (${response.status})`;
      return res.status(response.status).json({ error: message });
    }
    const candidate = data.candidates?.[0];
    const answer = (candidate?.content?.parts || []).map(p => p.text || '').join('\n').trim();
    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const sources = chunks.map((chunk) => {
      const web = chunk.web;
      return web?.uri ? { title: web.title || web.uri, url: web.uri } : null;
    }).filter(Boolean);
    const uniqueSources = [...new Map(sources.map(s => [s.url, s])).values()];
    if (!answer) return res.status(502).json({ error: 'AI tidak mengembalikan jawaban. Coba kirim ulang.' });
    res.json({ answer, sources: uniqueSources, searched: uniqueSources.length > 0, model: MODEL });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ada masalah saat menghubungi AI. Periksa koneksi internet dan coba lagi.' });
  }
});



// Video generation: CogVideoX-Flash (asynchronous API)
app.get('/api/video/status', (_req, res) => {
  res.json({ configured: Boolean(process.env.ZHIPU_API_KEY) });
});

app.post('/api/video', async (req, res) => {
  try {
    const apiKey = process.env.ZHIPU_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'API video belum dipasang. Tambahkan ZHIPU_API_KEY di pengaturan environment server.' });
    const { prompt = '', imageData = '' } = req.body || {};
    if (!String(prompt).trim() && !imageData) return res.status(400).json({ error: 'Isi deskripsi video atau unggah foto.' });
    if (String(prompt).length > 512) return res.status(400).json({ error: 'Deskripsi maksimal 512 karakter.' });
    if (imageData && !/^data:image\/(png|jpe?g|webp);base64,/i.test(imageData)) return res.status(400).json({ error: 'Format foto harus PNG, JPG, atau WebP.' });
    if (imageData && imageData.length > 7_000_000) return res.status(413).json({ error: 'Ukuran foto terlalu besar. Gunakan foto di bawah 5 MB.' });

    const payload = { model: 'cogvideox-flash', prompt: String(prompt).trim() || 'Animate this image naturally', size: '1280x720', fps: 30 };
    if (imageData) payload.image_url = imageData;
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/videos/generations', {
      method: 'POST', headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.message || data?.error?.message || 'Penyedia video menolak permintaan.' });
    if (!data.id) return res.status(502).json({ error: 'Penyedia video tidak mengembalikan ID tugas.' });
    res.json({ id: data.id, status: data.task_status || 'PROCESSING' });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Gagal menghubungi layanan video. Coba lagi nanti.' });
  }
});

app.get('/api/video/:id', async (req, res) => {
  try {
    const apiKey = process.env.ZHIPU_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'API video belum dipasang.' });
    if (!/^[A-Za-z0-9_-]{5,100}$/.test(req.params.id)) return res.status(400).json({ error: 'ID tugas tidak valid.' });
    const response = await fetch(`https://open.bigmodel.cn/api/paas/v4/async-result/${encodeURIComponent(req.params.id)}`, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data?.message || 'Gagal memeriksa status video.' });
    const video = data.video_result?.[0];
    res.json({ status: data.task_status || 'PROCESSING', videoUrl: video?.url || null, coverUrl: video?.cover_image_url || null, error: data.error || data.message || null });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Gagal memeriksa status video.' });
  }
});

app.listen(PORT, () => console.log(`AMBA AI berjalan di http://localhost:${PORT}`));
