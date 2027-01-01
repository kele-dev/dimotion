# dimotion

Pembuat video cerita kartun tegak (9:16): drama keluarga, tetangga, sekolah, tempat kerja, dan warung. Tulis idenya, lalu dimotion mengerjakan naskah, tokoh, suara, video, sampul, dan caption sampai jadi MP4. Videonya dibuat di komputer sendiri; naskah dan suaranya memakai Gemini dengan kuncimu.

> Masih versi awal (0.1.x). Pemasang dan pembuatan videonya diuji otomatis di Windows sebelum tiap rilis, tapi belum banyak dipakai orang, jadi wajar kalau masih ada yang tersendat.

![Potongan video contoh](gambar/cerita.jpg)

![Layar dimotion](gambar/layar.jpg)

## Yang bisa dilakukan

- **Otomatis penuh:** dimotion mencari ceritanya sendiri tanpa mengulang yang sudah dibuat, atau melanjutkan serinya ke episode berikutnya.
- **Jadwal harian:** video, sampul, dan caption sudah jadi pada jam pilihanmu, selama komputernya menyala dan dimotion terbuka. Mati sampai kamu menyalakannya.
- **Pantau dari HP:** tonton, setujui, atau minta ulang dari HP di WiFi yang sama, lewat kode QR. Mati sampai kamu menyalakannya, dan tidak ada yang diunggah.
- **Belajar dari tayangan:** isi jumlah tayangannya, lalu dimotion condong ke jenis cerita dan pembuka yang paling ditonton. Tidak perlu masuk ke Instagram.
- **Memeriksa sendiri:** naskah, suara, dan gambarnya diperiksa, lalu yang lemah diulang dengan batas supaya jatahnya tidak habis.
- **Sekali klik:** dari ide sampai MP4, bisa dihentikan dan dilanjutkan.
- **Naskah dengan 3 pilihan pembuka:** dibaca dan diubah dulu, atau langsung dikerjakan.
- **Cerita berseri:** tokoh dan suaranya tetap, kejadian episode sebelumnya diingat, dan ada layar "Bersambung" di akhir.
- **Akting dan kamera:** tokoh masuk, pergi, menoleh ke lawan bicara, dan menyerahkan barang. Gambarnya berpindah ke wajah yang disindir, dan wajah di tepi tidak terpotong.
- **Musik latar:** mengikuti suasana tiap adegan dan mengecil saat tokoh bicara. Pakai lagu MP3 atau WAV sendiri, atau musik AI berbayar sesudah kamu menyetujui perkiraan biayanya.
- **Sunting sendiri:** adegan, akting, kamera, suasana, rupa, dan suara tiap tokoh bisa diubah sebelum videonya digambar.
- **Tokoh tamu antar seri:** waktu melanjutkan seri, satu tokoh dari seri lain bisa diundang. Catatannya untuk seri asalnya bisa kamu sunting, simpan, atau tolak.
- **Kartun 3D Konyol:** gaya gambaran 3D untuk genre parodi, dengan contoh yang bisa langsung diputar.
- **Folder proyek:** tiap folder punya daftar video, antrean, dan jadwal sendiri.
- **46 ide cerita:** buatan sendiri, dikelompokkan menurut tempatnya.
- **Tokoh otomatis:** rupa, suara, dan emosi dipilih dari ceritanya, lalu latarnya digambar sesuai tempat di naskah.
- **Berita dan fakta juga bisa:** topik dari RSS media lengkap dengan sumbernya, angka besar, dan kartu berita di layar.
- **Antrean:** beberapa ide dikerjakan berurutan.
- **Sampul dan caption:** tersimpan di samping tiap MP4.

## Memasang di Windows

1. Unduh `dimotion.zip` dari [rilis terbaru](https://github.com/kele-dev/dimotion/releases/latest).
2. Klik kanan, pilih **Extract All** atau **Ekstrak Semua**.
3. Klik dua kali **Pasang dimotion.bat**. Yang akan dipasang ditampilkan dulu, lalu pemasangnya menunggu jawabanmu.
4. Buka dimotion lewat pintasan di Desktop.

Pemasangnya mengambil Node.js, [bloodmotion](https://github.com/bikinmotion/bloodmotion), dan ffmpeg dari sumber resminya bila belum ada, tanpa hak admin. Cara untuk Mac ada di [BACA-SAYA.txt](dimotion/BACA-SAYA.txt).

## Kunci API

| Kunci | Untuk apa | Wajib? |
|---|---|---|
| Gemini | Menulis naskah, memilih tokoh, dan membuat suara | Ya, untuk naskah otomatis |
| ElevenLabs | Membuat suara, sebagai pengganti suara Gemini | Tidak |

Keduanya milikmu sendiri, diisi di **Setelan > Kunci Gemini** atau **Setelan > Kunci ElevenLabs**, disimpan hanya di komputermu, dan tidak pernah masuk ke proyek, laporan, atau repo ini. Kartu **Suara video** menentukan siapa yang membuat suaranya, dan menampilkan sisa jatah ElevenLabs. dimotion tidak pernah membeli atau mengganti paket. Paket gratis ElevenLabs tidak boleh dipakai untuk video yang menghasilkan uang, dan suara Voice Library-nya tidak terbuka lewat API. Tanpa kunci, naskah buatanmu tetap bisa dijadikan video dengan suara mainan.

## Memperbarui

dimotion memeriksa rilis terbaru saat dibuka dan menampilkan tombol **Perbarui**. Yang diganti hanya aplikasinya. Proyek, kunci, suara, dan video tidak disentuh.

## Isi repo

| Bagian | Isi |
| --- | --- |
| `Pasang dimotion.bat` | Pemasang Windows |
| `dimotion/` | Aplikasinya. Mulai dari `dimotion.mjs` (server) dan `aplikasi.js` (layar) |
| `uji/` | Uji pemasang dan pembuatan video di Windows, dijalankan otomatis sebelum tiap rilis. Uji mesinnya sendiri: `node uji/jalan.mjs` (tambah `--coverage` untuk laporan cakupan) |
| `CHANGELOG.md` | Perubahan tiap versi |

## Bagian dari orang lain

bloodmotion (Apache-2.0), Node.js (MIT), dan ffmpeg (GPL) dipasang terpisah. Three.js r147 (MIT) ikut di dalam `dimotion/three.js`. Huruf Baloo 2 dan Nunito memakai SIL Open Font License 1.1, teksnya ada di `dimotion/huruf`.
