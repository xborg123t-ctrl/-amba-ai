# AMBA AI

Website chat AI responsif dengan backend Node.js + Express dan Gemini API. Pencarian web memakai fitur Google Search grounding dari Gemini API.

## Yang dibutuhkan
- Node.js 18 atau lebih baru
- API key Gemini dari https://aistudio.google.com/app/apikey
- Koneksi internet

## Menjalankan di komputer
1. Ekstrak folder proyek.
2. Buka terminal di folder `amba-ai`.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`.
5. Isi `GEMINI_API_KEY` di `.env` dengan API key milikmu.
6. Jalankan `npm start`.
7. Buka `http://localhost:3000` di browser.

## Keamanan
API key hanya dibaca backend dari `.env`, tidak dikirim ke browser. Jangan unggah file `.env` ke GitHub atau membagikannya. Untuk deployment publik, tambahkan autentikasi, pembatasan request/rate limit, dan pengelolaan biaya API.

## Catatan fitur
- AI chat menggunakan Gemini API sungguhan.
- Pencarian internet menggunakan Google Search grounding yang tersedia pada model/API Gemini yang dipilih. Sumber ditampilkan jika metadata grounding dikembalikan API.
- Riwayat chat disimpan di localStorage browser perangkat yang dipakai.
- Aplikasi memerlukan API key sendiri; tanpa itu backend akan menampilkan instruksi konfigurasi, bukan jawaban demo.


## Video AI
Aplikasi menyediakan Text-to-Video dan Image-to-Video menggunakan API CogVideoX-Flash dari BigModel/Zhipu. Tambahkan `ZHIPU_API_KEY` sebagai environment variable server. API video berjalan secara asinkron; aplikasi memeriksa status tugas sampai selesai. Kuota, batas pemakaian, dan ketersediaan gratis mengikuti akun dan kebijakan BigModel. Jangan pernah menaruh API key di file frontend atau mengunggah `.env` ke GitHub.

## Deploy di Render
- New > Web Service, hubungkan repository GitHub.
- Runtime: Node; Build Command: `npm install`; Start Command: `npm start`.
- Tambahkan environment variables `GEMINI_API_KEY` dan `ZHIPU_API_KEY` pada pengaturan service.
- Deploy.
