# DESIGN.md — Platform Berbagi & Review Cerita

> Dokumen desain UI/UX. Dibaca oleh agen (Kiro) sebagai **satu-satunya sumber kebenaran visual dan interaksi**.
> Pasangan dokumen ini: `BACKEND_SPEC.md` (API & aturan bisnis). Jika ada konflik, **aturan bisnis di BACKEND_SPEC menang**, tampilan di dokumen ini menang.
> Placeholder nama situs: `{{APP_NAME}}`. Maskot: **belum ada**, hanya slot kosong (lihat Bagian 14).

---

## 0. Cara Memakai & Asal-usul Dokumen

### 0.1 Instruksi untuk agen
1. Bangun **frontend saja** (tampilan + interaksi) yang memanggil API di `BACKEND_SPEC.md` (`/api/v1`, cookie session, `credentials: 'include'`).
2. Semua warna, font, ukuran, radius, bayangan **wajib berasal dari token di Bagian 15** (CSS variables). Dilarang menulis nilai warna/ukuran mentah di komponen.
3. Jangan memakai palet/skala bawaan framework (misal palet default Tailwind). Override penuh dengan token di sini.
4. Sebelum menyatakan sebuah layar "selesai", jalankan **Checklist Anti-Slop (Bagian 8)** dan **Checklist Verifikasi (Bagian 17)**. Bukti > klaim.
5. Kerjakan per fase (Bagian 16). Satu fase = satu keadaan yang bisa diuji.
6. YAGNI: jangan menambah komponen/halaman/animasi yang tidak ada di dokumen ini.

### 0.2 Template dasar & apa yang diubah
Template dasar: **Notion** dari koleksi `VoltAgent/awesome-design-md` (dipilih karena: tema "warm minimalism", konten-pertama, permukaan lembut, cocok untuk platform membaca/menulis).

Setelah diperiksa terhadap daftar tanda "AI slop", beberapa bagian template Notion **sengaja diganti**, karena kalau ditiru mentah-mentah akan terbaca sebagai desain generik:

| Elemen template Notion | Masalah | Keputusan di dokumen ini |
|---|---|---|
| Font NotionInter / Inter | Inter adalah font paling umum di UI buatan AI | Ganti: **Bricolage Grotesque** (judul) + **Instrument Sans** (isi) |
| Satu aksen biru, kartu putih radius sama, bayangan lembut `rgba(0,0,0,.1)` | Terbaca sebagai "SaaS card kit" | Ganti: border tegas 2px + bayangan offset keras, radius bertingkat |
| Kanvas putih + abu hangat | Aman tapi tanpa karakter | Pertahankan **skala netral hangat** Notion sebagai kertas/tinta, tambah **warna punggung buku** per genre |
| Badge biru muda pill | Template umum | Ganti: chip berwarna per genre (punya makna) |
| Ilustrasi dekoratif | Tidak ada di proyek ini | Diganti **slot maskot** (nanti) |

Yang **dipertahankan** dari Notion: skala netral hangat (`#f6f5f4`, `#31302e`, `#615d59`), filosofi *konten-pertama*, ritme bagian bergantian, aturan "tiap elemen punya fokus yang jelas", struktur 9 bagian, keterbacaan tinggi.

---

## 1. Tema Visual & Atmosfer

### 1.1 Arah desain (satu kalimat)
**"Rak buku indie yang ramai": permukaan kertas hangat, tepi tinta tebal, bayangan keras seperti stiker/kartu, dan tiap cerita adalah buku dengan punggung berwarna sesuai genre.**

Nama gaya: **Neo-brutalism hangat** (neobrutalism yang dilunakkan: border tebal, bayangan offset tanpa blur, warna datar; tapi pakai kertas hangat, radius sedang, dan kerapian tinggi supaya nyaman dibaca lama).

### 1.2 Kenapa gaya ini (diturunkan dari produk, bukan template)
Produk ini terbuat dari: **cerita (PDF), buku, punggung buku, kartu katalog, stiker, catatan tempel, stempel**. Maka:
- "Box" cerita = **kartu buku** dengan punggung warna genre.
- Pesan review = **catatan tempel** datar di dalam box.
- Anonim = **stempel** "Anonim #N".
- Link share = **label rak** yang bisa disalin.
- Gaya neobrutalism cocok untuk audiens muda, ramah maskot/stiker (maskot akan ditambah sendiri), dan menjauh dari kategori AI-slop gelombang pertama (gradien ungu, Inter, kartu bulat identik) maupun kedua (krem + terrakota, hitam + neon, kosplay koran).

### 1.3 Prinsip (urut prioritas)
1. **Membaca dulu.** Area baca/keterangan cerita tenang, kontras tinggi, tidak ada dekorasi mengganggu.
2. **Satu aksi utama per layar.** Tombol kuning (CTA) maksimal satu yang dominan per area.
3. **Warna punya arti.** Kuning = aksi utama. Biru = tautan/fokus/info. Hijau = sukses. Merah = bahaya/laporan. Warna punggung = genre. Tidak ada warna dekoratif tanpa fungsi.
4. **Tegas tapi ramah.** Border & bayangan tegas, tapi bahasa, jarak, dan sudut membuatnya hangat.
5. **Bahasa Indonesia santai-sopan.** Bukan jargon SaaS.
6. **Jujur.** Tidak ada angka karangan, tidak ada klaim palsu, tidak ada statistik tiruan.

### 1.4 Karakteristik kunci
- Border tinta `2px` pada elemen interaktif & kartu; garis pemisah halus `1px` untuk daftar/tabel.
- Bayangan **offset keras tanpa blur** (`4px 4px 0 ink`). Tidak ada bayangan lembut berlapis, tidak ada kaca buram, tidak ada glow.
- Latar kertas `#F6F5F4`, tinta `#1F1E1C`. **Tanpa gradien sama sekali.**
- Punggung buku: strip warna vertikal di sisi kiri kartu cerita.
- Radius **bertingkat** (bukan satu nilai untuk semua).
- Tipografi: judul grotesk berkarakter, isi sans yang mudah dibaca.
- Gerak: hanya sebagai respons aksi pengguna.

---

## 2. Palet Warna & Peran

### 2.1 Netral (diturunkan dari skala hangat Notion)
| Token | Hex | Peran | Kontras (diukur) |
|---|---|---|---|
| `--ink` | `#1F1E1C` | Teks utama, border, bayangan keras | 15.3:1 di atas paper |
| `--ink-2` | `#615D59` | Teks sekunder, keterangan | 6.0:1 di atas paper, 6.5:1 di atas putih |
| `--ink-3` | `#6B6660` | Teks bantu kecil (jam, hint) | 5.2:1 di atas paper |
| `--placeholder` | `#A39E98` | **Hanya** placeholder & state disabled (bukan teks penting) | 2.7:1 (tidak boleh membawa informasi) |
| `--paper` | `#F6F5F4` | Latar halaman | – |
| `--surface` | `#FFFFFF` | Kartu, modal, input | – |
| `--sunken` | `#ECEAE7` | Latar cekung (area kode, skeleton, tabel header) | – |
| `--line` | `rgba(31,30,28,0.12)` | Garis pemisah halus 1px | – |

### 2.2 Aksi & status
| Token | Hex | Peran | Kontras |
|---|---|---|---|
| `--primary` (kunyit) | `#FFC83D` | Tombol aksi utama (teks `--ink`) | ink di atasnya 10.8:1 |
| `--primary-press` | `#F2B31A` | Tekanan/hover tombol utama | – |
| `--link` (kobalt) | `#2447E0` | Tautan, fokus, info, status "Diproses" | putih di atasnya 6.9:1 |
| `--link-tint` | `#E8EEFF` | Latar chip/status info | ink 14.4:1 |
| `--success` | `#14703F` | Teks/ikon sukses, status "Selesai" | 6.1:1 di atas putih |
| `--success-tint` | `#DDF5E6` | Latar sukses | ink 14.5:1 |
| `--danger` | `#C7281E` | Tombol bahaya, laporan, error | putih di atasnya 5.6:1 |
| `--danger-tint` | `#FFE0DE` | Latar error/peringatan blokir | ink 13.5:1 |
| `--warning` | `#8A4300` | Teks peringatan | 7.3:1 di atas putih |
| `--warning-tint` | `#FFF1C7` | Latar peringatan / status "Menunggu" | ink 14.8:1 |

### 2.3 Warna punggung buku (genre)
Warna ini **hanya** dipakai untuk strip punggung kartu, avatar fallback, dan chip genre. Ink di atas semua warna ini ≥ 5.9:1.

| Token | Hex | Tint (latar chip) | Genre yang dipetakan |
|---|---|---|---|
| `--spine-kunyit` | `#FFC83D` | `#FFF1C7` | Komedi, Slice of Life, Petualangan, Inspiratif, Sekolah |
| `--spine-sakura` | `#FF9EC4` | `#FFE3EE` | Romansa, Keluarga, Persahabatan, Drama |
| `--spine-langit` | `#7FA6FF` | `#E8EEFF` | Fantasi, Fiksi Ilmiah, Distopia, Supranatural, Fanfiksi |
| `--spine-cabai` | `#FF6B63` | `#FFE0DE` | Horor, Thriller, Aksi, Militer |
| `--spine-jingga` | `#FFA45C` | `#FFE8D1` | Misteri, Kriminal, Sejarah |
| `--spine-daun` | `#6FCF97` | `#DDF5E6` | Religi, Psikologi |
| `--spine-abu` | `#C9C5BF` | `#ECEAE7` | Puisi & Prosa, Lainnya |

Aturan: warna punggung sebuah cerita = warna genre dengan **id terkecil** di antara genre cerita itu (deterministik). *(Catatan untuk backend: pastikan `genres` yang dikembalikan terurut by id.)*

### 2.4 Larangan palet
- **Dilarang:** gradien apa pun (termasuk teks gradien), warna ungu/indigo sebagai aksen, krem `#F4F1EA`-an + terakota `#D97757`-an, hitam pekat + satu aksen neon, hijau/ungu "neon glow".
- Hitam murni `#000` tidak dipakai; pakai `--ink`.

### 2.5 Mode gelap
**Ditunda (YAGNI).** Token sudah bernama semantik agar mode gelap bisa ditambah nanti tanpa mengubah komponen.

---

## 3. Tipografi

### 3.1 Keluarga font (semua gratis, Google Fonts)
| Peran | Font | Fallback |
|---|---|---|
| Display / judul | **Bricolage Grotesque** (700–800) | `'Trebuchet MS', 'Segoe UI', sans-serif` |
| Isi & UI | **Instrument Sans** (400, 500, 600, 700) | `system-ui, -apple-system, 'Segoe UI', sans-serif` |

- Dilarang sebagai font utama: Inter, Roboto, Arial, Open Sans, Lato, Space Grotesk (calon default berikutnya), font sistem tanpa kustomisasi.
- Tidak memakai font monospace untuk label kecil (hindari "template chrome"). Monospace hanya untuk teks yang benar-benar kode/link teknis, kalau ada.
- Muat font dengan `font-display: swap`, subset latin, preconnect.

### 3.2 Skala (rasio modular **1.2**, bukan 12/14/16/18/24/30/36/48)
| Token | Ukuran | Dipakai untuk |
|---|---|---|
| `--text-xs` | 0.8rem (≈13px) | Keterangan, waktu, chip kecil |
| `--text-sm` | 0.9rem (≈14.5px) | Teks bantu, tabel padat |
| `--text-base` | 1rem (16px) | Isi |
| `--text-lg` | 1.2rem (≈19px) | Pembuka, deskripsi cerita |
| `--text-xl` | 1.44rem (≈23px) | Judul kartu, subjudul |
| `--text-2xl` | 1.73rem (≈28px) | Judul seksi |
| `--text-3xl` | 2.07rem (≈33px) | Judul halaman |
| `--text-4xl` | 2.49rem (≈40px) | Judul box cerita (desktop) |

### 3.3 Aturan
- Judul (display): Bricolage Grotesque 700–800, `line-height 1.1`, `letter-spacing -0.01em`.
- Isi: Instrument Sans 400, `line-height 1.55`, lebar baris maksimum **68 karakter** untuk teks panjang (pesan, bio, deskripsi).
- Penekanan pakai **bobot** (500/600/700), bukan kombinasi italic + warna.
- **Dilarang:** satu kata di judul diberi warna/italic/gradien sendiri; label ALL-CAPS tracking lebar di atas judul (eyebrow) di semua seksi; penomoran `01 / 02 / 03` pada konten yang bukan urutan nyata; label di atas konten yang sudah jelas.
- Angka tabular (`font-variant-numeric: tabular-nums`) untuk statistik dashboard & tabel admin.
- Badge usia (`13+`, `17+`) boleh ALL-CAPS/angka karena memang kode, bukan dekorasi.

---

## 4. Gaya Komponen

Semua status wajib ada: default, hover, active, focus-visible, disabled, loading, error.

### 4.1 Tombol
| Varian | Latar | Teks | Border | Bayangan | Dipakai |
|---|---|---|---|---|---|
| Primary | `--primary` | `--ink` | 2px `--ink` | `--shadow-md` | Satu aksi utama (Unggah, Kirim, Masuk) |
| Secondary | `--surface` | `--ink` | 2px `--ink` | `--shadow-sm` | Aksi sekunder (Batal, Salin link) |
| Danger | `--danger` | putih | 2px `--ink` | `--shadow-sm` | Blokir, Laporkan (kirim) |
| Ghost | transparan | `--ink` | tidak ada | tidak ada | Aksi tersier, garis bawah saat hover |

- Tinggi: 44px (target sentuh), padding `0 20px`, radius `--radius-sm` (8px), teks 600, `--text-base`.
- Hover: geser `translate(-2px,-2px)` + bayangan naik satu tingkat. Active: `translate(2px,2px)` + bayangan 0. Hanya properti `transform`, `box-shadow`, `background-color`, durasi 120ms.
- Disabled: latar `--sunken`, teks `--ink-2`, tanpa bayangan, `cursor: not-allowed`, **beri alasan** lewat teks bantu/tooltip (misal "Kamu tidak bisa memberi bintang ke ceritamu sendiri").
- Loading: teks berganti ("Mengirim…") + indikator batang datar, bukan spinner berputar mewah.
- Ikon di tombol: SVG garis 2px (satu set ikon konsisten, misal Lucide). **Dilarang emoji sebagai ikon UI** dan panah `→` pada setiap tautan.

### 4.2 Kartu Cerita ("Box")
Komponen utama. Satu cerita = satu kartu.
- Struktur: `[punggung 14px warna genre] | [isi]`.
- Isi: judul (`--text-xl`, maks 2 baris), nama penulis atau "Penulis Anonim", chip genre (maks 3 + `+N`), badge usia, baris statistik: bintang rata-rata + jumlah penilai, jumlah pesan.
- Latar `--surface`, border 2px `--ink`, radius `--radius-md` (14px), bayangan `--shadow-md`.
- Hover: naik 2px kiri-atas, bayangan `--shadow-lg`. Seluruh kartu adalah satu tautan ke `/cerita/:publicId`.
- Jika belum ada rating: tampilkan teks "Belum ada penilaian", **bukan** bintang kosong dengan angka 0.
- Status `hidden/removed` (hanya di dashboard penulis): lapisan label datar "Disembunyikan admin" / "Dihapus", tanpa blur.
- Varian kompak (dashboard): tambah baris statistik penulis (pembaca, rata-rata, pesan belum dibaca).

### 4.3 Bintang rating
- Lima tombol bintang (radio-group), SVG bintang dengan isi `--primary` dan garis `--ink` 2px; kosong = isi `--surface`.
- Ukuran 36px di form, 18px di kartu. Target sentuh min 44px.
- Dapat dioperasikan keyboard (panah kiri/kanan), label `aria-label="3 dari 5 bintang"`.
- Setelah dikirim: bintang menjadi **tampilan baca-saja** dengan teks "Penilaianmu: 4 dari 5".

### 4.4 Input & Formulir
- Latar `--surface`, border 2px `--ink`, radius 8px, padding `10px 12px`, tinggi min 44px.
- Fokus: ring `3px --link` dengan jarak 2px (`outline-offset`), tanpa menghilangkan border.
- Error: border `--danger`, pesan di bawah dengan ikon + teks (tidak hanya warna).
- Placeholder `--placeholder`; **label selalu terlihat di atas** input (bukan hanya placeholder).
- Textarea: penghitung karakter di kanan bawah (`312 / 2000`).
- Checkbox/radio pilihan penting dibuat sebagai **kartu pilih** (lihat 4.5).

### 4.5 Kartu pilih (checklist besar)
Dipakai untuk: nama asli vs anonim, usia, alasan laporan.
- Kotak 100% lebar, border 2px `--ink`, radius 8px; terpilih: latar `--primary` (atau `--link-tint` untuk laporan), ikon centang di kiri, bayangan `--shadow-sm`.
- Seluruh kotak bisa diklik; `role="radio"`/`checkbox` benar.

### 4.6 Chip genre
- Toggle di form upload; label di kartu.
- Latar = tint warna punggung genre, border 2px `--ink`, radius `--radius-pill`, teks 600 `--text-sm`.
- Terpilih (form): latar warna punggung penuh + centang kecil.
- Batas pilih 5; saat penuh, chip lain disabled + teks bantu "Maksimal 5 genre".

### 4.7 Badge & status
| Elemen | Gaya |
|---|---|
| Badge usia | Pill, latar `--surface`, border 2px `--ink`, teks 700: `Semua Umur`, `13+`, `17+`, `21+` |
| Status laporan `Menunggu` | Latar `--warning-tint`, teks `--warning`, border 2px `--ink` |
| Status `Diproses` | Latar `--link-tint`, teks `--link` |
| Status `Selesai` | Latar `--success-tint`, teks `--success` |
| Stempel anonim | Kotak miring −2° (satu-satunya rotasi di sistem), border 2px dashed `--ink`, teks 700: `Anonim #3` |
| Label "Penulis" | Pill `--primary`, border `--ink` |

### 4.8 Pesan (catatan tempel)
- Satu pesan = kartu datar `--surface`, border 2px `--ink`, radius 8px, tanpa bayangan (supaya tidak ramai).
- Header: avatar 32px + nama (atau stempel anonim) + waktu relatif; konten; baris aksi: `Balas`, `Laporkan` (ikon bendera + teks).
- Balasan satu tingkat: indent 24px dengan garis kiri 2px `--ink`; kartu balasan latar `--sunken`.
- Balasan penulis diberi label "Penulis".
- Pesan `removed`: ganti isi dengan teks `--ink-2` "Pesan ini dihapus oleh moderator", tanpa nama.

### 4.9 Modal / Popup
- Pusat layar (desktop), **bottom sheet** penuh lebar (mobile).
- Latar `--surface`, border 2px `--ink`, radius `--radius-lg` (20px), bayangan `--shadow-lg`; overlay `rgba(31,30,28,0.55)` **tanpa blur**.
- Header: judul `--text-2xl` + tombol tutup. Footer: tombol Batal (secondary) + aksi utama (primary/danger).
- Fokus terjebak di dalam modal, `Esc` menutup (kecuali saat unggah sedang berjalan), fokus kembali ke pemicu.
- Isi panjang → body scroll internal, header & footer tetap.

### 4.10 Banner & Toast
- Banner: kotak lebar penuh di atas konten, latar tint, border 2px `--ink`, ikon + teks + (opsional) tombol.
- Toast: kanan-bawah (desktop) / atas (mobile), 4 detik, tombol tutup, `role="status"`. Bukan animasi mantul.
- Jenis: info (link-tint), sukses (success-tint), error (danger-tint), peringatan (warning-tint).

### 4.11 Avatar
- Lingkaran, border 2px `--ink`. Fallback: huruf awal nama di atas warna punggung acak-deterministik dari id user. Untuk anonim: ikon kerudung/siluet datar netral, **tanpa** foto/inisial.
- Ukuran 32 / 48 / 96.

### 4.12 Navigasi
- **Desktop:** bar atas `--surface`, border bawah 2px `--ink`, tinggi 64px, tidak sticky-blur. Kiri: logo `{{APP_NAME}}` (+ slot maskot). Tengah: pencarian. Kanan: tombol `Unggah cerita` (primary, hanya role user), lonceng notifikasi, avatar menu.
- **Mobile:** bar atas ringkas (logo, lonceng) + **bottom nav 4 item**: Beranda, Unggah (hanya user), Notifikasi, Profil/Dashboard. Item aktif: garis tebal 3px `--ink` + latar `--primary`.
- Menu avatar: Dashboard, Notifikasi, (Admin bila admin), Keluar.
- Role admin: tab tambahan "Admin" di bar atas.

### 4.13 Tabel (admin)
- Header latar `--sunken`, baris dibatasi `--line` 1px, tinggi baris min 52px, hover baris `--link-tint`.
- Mobile: tabel berubah jadi **daftar kartu** (bukan scroll horizontal tersembunyi), kecuali kolom kunci.
- Kolom aksi di kanan, tombol ghost/secondary kecil.

### 4.14 Skeleton, Kosong, Error
- Skeleton: blok `--sunken` datar sesuai bentuk konten, **tanpa shimmer gradien** (boleh berkedip opacity 1 → 0.6 pelan).
- Keadaan kosong: teks jelas + satu aksi + slot maskot (Bagian 14). Contoh: "Belum ada cerita. Yuk unggah ceritamu yang pertama."
- Error jaringan: banner danger + tombol "Coba lagi".
- **Server sedang bangun** (hosting gratis bisa tidur): bila respons pertama > 3 detik, tampilkan banner info "Server sedang bangun, tunggu sebentar ya…" dengan batang indikator; coba ulang otomatis hingga 3 kali.

---

## 5. Prinsip Layout

### 5.1 Spasi
Basis 4px. Skala: `4, 8, 12, 16, 24, 32, 48, 64, 96`. Token `--space-1` … `--space-9`.
- Padding kartu: 16 (mobile) / 24 (desktop). Jarak antar kartu: 16–24. Jarak antar seksi besar: 48–64.

### 5.2 Grid & lebar
- Lebar konten maks **1120px**, tengah, gutter 16 (mobile) / 24 (tablet) / 32 (desktop).
- Beranda: grid kartu 1 kolom (<640), 2 kolom (640–1023), 3 kolom (≥1024).
- Halaman box: **dua kolom** di desktop (kiri: info + baca; kanan: bintang & pesan, lebar 400px, sticky), satu kolom di mobile.
- Teks panjang maks 68ch.

### 5.3 Skala radius (bertingkat, bukan satu nilai)
| Token | Nilai | Dipakai |
|---|---|---|
| `--radius-xs` | 4px | Checkbox kecil, tooltip |
| `--radius-sm` | 8px | Tombol, input, pesan, kartu pilih |
| `--radius-md` | 14px | Kartu cerita, panel |
| `--radius-lg` | 20px | Modal, bottom sheet |
| `--radius-pill` | 999px | Chip, badge |
| `--radius-round` | 50% | Avatar |

### 5.4 Ritme halaman
- Latar halaman `--paper`; area "panggung" tertentu (hero beranda kosong, dashboard statistik) boleh berlatar `--surface` dengan border 2px. **Tanpa pembeda seksi lewat gradien.**
- Hindari urutan halaman klise: hero tengah + badge + 2 tombol + baris logo + tiga kartu fitur. **Beranda langsung menampilkan cerita** (konten adalah hero).

---

## 6. Kedalaman & Elevasi

| Level | Perlakuan | Dipakai |
|---|---|---|
| 0 | Tanpa border/bayangan | Latar, teks, pesan balasan |
| 1 | `1px --line` | Pemisah daftar, baris tabel |
| 2 | Border 2px ink + `--shadow-sm` (`2px 2px 0 var(--ink)`) | Tombol sekunder, kartu pilih terpilih |
| 3 | Border 2px ink + `--shadow-md` (`4px 4px 0 var(--ink)`) | Kartu cerita, tombol primary, panel |
| 4 | Border 2px ink + `--shadow-lg` (`6px 6px 0 var(--ink)`) | Modal, hover kartu |

- **Tidak ada** `blur`, `backdrop-filter`, bayangan berlapis lembut, glow, atau gradien.
- Satu arah cahaya: bayangan selalu ke kanan-bawah.
- Bayangan tidak boleh ditumpuk pada elemen bersarang (hindari kartu di dalam kartu; di dalam kartu gunakan pemisah garis atau area `--sunken`).

---

## 7. Gerak

- Gerak **hanya** sebagai respons aksi pengguna: hover/tekan tombol, buka/tutup modal, munculnya toast, bintang terpilih.
- Durasi 120–200ms, easing `ease-out`. Tidak ada easing mantul, tidak ada animasi muncul-geser-naik di setiap seksi, tidak ada hitung-naik statistik.
- Satu momen "senang" yang diizinkan: saat cerita berhasil diunggah, **kartu buku baru "mendarat"** (translate dari −8px, 200ms) + tombol Salin link muncul.
- `@media (prefers-reduced-motion: reduce)`: matikan semua transformasi, sisakan perubahan warna instan.

---

## 8. Do's, Don'ts & Checklist Anti-Slop

### 8.1 Karakteristik "AI slop" (dirangkum dari riset)
**Gelombang pertama (default tanpa arahan):** Inter/Roboto di semua teks; gradien ungu-ke-biru (sering di teks judul); hero tengah dengan pil badge + dua tombol; tiga kartu fitur dengan ikon/emoji; semua serba `rounded-2xl` dengan bayangan sama; kartu di dalam kartu; kaca buram/glow tanpa alasan; animasi fade-slide-up yang sama di tiap seksi; salinan generik ("Elevate your workflow", "Get Started"); angka & testimoni karangan.
**Gelombang kedua (saat diminta "kurang AI"):** krem + terakota + serif; hitam + satu aksen neon; kosplay koran (garis rambut, radius nol); satu radius & satu bayangan untuk semuanya; label ALL-CAPS tracking di atas setiap judul, string `A · B · C`, monospace untuk label kecil, panah `→` di setiap tautan; satu kata judul diberi aksen warna/italic; penomoran 01/02/03 palsu.

Prinsip: *tanda slop adalah keputusan yang tidak pernah dipilih siapa pun*. Setiap keputusan visual di sini harus bisa dijelaskan dari produk ini.

### 8.2 Do
- Turunkan visual dari bahan produk: buku, punggung, stempel, catatan tempel.
- Gunakan token; ubah di satu tempat.
- Variasikan radius & elevasi menurut hierarki.
- Pakai tabel/baris untuk data tabular, kartu hanya untuk cerita.
- Beri alasan pada setiap tombol yang dinonaktifkan.
- Salinan menyebut apa yang terjadi ("Kirim penilaian"), bukan jargon.
- Tampilkan keadaan kosong, memuat, dan error di setiap layar.

### 8.3 Don't (pelanggaran = tolak & perbaiki)
| # | Dilarang |
|---|---|
| 1 | Inter/Roboto/Arial/Space Grotesk sebagai font utama |
| 2 | Gradien apa pun, terutama pada teks |
| 3 | Aksen ungu/indigo; krem+terakota; hitam+neon |
| 4 | Satu radius/bayangan di semua komponen |
| 5 | Kartu bersarang (kartu dalam kartu) |
| 6 | `backdrop-filter`, kaca buram, glow |
| 7 | Hero klise (badge pil + 2 tombol + baris logo + 3 kartu fitur) |
| 8 | Emoji sebagai ikon UI |
| 9 | Eyebrow ALL-CAPS di atas tiap judul; string `A · B · C`; panah `→` di semua tautan |
| 10 | Satu kata judul beraksen warna/italic |
| 11 | Penomoran 01/02/03 untuk konten non-urutan |
| 12 | Animasi masuk yang sama di tiap seksi; bounce; count-up |
| 13 | Statistik/angka/testimoni karangan; salinan generik SaaS |
| 14 | Mengandalkan warna saja untuk makna (selalu tambah ikon/teks) |
| 15 | Placeholder sebagai pengganti label |
| 16 | Palet default framework (mis. skala warna Tailwind default) |

### 8.4 Checklist Anti-Slop (jalankan sebelum tiap layar "selesai")
- [ ] Tidak ada gradien (`grep -ri "gradient"` pada CSS/JSX = 0 hasil, kecuali ada pengecualian yang tertulis).
- [ ] Font aktif = Bricolage Grotesque + Instrument Sans (cek DevTools).
- [ ] Semua warna/ukuran dari token (tidak ada hex/px liar di komponen).
- [ ] Ada ≥ 3 nilai radius berbeda dipakai dengan alasan hierarki.
- [ ] Tidak ada `backdrop-filter`/`blur` pada bayangan.
- [ ] Tidak ada emoji sebagai ikon UI; ikon dari satu set konsisten.
- [ ] Tidak ada eyebrow ALL-CAPS, `→` massal, penomoran palsu, aksen satu-kata di judul.
- [ ] Salinan spesifik, tidak ada angka yang tidak berasal dari API.
- [ ] Semua status interaktif ada (hover/active/focus/disabled/loading/error).
- [ ] Opsional (disarankan, gratis): pasang pemindai anti-slop di CI (misal `avoid-ai-design` atau `Impeccable`); **periksa tanggal rilis terakhir & lisensinya sebelum memasang**.

---

## 9. Perilaku Responsif

| Nama | Lebar | Perubahan utama |
|---|---|---|
| Phone S | < 400px | 1 kolom, padding 12 |
| Phone | 400–639px | 1 kolom, bottom nav, modal = bottom sheet |
| Tablet | 640–1023px | Kartu 2 kolom, halaman box masih 1 kolom |
| Desktop | 1024–1279px | Kartu 3 kolom, halaman box 2 kolom |
| Desktop L | ≥ 1280px | Konten tetap maks 1120px, tengah |

- Target sentuh min **44×44px**.
- Judul: `--text-4xl` → `--text-2xl` di mobile; jarak seksi 64 → 32.
- Tabel admin → daftar kartu di bawah 768px.
- Pencarian: di mobile jadi ikon yang membuka bilah pencarian penuh.
- Modal upload di mobile = layar penuh bertahap (langkah dibagi supaya tidak panjang).
- Dukung orientasi & zoom 200% tanpa kehilangan fungsi.

---

## 10. Aksesibilitas & Status

- Kontras teks ≥ 4.5:1 (nilai pada Bagian 2 sudah diukur). `--placeholder` bukan pembawa informasi.
- `:focus-visible` selalu terlihat (ring 3px `--link`, offset 2px). Urutan tab logis.
- Semua kontrol bisa dioperasikan keyboard (bintang, kartu pilih, modal, menu).
- `aria-live="polite"` untuk toast & penghitung notifikasi; `role="dialog"` + `aria-modal` untuk modal.
- Status tidak hanya warna: selalu ikon + teks.
- Gambar/avatar punya `alt`; ikon dekoratif `aria-hidden`.
- Bahasa dokumen `lang="id"`.
- Dukung `prefers-reduced-motion`.
- Pesan galat spesifik dan solutif.

---

## 11. Arsitektur Informasi & Layar

### 11.1 Peta halaman
```
Publik
  /masuk              Login (email + Google)
  /daftar             Registrasi email
  /verifikasi-email   Hasil verifikasi token
  /cerita/:publicId   Box cerita (butuh login → redirect ke /masuk?next=…)

User (role user)
  /                   Beranda (feed cerita)
  /dashboard          Dashboard penulis + profil
  /notifikasi         Daftar notifikasi

Admin (role admin)
  /admin              Ringkasan
  /admin/pengguna     Daftar pengguna
  /admin/pengguna/:id Detail pengguna + sanksi
  /admin/laporan      Daftar laporan
  /admin/laporan/:id  Detail laporan + tindakan

Sistem
  /diblokir           Halaman akun diblokir
  404, 500            Halaman galat
```
Admin juga bisa membuka `/` dan `/cerita/:publicId` (memberi bintang, pesan, melapor) tetapi **tidak melihat tombol Unggah**.

### 11.2 Guard (selaras BACKEND_SPEC)
- Belum login → semua halaman kecuali `/masuk`, `/daftar`, `/verifikasi-email` diarahkan ke `/masuk?next=<url>`.
- Role `user` mencoba `/admin/*` → halaman 403.
- Respons API `403 ACCOUNT_BLOCKED` → arahkan ke `/diblokir` (tampilkan alasan & waktu berakhir).

---

## 12. Spesifikasi Layar & Alur UX

### 12.1 Masuk / Daftar
- Satu kartu di tengah (panel berborder tebal), dua metode: tombol **"Lanjut dengan Google"** (secondary, ikon Google resmi) dan form email + sandi. Tautan ke Daftar.
- Registrasi: nama tampilan, email, sandi (min 8, indikator kekuatan flat 4 segmen), setelah sukses → layar "Cek emailmu" + tombol "Kirim ulang" (dengan jeda hitung mundur, selaras rate limit).
- Login gagal: "Email atau kata sandi tidak cocok." (tanpa membocorkan mana yang salah). Belum verifikasi: "Emailmu belum diverifikasi" + tombol kirim ulang.
- API: `POST /auth/register`, `/auth/login`, `GET /auth/google`, `POST /auth/verify-email`, `/auth/resend-verification`.

### 12.2 Beranda (feed)
- Bagian atas: judul "Cerita terbaru" + **filter**: pencarian, genre (chip multi, dropdown di mobile), usia (kartu pilih ringkas), urut (`Terbaru` | `Rating tertinggi`).
- Isi: grid Kartu Cerita (4.2). Pagination **cursor**: tombol "Muat lebih banyak" (bukan infinite scroll otomatis).
- Kosong: "Belum ada cerita yang cocok. Coba ubah filter." + tombol "Reset filter".
- Pengguna role user: tombol primary "Unggah cerita" di bar atas (juga bottom nav mobile).
- API: `GET /stories`, `GET /genres`, `GET /age-ratings`.

### 12.3 Box cerita `/cerita/:publicId`
Susunan (desktop dua kolom):
- **Kiri:**
  1. Punggung warna genre sebagai pita vertikal 14px di tepi kiri panel judul.
  2. Judul (`--text-4xl`), penulis (avatar + nama, atau "Penulis Anonim" dengan avatar anonim), tanggal, chip genre, badge usia, bintang rata-rata + jumlah penilai.
  3. Tombol **"Baca cerita"** (primary) → membuka PDF. Implementasi: panggil `GET /stories/:publicId/read` (ini mencatat pembaca) lalu tampilkan di panel pembaca (iframe/embed PDF dari presigned URL, tombol layar penuh & "Buka di tab baru"). URL kedaluwarsa ±10 menit → bila gagal muat, panggil ulang otomatis.
  4. Baris aksi: **Salin link** (secondary; toast "Link disalin"), **Bagikan** (Web Share API bila ada), **Laporkan** (ikon bendera, membuka modal 12.7).
- **Kanan (sticky):** panel "Penilaian & pesan" (12.4).

Mobile: satu kolom; panel penilaian di bawah pembaca.

Keadaan khusus:
- Cerita `hidden/removed` bagi non-penulis: halaman "Cerita ini tidak tersedia".
- Belum login: layar masuk dengan teks "Masuk dulu untuk membaca cerita ini" lalu kembali ke box yang sama.
- Penulis melihat boxnya sendiri: banner info "Ini ceritamu. Kamu tidak bisa memberi bintang, tetapi bisa membalas pesan."

### 12.4 Panel Penilaian & Pesan (inti UX)
Panel punya **4 keadaan** (tentukan dari `GET /stories/:publicId/my-identity` + peran):

**Keadaan A — Belum menilai (user/admin, bukan penulis):**
1. Judul: "Bagaimana ceritanya?"
2. Bintang 1–5 (wajib).
3. Pilihan identitas, **kartu pilih** dua opsi:
   - "Tampil dengan namaku"
   - "Anonim"
4. **Peringatan datar** (banner warning, selalu terlihat): "Pilihan ini terkunci. Kalau kamu pilih anonim, kamu akan tetap anonim di box ini. Kalau pilih tampil dengan nama, kamu akan tetap tampil dengan nama."
5. Textarea pesan (opsional saat pertama): "Tulis pesan (boleh dikosongkan)".
6. Tombol primary "Kirim penilaian" — nonaktif sampai bintang & identitas dipilih.
7. Klik kirim → **dialog konfirmasi singkat** (sekali ini saja): "Kirim sebagai **Anonim**? Pilihan ini tidak bisa diubah di box ini." [Batal] [Ya, kirim].
8. Sukses → panel pindah ke Keadaan B, toast "Penilaianmu terkirim".
- API: `POST /stories/:publicId/reviews` (bintang + `is_anonymous` + `message?`).

**Keadaan B — Sudah menilai:**
- Baris ringkas: bintang baca-saja + stempel identitas terkunci ("Kamu tampil sebagai **Anonim #3** · terkunci" atau "Kamu tampil dengan namamu · terkunci").
- Textarea pesan + tombol "Kirim pesan" (tanpa bintang & tanpa pilihan identitas).
- API: `POST /stories/:publicId/messages`.

**Keadaan C — Penulis:**
- Tidak ada bintang/pilihan identitas. Teks bantu: "Kamu bisa membalas pesan pembaca."
- Pada tiap pesan orang lain muncul tombol **Balas** (mengisi `parent_id`). Tidak ada kolom pesan baru di luar balasan.

**Keadaan D — Admin:** sama dengan A/B (bisa memberi bintang & pesan), plus tombol Laporkan. Tanpa tombol Unggah di mana pun.

**Daftar pesan** di bawah panel (atau di bawah pembaca di mobile): kartu pesan (4.8), urut terbaru, pagination cursor, balasan satu tingkat. Penulis anonim/reviewer anonim mengikuti aturan privasi (jangan tampilkan identitas bila anonim; frontend hanya menampilkan label yang diberikan API).

Validasi UI: pesan 1–2000 karakter; error `REVIEW_REQUIRED` ditangani dengan menampilkan Keadaan A.

### 12.5 Dashboard `/dashboard`
Tiga zona:
1. **Profil ringkas:** avatar 96, nama, bio, tombol "Ubah profil" (membuka modal: ubah nama, bio maks 500 + penghitung, foto: pilih file → pratinjau bulat → simpan; alur presigned `POST /me/avatar/upload-url` → PUT → `POST /me/avatar`).
2. **Ringkasan** (3 angka besar jujur dari API): total pembaca, rata-rata bintang keseluruhan (dihitung tertimbang dari cerita), pesan belum dibaca. Satu baris kartu statistik datar (bukan 3 kartu ikon klise: pakai angka besar + kata kerja, tanpa ikon dekoratif).
3. **Daftar cerita saya:** kartu cerita varian kompak (4.2) dengan **pembaca, rata-rata bintang, jumlah penilai, pesan belum dibaca** (lencana angka di pojok kartu bila >0). Tombol primary **"Unggah cerita"** di atas daftar membuka modal 12.6. Aksi per kartu: Buka, Salin link, Hapus (konfirmasi).
- Kosong: "Kamu belum mengunggah cerita." + tombol Unggah + slot maskot.
4. **Laporan saya:** daftar ringkas laporan yang pernah dikirim (target, tanggal, chip status Menunggu/Diproses/Selesai). Tampil sebagai tab kedua di samping "Cerita saya". Kosong: "Kamu belum membuat laporan."
- API: `GET /me/reports`, `GET /me/dashboard`, `GET /me`, `PATCH /me/profile`, `DELETE /stories/:id`.

### 12.6 Modal Unggah Cerita
Satu modal berisi form (desktop satu kolom bergulir; mobile layar penuh bertahap 3 langkah: Info → Kategori → Berkas). Urutan field **persis sesuai spesifikasi**:
1. **Tampil sebagai** — kartu pilih (checklist): "Nama asli" / "Anonim". Teks bantu: "Anonim: namamu disembunyikan dari pembaca."
2. **Judul cerita** — input 3–150 karakter + penghitung.
3. **Genre** — chip checklist banyak (semua genre dari API), pilih 1–5; chip diwarnai punggung genre.
4. **Usia** — kartu pilih (radio): Semua Umur, 13+, 17+, 21+ (label dari API); wajib pilih satu.
5. **Berkas PDF** — dropzone (klik/seret): hanya `.pdf`, maks 10 MB; tampilkan nama & ukuran; error spesifik ("Berkas harus PDF", "Ukuran melebihi 10 MB").
6. Footer: Batal (secondary) + **"Unggah cerita"** (primary, nonaktif sampai valid).

Proses unggah (3 tahap terlihat, sesuai alur presigned):
- "Menyiapkan…" → `POST /stories/upload-url`
- "Mengunggah berkas… 45%" → PUT ke R2 (batang progres datar)
- "Menyimpan cerita…" → `POST /stories`
- Jangan tutup modal saat berjalan; tombol Batal membatalkan PUT.

Hasil sukses (di dalam modal yang sama): kartu buku baru "mendarat", teks "Ceritamu sudah terbit", **kotak link** (`/cerita/xxxx`) dengan tombol **Salin link** (primary) dan **Lihat box** (secondary).
Kesalahan: batas 5 unggahan/hari → pesan "Batas unggahan hari ini tercapai. Coba lagi besok."
Role admin: tombol & modal ini **tidak ada**.

### 12.7 Modal Laporkan
Dipicu ikon bendera pada cerita atau pesan (target otomatis terisi). Tidak tersedia untuk konten milik sendiri (ikon tidak muncul).
- Judul: "Laporkan cerita" / "Laporkan pesan".
- **Checklist alasan** (kartu pilih, boleh lebih dari satu), label sesuai kode backend:
  - Spam atau iklan (`spam`)
  - Konten dewasa / tidak sesuai usia (`adult_content`)
  - SARA atau ujaran kebencian (`hate_speech`)
  - Kekerasan atau ancaman (`violence`)
  - Pelecehan atau bullying (`harassment`)
  - Plagiarisme / melanggar hak cipta (`plagiarism`)
  - Menyebarkan data pribadi (`personal_data`)
  - Lainnya (`other`) — wajib mengisi catatan
- **Catatan tambahan** (textarea, maks 1000, penghitung).
- Tombol Danger "Kirim laporan" (nonaktif sampai ≥1 alasan; bila `other` dipilih, catatan wajib).
- Sukses: toast "Laporan terkirim. Kamu akan dapat kabar saat statusnya berubah." Laporan ganda (409): "Kamu sudah melaporkan ini."
- API: `GET /report-reasons`, `POST /reports`.

### 12.8 Notifikasi
- **Lonceng** di bar atas dengan lencana angka (maks "99+"). Polling `GET /notifications/unread-count` tiap 45 detik, jeda saat tab tidak aktif.
- Klik lonceng → panel dropdown (desktop) / ke halaman (mobile): 5 terbaru + "Lihat semua".
- Halaman `/notifikasi`: daftar (cursor), tombol "Tandai semua dibaca". Belum dibaca: titik biru `--link` + latar `--link-tint`.
- Item = ikon garis (bukan emoji) + kalimat + waktu relatif; klik menandai dibaca & menuju tujuan.
- **Templat kalimat** (jangan bocorkan identitas anonim; pakai label dari payload):
  | `type` | Kalimat | Tujuan |
  |---|---|---|
  | `story_rated` | "{label} memberi {n} bintang di “{judul}”." | box |
  | `message_received` | "{label} mengirim pesan di “{judul}”." | box |
  | `message_reply` | "{label} membalas pesanmu di “{judul}”." | box |
  | `report_status_changed` | "Laporanmu sekarang berstatus {Diproses/Selesai}." | `/dashboard` (zona Laporan saya) |
  | `sanction_warning` | "Akunmu akan diblokir {waktu}. Alasan: {alasan}." | `/dashboard` (banner) |
  | `sanction_revoked` | "Blokir akunmu dibatalkan." | – |
  | `report_received` (admin) | "Ada laporan baru ({alasan})." | `/admin/laporan/:id` |
- Kosong: "Belum ada notifikasi."

### 12.9 Peringatan & Halaman Blokir
- **Masa peringatan** (`pending_sanction` dari `GET /me`): banner danger-tint sticky di bawah bar atas, di semua halaman: "Akunmu akan diblokir pukul **14.30** (sekitar 42 menit lagi). Alasan: … Durasi: … " + hitung mundur aktif + tombol "Lihat detail". Tidak bisa ditutup permanen (boleh disembunyikan per sesi tab).
- **Terblokir** (`/diblokir`): halaman penuh sederhana: judul "Akunmu sedang diblokir", alasan, berakhir pada (atau "permanen"), tombol "Keluar". Slot maskot (ekspresi netral).

### 12.10 Admin
Layout: sidebar kiri (desktop) / tab atas (mobile): Ringkasan, Pengguna, Laporan.

**Ringkasan:** angka jujur dari API: laporan menunggu, laporan diproses, pengguna terblokir aktif. Bukan grafik hiasan.

**Pengguna (`/admin/pengguna`):** tabel: nama, email, peran, bergabung, jumlah cerita, status (Aktif / Peringatan / Diblokir). Cari & filter. Klik baris → detail.
**Detail pengguna:** profil, daftar cerita, riwayat laporan terhadapnya, riwayat sanksi. Tombol danger **"Blokir pengguna"** (hilang untuk diri sendiri & sesama admin).

**Modal Blokir:**
- Jenis: kartu pilih "Sementara" / "Permanen".
- Durasi (jam) — angka, hanya bila sementara (1–8760), dengan pintasan 6/12/24/72/168.
- **Alasan (wajib)** — textarea 5–1000, penghitung. Teks bantu: "Alasan ini akan dikirim ke pengguna."
- **Masa peringatan** — kartu pilih "30 menit" / "1 jam".
- Pratinjau datar: "Pengguna diberi tahu sekarang. Blokir berlaku pukul {efektif}, berakhir {berakhir/permanen}."
- Tombol danger "Kirim peringatan & jadwalkan blokir".
- Detail pengguna menampilkan sanksi aktif dengan tombol "Batalkan sanksi".

**Laporan (`/admin/laporan`):** tabel: tanggal, jenis target (cerita/pesan), alasan (chip), pelapor, status. Filter status & jenis. Klik → detail.
**Detail laporan:** ringkasan target (isi cerita/pesan, **identitas asli penulis terlihat oleh admin** dengan penanda "Hanya admin yang melihat ini"), alasan, catatan pelapor, riwayat status.
- **Tindakan status** (hanya maju): tombol `Proses laporan` (Menunggu → Diproses), `Tandai selesai` (Diproses → Selesai). Tombol mundur **tidak ada**; di bawah status tampil teks "Status tidak bisa dikembalikan ke Menunggu."
- Tindakan lanjutan: Sembunyikan/Hapus cerita atau pesan, Blokir pengguna terkait.
- Konfirmasi tiap tindakan; toast sukses: "Status diperbarui. Pelapor sudah diberi tahu."
- API: `GET /admin/reports`, `/admin/reports/:id`, `PATCH /admin/reports/:id/status`, `PATCH /admin/stories/:id/status`, `PATCH /admin/messages/:id/status`, `POST /admin/users/:id/sanctions`, `DELETE /admin/sanctions/:id`.

---

## 13. Salinan (Microcopy)

Nada: santai-sopan, jelas, tidak lebay. Bahasa Indonesia. Kata kerja menyebut aksi.

| Konteks | Salinan |
|---|---|
| Tombol utama beranda | "Unggah cerita" |
| Tombol kirim review | "Kirim penilaian" |
| Tombol kirim pesan | "Kirim pesan" |
| Tombol salin | "Salin link" → toast "Link disalin" |
| Keluar | "Keluar" |
| Kosong beranda | "Belum ada cerita yang cocok. Coba ubah filter." |
| Kosong dashboard | "Kamu belum mengunggah cerita." |
| Tanpa rating | "Belum ada penilaian" |
| Anonim reviewer | "Anonim #N" |
| Penulis anonim | "Penulis Anonim" |
| Cerita tak tersedia | "Cerita ini tidak tersedia." |
| Server tidur | "Server sedang bangun, tunggu sebentar ya…" |
| Error umum | "Ada yang tidak beres. Coba lagi sebentar lagi." |
| Terblokir | "Akunmu sedang diblokir." |

**Dilarang:** "Elevate/Unleash/Supercharge…", "Get Started", "Join thousands of…", statistik atau testimoni karangan, emoji dekoratif di teks UI.

---

## 14. Slot Maskot (diisi nanti oleh pemilik proyek)

Maskot **belum dibuat**. Siapkan hanya **slot kosong** yang bisa diisi gambar tanpa mengubah layout:

| Slot | Lokasi | Ukuran | Fallback sementara |
|---|---|---|---|
| `mascot-logo` | Di samping logo bar atas | 40×40 | Kosong (hanya teks `{{APP_NAME}}`) |
| `mascot-empty` | Keadaan kosong (beranda, dashboard, notifikasi) | 160×160 desktop / 120 mobile | Ilustrasi datar buku + teks |
| `mascot-blocked` | Halaman `/diblokir` | 160×160 | Tidak ada |
| `mascot-404` | Halaman 404/500 | 200×200 | Tidak ada |
| `mascot-success` | Setelah unggah sukses | 96×96 | Tidak ada |
| `mascot-login` | Samping kartu login (desktop) | 240×240 | Disembunyikan |

Aturan: komponen `<MascotSlot name="…" />` membaca aset dari `/public/mascot/{name}.svg|png`; jika berkas tidak ada → render fallback tanpa error. Maskot harus bergaya selaras (garis tinta 2px, warna datar dari palet). Tidak ada animasi maskot yang tidak dipicu pengguna.

---

## 15. Token (CSS Variables) — Sumber Tunggal

```css
:root {
  /* Netral */
  --ink: #1F1E1C;
  --ink-2: #615D59;
  --ink-3: #6B6660;
  --placeholder: #A39E98;
  --paper: #F6F5F4;
  --surface: #FFFFFF;
  --sunken: #ECEAE7;
  --line: rgba(31, 30, 28, 0.12);

  /* Aksi & status */
  --primary: #FFC83D;
  --primary-press: #F2B31A;
  --link: #2447E0;
  --link-tint: #E8EEFF;
  --success: #14703F;
  --success-tint: #DDF5E6;
  --danger: #C7281E;
  --danger-tint: #FFE0DE;
  --warning: #8A4300;
  --warning-tint: #FFF1C7;

  /* Punggung genre */
  --spine-kunyit: #FFC83D;  --tint-kunyit: #FFF1C7;
  --spine-sakura: #FF9EC4;  --tint-sakura: #FFE3EE;
  --spine-langit: #7FA6FF;  --tint-langit: #E8EEFF;
  --spine-cabai:  #FF6B63;  --tint-cabai:  #FFE0DE;
  --spine-jingga: #FFA45C;  --tint-jingga: #FFE8D1;
  --spine-daun:   #6FCF97;  --tint-daun:   #DDF5E6;
  --spine-abu:    #C9C5BF;  --tint-abu:    #ECEAE7;

  /* Font */
  --font-display: 'Bricolage Grotesque', 'Trebuchet MS', 'Segoe UI', sans-serif;
  --font-body: 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;

  /* Skala tipe (rasio 1.2) */
  --text-xs: 0.8rem;
  --text-sm: 0.9rem;
  --text-base: 1rem;
  --text-lg: 1.2rem;
  --text-xl: 1.44rem;
  --text-2xl: 1.73rem;
  --text-3xl: 2.07rem;
  --text-4xl: 2.49rem;

  /* Spasi (basis 4px) */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px; --space-9: 96px;

  /* Radius bertingkat */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-pill: 999px;

  /* Border & bayangan keras (tanpa blur) */
  --border: 2px solid var(--ink);
  --shadow-sm: 2px 2px 0 var(--ink);
  --shadow-md: 4px 4px 0 var(--ink);
  --shadow-lg: 6px 6px 0 var(--ink);

  /* Gerak */
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --ease: ease-out;

  /* Fokus */
  --focus-ring: 0 0 0 3px var(--link);
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; animation: none !important; }
}
```

---

## 16. Rencana Eksekusi Frontend (bite-sized, berurutan)

Prinsip: satu fase = satu hasil yang bisa dilihat & diuji; selesaikan dan verifikasi sebelum lanjut.

**Fase 0 — Fondasi visual**
- Muat font, tempel token (Bagian 15), reset CSS dasar.
- Bangun komponen dasar: Button, Input, Textarea, KartuPilih, Chip, Badge, Avatar, Modal, Toast, Banner, Skeleton, MascotSlot (fallback).
- Buat halaman **`/_gallery`** (khusus dev) menampilkan semua komponen & semua status. Verifikasi: Checklist Anti-Slop lulus pada halaman ini.

**Fase 1 — Auth & kerangka**
- Layar Masuk/Daftar/Verifikasi, guard rute, layout bar atas + bottom nav, menu avatar, Keluar.
- Penanganan `ACCOUNT_BLOCKED` → `/diblokir`; banner masa peringatan.

**Fase 2 — Feed & Box**
- Beranda (filter, kartu, cursor), halaman Box (info, pembaca PDF, salin link, bagikan).

**Fase 3 — Interaksi**
- Panel Penilaian & Pesan (4 keadaan), peringatan anonim + konfirmasi, daftar pesan + balasan, modal Laporkan.

**Fase 4 — Dashboard & Unggah**
- Dashboard (profil, ringkasan, daftar cerita), modal Unggah (3 tahap), modal Ubah profil + avatar.

**Fase 5 — Notifikasi**
- Lonceng + polling + dropdown + halaman, templat kalimat.

**Fase 6 — Admin**
- Ringkasan, Pengguna, Detail pengguna + modal Blokir, Laporan + detail + tindakan status maju-saja.

**Fase 7 — Poles & verifikasi akhir**
- Responsif penuh, aksesibilitas (keyboard + pembaca layar), keadaan kosong/error/server-tidur, jalankan Checklist 8.4 & 17.

---

## 17. Checklist Verifikasi Akhir (bukti, bukan klaim)

**Visual**
- [ ] Semua layar lulus Checklist Anti-Slop (8.4).
- [ ] Hanya token yang dipakai; tidak ada hex/px liar.
- [ ] Punggung warna genre benar sesuai pemetaan 2.3.

**Fungsi sesuai aturan bisnis**
- [ ] Penulis tidak melihat bintang/pilihan identitas di ceritanya; hanya tombol Balas.
- [ ] Pesan tidak bisa dikirim sebelum menilai (UI + tangani `REVIEW_REQUIRED`).
- [ ] Peringatan anonim tampil sebelum kirim pertama; setelahnya identitas terkunci & ditampilkan.
- [ ] Modal Unggah memuat semua field berurutan: nama asli/anonim, judul, genre, usia, PDF.
- [ ] Setiap cerita punya link sendiri; salin link berfungsi; membuka link langsung ke box (login dulu bila perlu, lalu kembali ke box).
- [ ] Dashboard menampilkan pembaca, rata-rata bintang, pesan belum dibaca; edit bio & foto berfungsi.
- [ ] Modal Laporkan: checklist alasan + catatan; `other` mewajibkan catatan.
- [ ] Notifikasi muncul untuk semua tipe di 12.8, tanpa membocorkan identitas anonim.
- [ ] Admin: tidak ada tombol Unggah; bisa menilai, mengirim pesan, melapor.
- [ ] Status laporan hanya maju (Menunggu → Diproses → Selesai); tombol mundur tidak ada.
- [ ] Modal Blokir: alasan wajib, durasi/permanen, masa peringatan 30/60 menit, pratinjau waktu.
- [ ] Banner peringatan blokir + hitung mundur; halaman `/diblokir` setelah efektif.

**Kualitas**
- [ ] Setiap layar punya keadaan memuat, kosong, dan error; banner "server sedang bangun" berfungsi.
- [ ] Navigasi keyboard penuh; fokus terlihat; kontras ≥ 4.5:1.
- [ ] Responsif 360px–1440px tanpa scroll horizontal pada halaman.
- [ ] `prefers-reduced-motion` dihormati.

---

## 18. Panduan Prompt untuk Agen (referensi cepat)

- Primary CTA: latar `--primary`, teks `--ink`, border `--border`, bayangan `--shadow-md`, radius `--radius-sm`, tinggi 44px.
- Kartu cerita: latar `--surface`, border `--border`, radius `--radius-md`, bayangan `--shadow-md`, punggung 14px warna genre di kiri.
- Judul: Bricolage Grotesque 700–800, `line-height 1.1`. Isi: Instrument Sans 400, `line-height 1.55`, maks 68ch.
- Warna punya makna: kuning = aksi, kobalt = tautan/fokus/info, hijau = sukses, merah = bahaya, punggung = genre.
- Tidak ada gradien, blur, glow, kaca, emoji ikon, eyebrow ALL-CAPS, penomoran palsu.
- Contoh prompt komponen: *"Buat Kartu Cerita sesuai DESIGN.md bagian 4.2 dengan data dari `GET /stories`: punggung warna genre ber-id terkecil, judul 2 baris maks, chip genre maks 3, badge usia, bintang rata-rata + jumlah penilai, jumlah pesan. Seluruh kartu satu tautan ke `/cerita/:publicId`. Sertakan status hover/focus/skeleton."*
- Contoh prompt layar: *"Bangun halaman Box `/cerita/:publicId` sesuai 12.3 dan 12.4 dengan 4 keadaan panel penilaian (A belum menilai, B sudah menilai, C penulis, D admin) berdasarkan `GET /stories/:publicId/my-identity` dan peran."*
