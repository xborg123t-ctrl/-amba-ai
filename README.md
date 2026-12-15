# AMBA AI

Website chat AI responsif dengan backend Node.js + Express dan Gemini API. Pencarian web memakai fitur Google Search grounding dari Gemini API.

## Yang dibutuhkan
- Node.js 18 atau lebih baru
- API key Gemini dari https://aistudio.google.com/app/apikey
- API key Zhipu AI dari https://open.bigmodel.cn/ (opsional, untuk fitur video)
- Koneksi internet

## Menjalankan di komputer
1. Ekstrak folder proyek.
2. Buka terminal di folder `amba-ai`.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`.
5. Isi `GEMINI_API_KEY` di `.env` dengan API key milikmu.
6. (Opsional) Isi `ZHIPU_API_KEY` untuk mengaktifkan Pembuat Video AI.
7. Jalankan `npm start`.
8. Buka `http://localhost:3000` di browser.

## Keamanan
API key hanya dibaca backend dari `.env`, tidak dikirim ke browser. Jangan unggah file `.env` ke GitHub atau membagikannya. Untuk deployment publik, tambahkan autentikasi, pembatasan request/rate limit, dan pengelolaan biaya API.

## Catatan fitur
- AI chat menggunakan Gemini API sungguhan.
- Pencarian internet menggunakan Google Search grounding yang tersedia pada model/API Gemini yang dipilih. Sumber ditampilkan jika metadata grounding dikembalikan API.
- Riwayat chat disimpan di localStorage browser perangkat yang dipakai.
- Aplikasi memerlukan API key sendiri; tanpa itu backend akan menampilkan instruksi konfigurasi, bukan jawaban demo.


## Pembuat Video AI
- Buka menu **Pembuat Video AI** di sidebar.
- Pilih **Teks ke Video** atau **Foto ke Video**, tulis prompt, lalu buat video.
- Fitur memakai model CogVideoX-Flash dari Zhipu AI melalui backend. API key disimpan di environment server, bukan browser.
- Ketersediaan gratis, kuota, batasan model, dan waktu antre mengikuti akun serta kebijakan penyedia; tidak dijamin tanpa batas.
