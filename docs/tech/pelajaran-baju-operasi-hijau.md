# Pelajaran dari "Baju Operasi Hijau" (v1 2026-11-30, v2 2026-12-01)

Video sejarah 90,5 detik tentang dr. Harry Sherman (1914), yang mengecat ruang operasinya hijau bayam. Catatan ini
merangkum semua yang dipakai dan dipelajari saat membuatnya: dari studi frame demi frame video referensi, catatan user
di v1, dan pemeriksaan frame demi frame sebelum mengirim v2.

## Peta file
- **Film 3D:** `src/videos/hijau/Film.tsx` (komposisi `HijauFilm` / `HijauFilmBlur`, 24 adegan).
  - Set: `rs.ts` (Ruang 1914, Lorong, Ruang modern).
  - Model: `models.ts`. Tokoh: `cast.ts`.
- **Lapisan 2D:** `Final.tsx` (komposisi `HijauFinal`). Berisi caption, papan nama, meteran, bercak hijau, layar merah,
  hitungan tahun, dan loop.
- **Naskah dan waktu kata:** `src/videos/hijau/naskah.txt`, `src/videos/hijau/words.json` (dari `audio/align_words.py`).
- **Suara:** `audio/hijau_audio.py` (SFX), `audio/hijau_music.py` (musik), `audio/hijau_final_mix.py` (mix).
- **Kredit:** `public/hijau/CREDITS.md`. Judul dan deskripsi: `docs/scripts/baju-operasi-hijau-youtube.md`.
- **Studi referensi:** `docs/style-references/frame-by-frame-ly8IwD1fj-M.md`.
- **Tidak di git (dibuat ulang lewat pipeline):**
  - suara asli user `public/hijau/voice/`;
  - render `public/hijau/render/`;
  - semua isi `out/`.

## 1. Dari studi frame demi frame referensi
Referensi rumah sakit (ly8IwD1fj-M) dibaca setiap 2 frame. Referensi mengecat (HxqtHI62otM) dibaca sekilas setiap 6
frame. Yang dipakai:
- **Warna pindah bersama tempat.**
  - Ruang operasi dingin: putih dan teal.
  - Lorong hangat: krem, oranye, terazo, lis kayu.
  - Setiap pindah tempat, suhu warnanya ikut berganti.
- **Desain ruang hijau Sherman** = lantai + dinding bawah 1,5 m hijau bayam, dinding atas tetap krem terang. Persis pola
  lorong di referensi.
- **Cahaya:**
  - Sumber utama dari jendela besar dan lampu sungguhan, dengan bloom besar.
  - Bayangan lembut, debu halus melayang.
  - **Tidak pakai kerucut cahaya palsu** (aturan user).
- **Kamera:**
  - Satu gerakan panjang per shot.
  - Rendah dan miring (dutch) di ruang operasi.
  - Top-down + putar untuk kain hitam.
  - Kamera tidak pernah benar-benar beku.
- **Transisi:**
  - dissolve sekitar 8 frame;
  - kilat putih 1 frame saat silau;
  - akhir video menyambung ke frame 0, jadi bisa diputar berulang (loop).
- **Adegan mengecat:**
  - Warna muncul per sapuan roller.
  - Kaleng "HIJAU BAYAM" diaduk, dilihat dari atas.
  - Setelah ruangan dicat, wajah para dokter terlihat lega.
- **Efek 2D seperlunya:**
  - "?" di atas kepala, bintang silau;
  - meteran "kepekaan mata ke merah" yang turun;
  - bercak hijau afterimage yang digambar di layar.
- **Pintu kamar operasi:**
  - Dua daun dengan jendela bulat.
  - Kedua ruangan benar-benar dibangun di balik pintunya, jadi jendela bulat dan pintu yang terbuka memperlihatkan
    ruangan sungguhan, bukan gambar datar.

## 2. Catatan user di v1, dan perbaikannya
1. **Tulisan papan "RUANG OPERASI 1/2" dan garis di belakang jam berkedip (z-fighting).**
   - Penyebab: papan menempel tepat di permukaan kotaknya, dan dinding samping ruangan di belakang berakhir tepat di
     muka dinding lorong.
   - Aturan: setiap papan, poster, atau stiker harus berjarak ≥ 1–2 cm dari permukaan di belakangnya, dan dinding
     tersembunyi dipendekkan supaya tidak sejajar dengan muka yang terlihat.
   - Cara cek: `scripts/flicker_check.mjs` (lonjakan di frame 128/129 hilang setelah diperbaiki).
2. **Tangan dokter dan meja kosong.**
   - Semua dokter yang sedang mengoperasi harus memegang alat 3D hasil unduhan: pisau bedah, pinset, gunting, klem,
     dan suntikan dari Poly Pizza.
   - Nampan baja berisi alat ada di troli dan meja instrumen. Di atas kain pasien juga ada klem dan gunting.
   - Perawat memegang klem, siap diserahkan ke dokter.

## 3. Alat bedah: yang perlu diketahui
- **Normalisasi model** (`normTool` di `models.ts`):
  - Sumbu terpanjang jadi Y, sumbu menengah jadi X, sumbu tertipis jadi Z.
  - Ujung alat ada di y = 0 (untuk pinset, ujung yang lebar).
  - Model ditaruh di tengah, ukurannya disamakan ke panjang tertentu, lalu diwarnai baja.
- **Model tanpa normal → tokoh jadi kartu PUTIH kosong.**
  - Pinset "Poly by Google" dan salah satu baking tray tidak punya atribut normal.
  - Akibatnya pencahayaannya NaN, dan bloom menyebarkan NaN itu sampai seluruh kartu tokoh putih.
  - Ditemukan dengan mematikan bagian satu per satu.
  - Aturan: selalu `computeVertexNormals()` kalau normal tidak ada.
- **Ukuran:** di dunia kartun, alat dibuat sekitar 1,5x ukuran asli. Ukuran asli terlihat seperti lidi.
- **Warna:** baja agak gelap (#a2aab0, metalness 0,75). Yang terlalu terang berubah jadi garis putih kena bloom.
- **Arah alat di tangan** (`inHand` di `Film.tsx`):
  - Ujung alat di luka; gagang ke arah pemegang, ke samping, dan sedikit ke atas.
  - Sisi pipih alat menghadap kamera.
  - **Jangan mengarah lurus ke atas.** Di close-up, alat seperti itu menusuk wajah.
- **Gagang condong ke sisi pemegang sendiri, menjauhi orang di sebelahnya.**
  - Di v2 pertama, gunting dan klem asisten condong ke arah Sherman, sehingga berdiri di depan wajahnya di setiap
    close-up dan shot dari bawah.
  - Perbaikan (`AS_FIELD` / `AS_LEAN`): asisten bekerja di tepi kiri luka, dan kedua gagangnya condong ke kiri dan
    hampir datar.
- **Wajib dicek:** close-up dan shot dari bawah (low angle). Dari bawah, benda di depan badan naik menutupi wajah.
  Shot lebar biasanya aman.
- **Kalau tetap mengganggu:** sembunyikan alat di shot tertentu saja. Contoh: `F.tools[2].visible = false` dipanggil
  setelah `team1914`.
- **Lisensi:** model Poly Pizza CC-BY wajib dicantumkan di deskripsi YouTube. Daftarnya ada di CREDITS.md dan di file
  YouTube.

## 4. Motion blur dan potongan shot
- `withBlur` merender 4 sampel per frame (shutter di tengah). Pada potongan **di dalam satu adegan**, satu frame bisa
  tercampur 50/50 dari dua shot.
  - Perbaikan: `SceneDef.cuts` di `src/lib/scene.tsx`. Sampel yang jatuh sebelum potongan ditarik ke shot baru.
  - Setiap potongan di dalam adegan **wajib** didaftarkan di `cuts`.
- Pose tokoh diambil per frame utuh (`actAt` membulatkan waktu), jadi gerak patah yang disengaja tidak jadi dobel.
- **Waktu pipeline di Mac M4** (90 detik film):
  1. `node scripts/render.mjs HijauFilmBlur out/hijau/film_blur120.mp4`, sekitar 8 menit.
  2. `node scripts/motion_blur.mjs out/hijau/film_blur120.mp4 out/hijau/film_final.mp4 4 30`, antara 6 dan 30 menit.
  3. Salin hasilnya ke `public/hijau/render/film.mp4`. Perbarui juga `f0.jpg` kalau frame 0 berubah.
  4. `node scripts/render.mjs HijauFinal out/hijau/final_silent.mp4`, sekitar 1,5 menit.
  5. Gabungkan audio dengan ffmpeg: `-map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k`.

## 5. Caption dan lapisan 2D
- Caption 1–2 kata, putih dengan garis tepi gelap tebal. Kata yang sedang diucapkan jadi kuning. Kata warna ("hijau",
  "merah", "biru") memakai warnanya sendiri.
- Tinggi caption diatur per bagian (`CAP_POS` di `Final.tsx`), supaya tidak menutupi dagu atau wajah di close-up.
- Grafik layar dibuat di `Final.tsx`, di atas film yang sudah di-blur, supaya tetap tajam dan tidak ikut tone mapping.
- Layar merah "COBA SENDIRI": penonton bisa mencoba efek afterimage langsung di mata mereka.

## 6. Suara
- Voice ElevenLabs milik user dipercepat 1,10x. Potongan shot jatuh tepat di kata yang memulainya (`words.json`).
- Level, sama dengan film yang sudah disetujui:
  - SFX 8 LU di bawah voice, musik 14 LU di bawah voice;
  - keduanya diredam saat narator bicara;
  - mix akhir sekitar −15,6 LUFS, puncak −1,9 dBTP.
- Musik piano lembut "ala Minecraft" dibuat sendiri dengan kode, tidak menjiplak lagu apa pun. SFX juga sintesis, dan
  tanpa suara tawa.
- Claude tidak bisa mendengar: level diukur, lalu user diminta mendengarkan.

## 7. Cara memeriksa sebelum mengirim
- **Gambar diam dulu:** `COMP=HijauFilm node scripts/stills.mjs out/hijau/x/a_ 660,705,1800 0.5`, lalu
  `node scripts/tile_stills.mjs out/hijau/x a_ 660,705,1800 nama` untuk menyusunnya jadi satu lembar. Lihat juga
  ukuran penuh untuk wajah dan tangan.
- **Lembar frame berurutan dari video jadi:**
  `STRIDE=15 node scripts/vsheet.mjs <video> <out.jpg> <frame-awal> 48 8 180`
  (satu kotak tiap setengah detik).
  - Lalu periksa setiap bagian yang ada orang memegang alat.
- **Lompatan di dalam shot:** `node scripts/motion_scan.mjs <video> <daftar-frame-potongan> 30`.
  - Hitung frame potongan seperti `cut()` di kode: `Math.round(t * 30)`. Di JavaScript, .5 dibulatkan ke atas.
  - Python `round()` membulatkan ke bilangan genap, jadi bisa meleset satu frame (46,55 detik → 1396 dan 1397).
  - Lompatan yang disengaja di film ini: lirikan mata (64,0 detik) dan hilangnya layar merah (70,8 detik).
- **Kedipan:** `node scripts/flicker_check.mjs <video>`.
  - Hasil yang diharapkan: "tab pattern: none".
  - Frame 995 dan 1028 (di dekat potongan kaleng cat) selalu muncul di daftar, tapi aman.
- **ffmpeg bawaan Remotion tidak punya filter `select`/`fps`.** Untuk mengambil satu frame, pakai `-ss` (detik) dan
  `-frames:v 1`.

## 8. Urusan Mac dan disk
- Render 3D bisa gagal di tengah jalan dengan `ERR_NETWORK_CHANGED` kalau Wi‑Fi berganti, karena model dimuat lewat
  server lokal. Jalankan ulang saja, kodenya tidak salah.
- Selama render panjang, Mac harus tetap menyala: nyalakan mode tetap menyala, dan **jangan tutup laptopnya**. Kalau
  Mac tidur, render berhenti diam-diam.
- `tmp/` bertambah sekitar 18 GB dalam beberapa hari render. Pindahkan ke Trash hanya setelah user setuju. Ruang disk
  baru kembali setelah user sendiri mengosongkan Trash.
- Jangan biarkan video referensi terbuka atau terputar sendiri saat user meninggalkan laptop.

## 9. YouTube
- Judul pertanyaan paling laku. Pilihan untuk video ini: "Kenapa Baju Operasi Warnanya Hijau, Bukan Putih?",
  "Kenapa Dokter Bedah Nggak Pakai Baju Putih?", dan "Kenapa Dokter Ini Cat Ruang Operasinya Hijau?" (gaya cerita).
- Deskripsi menyebut sumber (Sherman 1914, BCMJ, LITFL), menyatakan bahwa ini ilustrasi animasi, dan memuat baris
  kredit CC-BY.
