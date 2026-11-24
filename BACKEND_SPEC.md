# SPESIFIKASI BACKEND — Platform Berbagi & Review Cerita

> Dokumen ini adalah satu-satunya sumber kebenaran (single source of truth) untuk membangun **backend** proyek.
> Ditujukan untuk dieksekusi oleh Kiro IDE. Ikuti seluruh isi dokumen secara berurutan.
> Semua layanan yang dipakai **harus gratis**. **Dilarang memakai Supabase.**

---

## 0. Instruksi untuk Kiro (BACA DULU)

1. Bangun **hanya backend (REST API)**. Frontend dikerjakan terpisah.
2. Ikuti tech stack di Bagian 3. Jangan mengganti library tanpa alasan kuat.
3. Kerjakan sesuai urutan fase di Bagian 15.
4. Semua aturan bisnis (Bagian 6) **wajib ditegakkan di server**, jangan mengandalkan frontend.
5. Tulis test otomatis, terutama untuk: privasi anonim, state machine laporan, sistem blokir, aturan review.
6. Gunakan TypeScript strict mode. Semua input divalidasi dengan Zod.
7. Bahasa pesan error untuk pengguna: **Bahasa Indonesia**. Kode error: konstanta bahasa Inggris (misal `FORBIDDEN`).
8. Jika ada hal ambigu, ikuti asumsi di Bagian 2.

---

## 1. Ringkasan Proyek

Website tempat pengguna **membagikan cerita (PDF)** dan **me-review cerita pengguna lain** (bintang 1–5 + pesan). Setiap cerita ditampilkan sebagai satu **"box"** dengan link unik yang bisa dibagikan. Ada fitur anonim, notifikasi, pelaporan, dashboard penulis, dan panel admin dengan sistem moderasi serta blokir.

### 1.1 Role
- `user` — pengguna biasa
- `admin` — moderator (tidak bisa upload cerita)

### 1.2 Istilah
- **Cerita / Box**: satu cerita = satu box = satu halaman dengan link sendiri.
- **Review**: bintang 1–5 (sekali per user per box).
- **Pesan**: komentar di dalam box, termasuk balasan.
- **Laporan**: pelaporan cerita atau pesan.

---

## 2. Asumsi & Keputusan Desain

| # | Keputusan |
|---|---|
| A1 | **Membaca cerita wajib login.** Link box bisa dibuka siapa saja, tetapi yang belum login diarahkan ke login lalu kembali ke box. Jumlah pembaca dihitung akurat per akun. |
| A2 | **Jumlah pembaca = jumlah user unik** yang membuka/membaca cerita. Penulis sendiri tidak dihitung. |
| A3 | **Satu user = satu rating per cerita**, tidak bisa diubah/diulang. |
| A4 | **Pilihan anonim dikunci per box** pada interaksi pertama (bintang atau pesan) dan tersimpan di server. Tidak bisa diubah lewat API. |
| A5 | **Penulis tidak boleh memberi bintang di ceritanya sendiri**, tetapi boleh **membalas** pesan user lain. Balasan penulis wajib memiliki `parent_id`. |
| A6 | **Admin = user biasa tanpa hak upload**, plus akses panel admin. Akun admin dibuat lewat **seed/script**, bukan registrasi publik. |
| A7 | **Penulis anonim**: nama/identitas disembunyikan di semua endpoint publik. Penulis tetap melihat ceritanya di dashboard. Admin dapat melihat identitas asli (untuk moderasi). |
| A8 | **Reviewer anonim** tampil sebagai "Anonim #N" (N berurutan per box) agar penulis bisa membedakan penanya tanpa tahu identitas. |
| A9 | Pelaporan **tidak boleh** untuk cerita/pesan milik sendiri. |
| A10 | Admin **tidak boleh** memblokir dirinya sendiri atau sesama admin. |
| A11 | Penghapusan oleh moderasi/penulis memakai **soft delete** (`status`), bukan hapus fisik. |
| A12 | Fitur "lupa password" belum diminta; masukkan sebagai **fase opsional** (Bagian 15, Fase 8). |

---

## 3. Tech Stack (Semua Gratis, Tanpa Supabase)

| Kebutuhan | Pilihan | Catatan |
|---|---|---|
| Bahasa & runtime | **Node.js (LTS) + TypeScript** | strict mode |
| Framework HTTP | **Fastify** | plugin: `@fastify/cookie`, `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/sensible` |
| Validasi | **Zod** | (+ `fastify-type-provider-zod`) |
| ORM & migrasi | **Drizzle ORM + drizzle-kit** | SQL transparan, ringan |
| Database | **PostgreSQL di Neon** (free tier) | simpan metadata saja, bukan file |
| File storage | **Cloudflare R2** (free tier, S3-compatible) | bucket **private**; akses lewat presigned URL |
| Klien S3 | `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` | endpoint R2 |
| Hash password | **Argon2id** (`argon2`) | |
| Google OAuth | **`arctic`** (OIDC/PKCE) | |
| Session | **Session opaque di DB** (cookie `httpOnly`) | revocable, penting untuk blokir |
| ID publik | **`nanoid`** | untuk link box |
| Email (verifikasi) | Layanan email transaksional free tier (Resend atau Brevo) | di balik interface `Mailer` agar mudah diganti; cek limit terbaru |
| Background job | **pg-boss** (queue di Postgres) | tanpa Redis |
| Notifikasi real-time | **Polling ringan** + opsional **SSE** | tanpa WebSocket/Redis |
| Testing | **Vitest** + `supertest`/`fastify.inject` | |
| Lint/format | ESLint + Prettier | |
| Logging | `pino` (bawaan Fastify) | |
| Hosting API | **Render (free web service)** | catatan di bawah |
| CI & backup terjadwal | **GitHub Actions** (gratis) | `pg_dump` ke R2 |

### 3.1 Catatan free tier
- Neon free: kuota storage kecil (~512 MB) dan compute scale-to-zero → **jangan simpan file di DB**.
- Cloudflare R2 free: ~10 GB storage, tanpa biaya egress.
- Render free web service tidur setelah ±15 menit idle (cold start) → desain **tidak boleh bergantung pada cron di memori**. Semua logika waktu (blokir, dll.) berbasis timestamp di DB.
- **Jangan pakai Postgres bawaan Render** (free-nya dihapus berkala).
- Free tier bukan jaminan retensi data → wajib ada backup `pg_dump` terjadwal.
- Alternatif hosting bila perlu: VM Always Free Oracle Cloud, atau Cloudflare Workers + Hono.

---

## 4. Arsitektur

Monolit modular (satu service), bukan microservice.

```
 Browser (Frontend)
      │  HTTPS + cookie session
      ▼
 ┌──────────────────────────────────┐
 │  Fastify API (monolit modular)    │
 │  auth │ users │ stories │ reviews │
 │  reports │ admin │ notifications  │
 └──┬──────────┬──────────────┬─────┘
    ▼          ▼              ▼
  Neon      Cloudflare     Email API
 Postgres      R2        (verifikasi)
    ▲
    └── pg-boss worker (email, cleanup, backup trigger)
```

Pola per modul: `routes → service → repository`. Logika bisnis hanya di `service`.

---

## 5. Fitur Lengkap (Requirement Asli)

### 5.1 [ALL] — Semua role
- Login dengan **email** atau **Google**; pengguna dikategorikan sesuai **role**.
- **Notifikasi**.
- **Keluar akun** (logout).

### 5.2 [USER]
1. **Upload cerita** lewat sebuah **tombol** yang membuka **popup form** berisi:
   - Pilihan tampil dengan **nama asli** atau **anonim** (checklist).
   - **Judul cerita**.
   - **Genre** (checklist, sediakan banyak genre).
   - **Usia** (checklist, sediakan beberapa).
   - **Upload cerita dalam bentuk PDF**.
2. Hasil upload berbentuk **box**; **1 cerita = 1 box**. Upload cerita lagi = box baru yang terpisah.
3. **Setiap box punya link sendiri**; yang membuka link langsung menuju box tersebut (untuk fitur share).
4. User dapat **melihat & membaca cerita user lain**, lalu memberi **bintang 1–5** dan **pesan** di dalam box.
5. **Harus memberi bintang dulu** sebelum bisa mengirim pesan. Pertama kali: bintang dan pesan dalam satu form/box. Setelah itu, user bisa **kirim pesan lagi tanpa bintang**.
6. Sebelum kirim bintang/pesan, ada pilihan **anonim atau tidak**, dengan **peringatan**: jika anonim → anonim terus; jika tidak → tidak anonim terus, selama di box itu.
7. User **tidak bisa mereview cerita sendiri**, tetapi **bisa menjawab pesan** user lain di dalam box.
8. **Dashboard** user:
   - tempat upload cerita,
   - melihat **jumlah user yang telah melihat/membaca** cerita,
   - melihat **rata-rata bintang**,
   - melihat **jumlah pesan yang belum dibaca**.
9. Di dashboard user dapat **mengedit bio dan foto profil**.
10. Fitur **"Laporkan"** (ikon/tombol) untuk melaporkan **cerita** atau **pesan**. Klik → popup berisi **checklist alasan** + **kolom teks tambahan**.
11. **Notifikasi** contoh: cerita diberi bintang, dikirimi pesan, status laporan berubah, dsb.

### 5.3 [ADMIN]
1. Melihat **data pengguna**.
2. Melihat **laporan** user.
3. Mengubah status laporan: `menunggu → diproses → selesai`. Dari `menunggu` boleh ke `diproses`; **setelah diproses tidak bisa kembali ke menunggu**. Perubahan status **dikirim ke pelapor sebagai notifikasi**.
4. **Memblokir user** selamanya atau beberapa jam (sesuai input admin). **Wajib mengisi keterangan/alasan**. Alasan dikirim ke user. User **tidak langsung terblokir**: diberi **peringatan dulu** dengan jeda **30 menit atau 1 jam** sebelum blokir berlaku.
5. Admin dapat melakukan hal yang sama seperti user: **memberi bintang & pesan**, **melaporkan**, tetapi **tidak bisa upload cerita**.
6. Admin mendapat **notifikasi** untuk laporan baru dari user.

---

## 6. Aturan Bisnis (Wajib Ditegakkan di Server)

### 6.1 Auth
- Register email: wajib verifikasi email sebelum bisa login. Password min. 8 karakter, hash **Argon2id**.
- Login Google: OAuth/OIDC dengan PKCE + `state`. Jika email Google sudah terdaftar & terverifikasi → akun otomatis tertaut (isi `google_id`).
- Session: token acak 32 byte (base64url) di cookie `httpOnly`, `Secure`, `SameSite=Lax`; yang disimpan di DB adalah **hash SHA-256** token. TTL 30 hari, perpanjang saat aktif.
- Logout: hapus baris session + hapus cookie.
- Role dibaca dari DB di setiap request (bukan dari cookie).
- Akun admin dibuat via script seed (`npm run seed:admin`) dari env.

### 6.2 Upload cerita
- Hanya `role = user` yang boleh upload (admin → 403).
- Alur **presigned upload ke R2**:
  1. `POST /stories/upload-url` → validasi metadata + tipe `application/pdf` + ukuran maksimal **10 MB** → balas presigned PUT URL + `upload_token`.
  2. Klien PUT file langsung ke R2.
  3. `POST /stories` (konfirmasi) → server cek objek ada, ukuran sesuai, **magic bytes `%PDF-`**, lalu buat data dalam **satu transaksi**: `stories` + `story_genres` + `story_stats`.
  4. Respons berisi `public_id` (link box).
- Nama file di R2 acak (`stories/{uuid}.pdf`), bukan nama asli.
- Minimal 1 genre, maksimal 5 genre. Tepat 1 age rating. Judul 3–150 karakter.
- Rate limit: maks **5 upload/hari/user**.
- Penulis boleh menghapus ceritanya sendiri (soft delete: `status = removed`).

### 6.3 Link box
- `public_id` = nanoid 10 karakter (alfabet URL-safe). Contoh URL frontend: `/cerita/x7Kp2mQa9z`.
- Tidak boleh memakai ID berurutan sebagai link.

### 6.4 Membaca cerita
- Wajib login & tidak sedang terblokir.
- `GET /stories/:publicId/read` → cek `status = active`, catat view (lihat 6.5), balas **presigned GET URL** berumur ±10 menit.
- Bucket R2 **private**; file tidak pernah publik.

### 6.5 Hitung pembaca
- Tabel `story_views` dengan PK `(story_id, user_id)`; insert `ON CONFLICT DO NOTHING`.
- Jika insert baru dan `user_id != author_id` → `story_stats.view_count += 1` (satu transaksi).

### 6.6 Bintang (Review)
- `POST /stories/:publicId/reviews`.
- **Tolak (403)** jika user = penulis cerita.
- **Tolak (409)** jika user sudah punya review di cerita itu.
- Rating integer 1–5.
- `is_anonymous` dari input disimpan di baris `reviews` dan **dikunci permanen**.
- Jika anonim: `anon_number` = nomor berikutnya per cerita (`MAX(anon_number)+1` dalam transaksi, unik per `(story_id, anon_number)`).
- Pesan boleh ikut dikirim bersama bintang (opsional) → disimpan dalam transaksi yang sama.
- Update `story_stats`: `rating_sum += rating`, `rating_count += 1`.
- Rata-rata bintang = `rating_sum / rating_count` (null jika count = 0).

### 6.7 Pesan
- `POST /stories/:publicId/messages`.
- **Non-penulis**: hanya boleh jika sudah punya `reviews` di cerita tsb (jika belum → 403 `REVIEW_REQUIRED`). `parent_id` opsional (boleh membalas pesan lain).
- **Penulis**: boleh kirim pesan **hanya sebagai balasan** (`parent_id` wajib, dan `parent` harus pesan di cerita yang sama dan **bukan** pesan penulis sendiri).
- `is_anonymous` pesan **selalu disalin dari `reviews`** user itu (input klien diabaikan). Untuk penulis, mengikuti `stories.is_anonymous`.
- Panjang pesan 1–2000 karakter. Rate limit: maks 10 pesan/menit/user.
- Update `story_stats.message_count += 1`.
- Hanya satu level balasan yang ditampilkan di UI; backend tetap menyimpan `parent_id` (boleh bertingkat, tetapi respons list dikelompokkan per pesan induk).

### 6.8 Peringatan anonim
- Frontend menampilkan peringatan sebelum kirim. Backend menjamin penguncian (6.6, 6.7).
- Endpoint `GET /stories/:publicId/my-identity` mengembalikan status: `{ has_review, is_anonymous, anon_number }` agar frontend tahu apakah pilihan sudah terkunci.

### 6.9 Privasi anonim (KRITIS)
- Semua respons publik melewati **serializer khusus**. Jika `is_anonymous = true`:
  - Jangan kirim `user_id`, nama, email, avatar, bio.
  - Tampilkan `display_name = "Anonim #N"` (reviewer) atau penulis anonim → `"Penulis Anonim"`.
  - Balasan penulis diberi penanda `is_author_reply: true`.
- Endpoint admin boleh menampilkan identitas asli.
- Penulis **tidak** boleh melihat identitas asli reviewer anonim.
- **Wajib ada test otomatis** yang memastikan tidak ada kebocoran field identitas pada semua endpoint publik.

### 6.10 Dashboard penulis
- `GET /me/dashboard` → daftar cerita milik user (status != removed) dengan: `title`, `public_id`, `created_at`, `view_count`, `avg_rating`, `rating_count`, `message_count`, `unread_message_count`.
- **Pesan belum dibaca** = `messages` pada cerita milik user, dengan `messages.user_id != user`, `read_by_author_at IS NULL`, `status = active`.
- Saat penulis membuka box (atau memanggil `POST /stories/:id/messages/read`), semua pesan tsb ditandai `read_by_author_at = now()`.

### 6.11 Profil
- `PATCH /me/profile`: `display_name` (2–50), `bio` (maks 500).
- Foto profil: `POST /me/avatar/upload-url` (presigned, hanya `image/jpeg|png|webp`, maks 2 MB) lalu `POST /me/avatar` untuk konfirmasi.
- Nama asli pengguna (`display_name`) dipakai ketika `is_anonymous = false`.

### 6.12 Laporan
- Target: `story` atau `message`. Tidak boleh melapor target milik sendiri (A9).
- **Alasan (checklist, boleh pilih lebih dari satu)**, kode enum:
  - `spam` — Spam/iklan
  - `adult_content` — Konten dewasa / tidak sesuai usia
  - `hate_speech` — SARA / ujaran kebencian
  - `violence` — Kekerasan / ancaman
  - `harassment` — Pelecehan / bullying
  - `plagiarism` — Plagiarisme / melanggar hak cipta
  - `personal_data` — Menyebarkan data pribadi
  - `other` — Lainnya
- Catatan tambahan (teks) opsional, maks 1000 karakter; **wajib** bila memilih `other`.
- Unik per `(reporter_id, target_type, target_id)` → duplikat ditolak (409).
- Status awal: `waiting`.
- Rate limit: maks 10 laporan/hari/user.
- **State machine**: `waiting → processing → done`. Satu arah.
  - `waiting → processing` ✔, `processing → done` ✔, `waiting → done` ✔ (opsional, diizinkan).
  - Mundur ke `waiting` atau dari `done` ke mana pun ❌ → 409 `INVALID_STATUS_TRANSITION`.
- Setiap perubahan status: catat di `report_status_history` + kirim **notifikasi ke pelapor**.
- Laporan baru: kirim **notifikasi ke semua admin**.

### 6.13 Blokir user (dengan masa peringatan)
- Hanya admin. Tidak bisa pada diri sendiri/sesama admin (A10).
- Input: `type` (`temporary` | `permanent`), `duration_hours` (wajib bila temporary, 1–8760), `reason` (**wajib**, 5–1000 karakter), `grace_minutes` (hanya **30** atau **60**).
- Server membuat `user_sanctions` dengan:
  - `notified_at = now()`
  - `effective_at = notified_at + grace_minutes`
  - `expires_at = effective_at + duration_hours` (null jika permanent)
- Segera kirim notifikasi **peringatan** ke user (berisi alasan, waktu mulai berlaku, durasi).
- **Tanpa cron**: middleware di setiap request memeriksa apakah ada sanction aktif:
  `revoked_at IS NULL AND effective_at <= now() AND (expires_at IS NULL OR expires_at > now())`.
  - Jika ada → balas **403 `ACCOUNT_BLOCKED`** (sertakan `reason`, `expires_at`), hapus semua session user.
  - Login juga ditolak dengan respons yang sama.
- Selama masa peringatan (`now < effective_at`), `GET /me` menyertakan `pending_sanction` `{ reason, effective_at, expires_at, type }` agar frontend menampilkan banner.
- Admin bisa membatalkan sanksi: `DELETE /admin/sanctions/:id` → set `revoked_at` + kirim notifikasi opsional ke user.
- Hanya satu sanksi non-revoked yang aktif/pending per user pada satu waktu (jika sudah ada → 409, atau admin harus cabut dulu).

### 6.14 Notifikasi
Tipe & penerima:

| `type` | Pemicu | Penerima | Payload (jsonb) |
|---|---|---|---|
| `story_rated` | Cerita diberi bintang | Penulis | `story_public_id`, `story_title`, `rating`, `reviewer_label` (nama/Anonim #N) |
| `message_received` | Pesan baru di cerita | Penulis | `story_public_id`, `story_title`, `message_id`, `sender_label` |
| `message_reply` | Balasan atas pesan seseorang | Pemilik pesan induk | `story_public_id`, `message_id`, `sender_label` |
| `report_status_changed` | Status laporan berubah | Pelapor | `report_id`, `from`, `to`, `target_type` |
| `sanction_warning` | Admin memblokir (masa peringatan) | User terkait | `reason`, `effective_at`, `expires_at`, `type` |
| `sanction_revoked` | Sanksi dibatalkan | User terkait | `sanction_id` |
| `report_received` | Laporan baru masuk | **Semua admin** | `report_id`, `target_type`, `reasons` |

- Jangan kirim notifikasi ke diri sendiri.
- Label pengirim harus mengikuti aturan anonim (6.9) — **jangan bocorkan identitas** di payload.
- **Penggabungan (opsional)**: notifikasi `message_received`/`story_rated` untuk cerita yang sama dalam 5 menit boleh digabung dengan penghitung.
- Endpoint: list (cursor), unread-count, tandai satu dibaca, tandai semua dibaca. Opsional SSE `GET /notifications/stream`.
- Frontend memakai polling 30–60 detik pada `unread-count`.

### 6.15 Admin sebagai user
- Admin boleh memberi bintang, mengirim pesan, dan melaporkan, dengan aturan yang sama seperti user (kecuali upload cerita → 403).
- Admin menerima notifikasi `report_received`.

### 6.16 Moderasi konten
- Admin dapat mengubah status cerita (`active | hidden | removed`) dan pesan (`active | removed`) — biasanya sebagai tindak lanjut laporan.
- Cerita `hidden/removed` tidak muncul di list publik dan tidak bisa dibaca; tetap terlihat di dashboard penulis dengan label status.

---

## 7. Desain Database (PostgreSQL)

Gunakan UUID (`gen_random_uuid()`) untuk PK internal; timestamp `timestamptz` default `now()`.

```sql
-- ENUM
CREATE TYPE user_role AS ENUM ('user','admin');
CREATE TYPE story_status AS ENUM ('active','hidden','removed');
CREATE TYPE message_status AS ENUM ('active','removed');
CREATE TYPE report_target AS ENUM ('story','message');
CREATE TYPE report_status AS ENUM ('waiting','processing','done');
CREATE TYPE sanction_type AS ENUM ('temporary','permanent');

-- USERS
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email CITEXT UNIQUE NOT NULL,
  password_hash TEXT,                       -- null jika hanya Google
  google_id TEXT UNIQUE,
  email_verified_at TIMESTAMPTZ,
  display_name TEXT NOT NULL,
  bio TEXT DEFAULT '',
  avatar_key TEXT,                          -- key di R2
  role user_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE email_verification_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,                      -- SHA-256 hash token
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_agent TEXT
);
CREATE INDEX ON sessions(user_id);

-- MASTER DATA
CREATE TABLE genres      (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL);
CREATE TABLE age_ratings (id SERIAL PRIMARY KEY, label TEXT UNIQUE NOT NULL, sort_order INT NOT NULL);

-- STORIES
CREATE TABLE stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id TEXT UNIQUE NOT NULL,           -- nanoid(10)
  author_id UUID NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  age_rating_id INT NOT NULL REFERENCES age_ratings(id),
  pdf_key TEXT NOT NULL,
  pdf_size INT NOT NULL,
  status story_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON stories(author_id);
CREATE INDEX ON stories(status, created_at DESC);

CREATE TABLE story_genres (
  story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
  genre_id INT REFERENCES genres(id),
  PRIMARY KEY (story_id, genre_id)
);
CREATE INDEX ON story_genres(genre_id);

CREATE TABLE story_stats (                  -- denormalisasi
  story_id UUID PRIMARY KEY REFERENCES stories(id) ON DELETE CASCADE,
  view_count INT NOT NULL DEFAULT 0,
  rating_sum INT NOT NULL DEFAULT 0,
  rating_count INT NOT NULL DEFAULT 0,
  message_count INT NOT NULL DEFAULT 0
);

CREATE TABLE story_views (
  story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  first_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, user_id)
);

-- REVIEWS & MESSAGES
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  is_anonymous BOOLEAN NOT NULL,
  anon_number INT,                          -- terisi jika anonim
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (story_id, user_id)
);
CREATE UNIQUE INDEX reviews_anon_unique ON reviews(story_id, anon_number) WHERE anon_number IS NOT NULL;

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  parent_id UUID REFERENCES messages(id),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  is_anonymous BOOLEAN NOT NULL,            -- disalin dari reviews / story
  read_by_author_at TIMESTAMPTZ,
  status message_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON messages(story_id, created_at);
CREATE INDEX ON messages(story_id) WHERE read_by_author_at IS NULL;

-- REPORTS
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES users(id),
  target_type report_target NOT NULL,
  target_id UUID NOT NULL,                  -- stories.id atau messages.id
  reasons TEXT[] NOT NULL,                  -- kode alasan
  note TEXT,
  status report_status NOT NULL DEFAULT 'waiting',
  handled_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reporter_id, target_type, target_id)
);
CREATE INDEX ON reports(status, created_at DESC);

CREATE TABLE report_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  from_status report_status NOT NULL,
  to_status report_status NOT NULL,
  admin_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- SANCTIONS
CREATE TABLE user_sanctions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  admin_id UUID NOT NULL REFERENCES users(id),
  type sanction_type NOT NULL,
  reason TEXT NOT NULL,
  notified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  effective_at TIMESTAMPTZ NOT NULL,        -- notified_at + 30/60 menit
  expires_at TIMESTAMPTZ,                   -- null = permanen
  revoked_at TIMESTAMPTZ
);
CREATE INDEX ON user_sanctions(user_id, effective_at);

-- NOTIFICATIONS
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON notifications(user_id, read_at, created_at DESC);
```

> Ekstensi yang diperlukan: `citext` (dan `pgcrypto` bila `gen_random_uuid` belum tersedia).
> Implementasikan skema ini dalam **Drizzle schema + migrasi drizzle-kit** (bukan SQL manual terpisah).

### 7.1 Data seed (wajib)
**Genre** (minimal): Romansa, Fantasi, Fiksi Ilmiah, Horor, Misteri, Thriller, Petualangan, Drama, Komedi, Slice of Life, Sejarah, Aksi, Religi, Keluarga, Persahabatan, Psikologi, Distopia, Fanfiksi, Inspiratif, Kriminal, Supranatural, Sekolah, Militer, Puisi & Prosa, Lainnya.

**Usia**: Semua Umur (sort 1), 13+ (2), 17+ (3), 21+ (4).

**Admin awal**: dari env `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` (script `seed:admin`, `email_verified_at = now()`).

---

## 8. Daftar Endpoint (Prefix `/api/v1`)

Format respons sukses: `{ "data": ..., "meta"?: { "next_cursor": "..." } }`.
Format error: `{ "error": { "code": "FORBIDDEN", "message": "..." } }`.
Pagination: **cursor-based** (`?cursor=...&limit=20`, default 20, maks 50).

### 8.1 Auth
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/auth/register` | publik | email + password + display_name → kirim email verifikasi |
| POST | `/auth/verify-email` | publik | verifikasi token |
| POST | `/auth/resend-verification` | publik | rate limit ketat |
| POST | `/auth/login` | publik | email + password; tolak jika belum verifikasi / terblokir |
| GET | `/auth/google` | publik | mulai OAuth (set state + PKCE cookie) |
| GET | `/auth/google/callback` | publik | selesai OAuth, buat session |
| POST | `/auth/logout` | login | hapus session |

### 8.2 Profil & Dashboard
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/me` | login | profil, role, `pending_sanction` |
| PATCH | `/me/profile` | login | bio, display_name |
| POST | `/me/avatar/upload-url` | login | presigned PUT |
| POST | `/me/avatar` | login | konfirmasi avatar |
| GET | `/me/dashboard` | user | daftar cerita + statistik (6.10) |
| GET | `/me/reports` | login | laporan yang saya buat |

### 8.3 Cerita
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/genres` | login | master genre |
| GET | `/age-ratings` | login | master usia |
| GET | `/stories` | login | list publik; filter `genre`, `age`, `q`, `sort=newest\|rating` |
| GET | `/stories/:publicId` | login | detail box (serializer anonim) |
| GET | `/stories/:publicId/read` | login | presigned GET + catat view |
| POST | `/stories/upload-url` | user | presigned PUT PDF |
| POST | `/stories` | user | konfirmasi & buat cerita |
| DELETE | `/stories/:id` | penulis | soft delete |
| POST | `/stories/:publicId/messages/read` | penulis | tandai pesan terbaca |

### 8.4 Review & Pesan
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/stories/:publicId/my-identity` | login | `{has_review,is_anonymous,anon_number}` |
| POST | `/stories/:publicId/reviews` | login (bukan penulis) | bintang + `is_anonymous` + `message?` |
| GET | `/stories/:publicId/messages` | login | list pesan (cursor, grup per induk) |
| POST | `/stories/:publicId/messages` | login | pesan/balasan (aturan 6.7) |

### 8.5 Laporan
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/report-reasons` | login | daftar alasan (kode + label) |
| POST | `/reports` | login | `target_type`, `target_id`, `reasons[]`, `note?` |

### 8.6 Notifikasi
| Method | Path | Akses |
|---|---|---|
| GET | `/notifications` | login (cursor) |
| GET | `/notifications/unread-count` | login |
| PATCH | `/notifications/:id/read` | login |
| POST | `/notifications/read-all` | login |
| GET | `/notifications/stream` | login (SSE, opsional) |

### 8.7 Admin (`requireRole('admin')`)
| Method | Path | Keterangan |
|---|---|---|
| GET | `/admin/users` | list + pencarian + filter + cursor |
| GET | `/admin/users/:id` | detail user, riwayat sanksi, jumlah cerita/laporan |
| GET | `/admin/reports` | filter `status`, `target_type` |
| GET | `/admin/reports/:id` | detail + target + history |
| PATCH | `/admin/reports/:id/status` | ubah status (state machine 6.12) |
| POST | `/admin/users/:id/sanctions` | blokir (6.13) |
| DELETE | `/admin/sanctions/:id` | cabut sanksi |
| PATCH | `/admin/stories/:id/status` | `active/hidden/removed` |
| PATCH | `/admin/messages/:id/status` | `active/removed` |
| GET | `/admin/stories/:id` | detail cerita dengan identitas asli penulis |

### 8.8 Health
- `GET /health` — cek hidup (dipakai Render & ping).

---

## 9. Middleware & Lapisan Umum

Urutan hook: `requestId → helmet/cors → rateLimit → session → blockedCheck → role guard → handler`.

- `authenticate`: baca cookie → cari session (hash) → cek expiry → muat user.
- `blockedCheck`: aturan 6.13 (kecualikan `/auth/logout` dan `/health`).
- `requireRole(role)`: 403 jika tidak sesuai.
- `rateLimit`: global longgar; ketat untuk `/auth/login`, `/auth/register`, `/auth/resend-verification`, upload, pesan, laporan.
- Error handler terpusat → format error di Bagian 8.
- Serializer anonim terpusat: `lib/anon-serializer.ts`.

---

## 10. Keamanan

- Otorisasi semua aturan di server.
- CSRF: cookie `SameSite=Lax` + cek header `Origin` pada method pengubah data (POST/PATCH/DELETE) terhadap whitelist `FRONTEND_ORIGIN`.
- CORS: hanya `FRONTEND_ORIGIN`, `credentials: true`.
- Validasi Zod di semua input (body, query, params); batasi panjang string.
- Jangan pernah log password/token/cookie.
- Upload: batas ukuran, cek tipe + magic bytes, nama acak, bucket private, presigned URL singkat.
- Jangan kembalikan pesan error internal ke klien.
- Argon2id untuk password; token verifikasi disimpan sebagai hash.
- Sanitasi: backend menyimpan teks apa adanya (plain text); frontend wajib escape saat render.
- Rate limit sesuai Bagian 9.
- Audit: `report_status_history` dan `user_sanctions` menjadi jejak tindakan admin.
- Secret hanya via environment variable.

---

## 11. Background Jobs (pg-boss)

| Job | Fungsi |
|---|---|
| `send-verification-email` | kirim email verifikasi (retry) |
| `cleanup-expired` | hapus session & token verifikasi kedaluwarsa (harian) |
| `merge-notifications` (opsional) | gabungkan notifikasi sejenis |

> Karena Render free bisa tidur, **semua fitur inti tidak boleh bergantung pada job terjadwal**. Job di atas hanya pelengkap. Blokir berbasis timestamp (6.13).

---

## 12. Backup & Operasional

- GitHub Actions terjadwal (mingguan/harian): `pg_dump` → upload ke bucket R2 terpisah (`backups/`), simpan 14 salinan terakhir.
- `GET /health` untuk monitoring (boleh dipanggil layanan ping gratis agar mengurangi cold start).
- Migrasi dijalankan lewat `drizzle-kit migrate` saat deploy.

---

## 13. Environment Variables

```
NODE_ENV=production
PORT=3000
DATABASE_URL=postgres://...            # Neon (gunakan connection pooler bila tersedia)
FRONTEND_ORIGIN=https://app.example.com
SESSION_COOKIE_NAME=sid
SESSION_TTL_DAYS=30

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
R2_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://api.example.com/api/v1/auth/google/callback

EMAIL_PROVIDER_API_KEY=
EMAIL_FROM=no-reply@example.com
APP_BASE_URL=https://app.example.com

ADMIN_EMAIL=
ADMIN_PASSWORD=
ADMIN_NAME=Admin

MAX_PDF_MB=10
MAX_AVATAR_MB=2
MAX_UPLOADS_PER_DAY=5
```

---

## 14. Struktur Folder

```
src/
  app.ts                     # setup Fastify & plugin
  server.ts                  # entry point
  config/                    # env (Zod), konstanta
  db/
    schema/                  # definisi Drizzle per tabel
    migrations/
    seed/                    # genres, age_ratings, admin
  middleware/                # authenticate, blockedCheck, requireRole
  modules/
    auth/        (routes, service, schema)
    users/
    stories/
    reviews/                 # reviews + messages
    reports/
    notifications/
    admin/
  lib/
    r2.ts                    # S3 client + presign
    mailer.ts                # interface Mailer + implementasi
    anon-serializer.ts
    errors.ts
    cursor.ts
    ids.ts                   # nanoid
  jobs/                      # pg-boss worker
tests/
  anonymity.test.ts
  reviews-rules.test.ts
  reports-state.test.ts
  sanctions.test.ts
  stories-upload.test.ts
.github/workflows/
  ci.yml
  backup.yml
```

---

## 15. Tahapan Pengerjaan (Urut)

1. **Fase 1 — Fondasi**: setup proyek TS + Fastify, config env, Drizzle + migrasi, seed (genre, usia, admin), health, error handler, rate limit, auth (email + verifikasi, Google, session, logout).
2. **Fase 2 — Inti cerita**: master data, upload presigned, buat cerita, link `public_id`, list/detail, baca (presigned GET) + view counter, soft delete.
3. **Fase 3 — Interaksi**: review/bintang, pesan, anonim terkunci, `my-identity`, balasan penulis, serializer anonim, `story_stats`.
4. **Fase 4 — Dashboard & profil**: dashboard statistik, pesan belum dibaca + penandaan, edit bio, avatar.
5. **Fase 5 — Notifikasi**: tabel + service pembuat notifikasi, endpoint list/unread/read, (opsional SSE), integrasi ke semua pemicu.
6. **Fase 6 — Laporan & Admin**: `report-reasons`, buat laporan, state machine, history, notifikasi pelapor & admin, endpoint admin (users, reports, moderasi konten).
7. **Fase 7 — Blokir**: sanctions, masa peringatan, `blockedCheck`, `pending_sanction`, cabut sanksi.
8. **Fase 8 — Hardening & opsional**: test privasi anonim lengkap, rate limit final, backup workflow, CI, dan (opsional) lupa password.

---

## 16. Kriteria Penerimaan (Checklist)

**Auth**
- [ ] Register email → verifikasi → login berhasil; login sebelum verifikasi ditolak.
- [ ] Login Google berhasil; email yang sama tertaut ke akun lama.
- [ ] Logout menghapus session.
- [ ] Role `admin` hanya dari seed.

**Cerita**
- [ ] User bisa upload PDF (≤10 MB, header `%PDF-`) lewat presigned URL; admin ditolak.
- [ ] Tiap upload menghasilkan box baru dengan `public_id` unik.
- [ ] Link box dapat dibuka; belum login → diarahkan login.
- [ ] File PDF tidak pernah publik; hanya presigned GET singkat setelah cek login & blokir.
- [ ] View dihitung unik per user, penulis tidak dihitung.

**Review & pesan**
- [ ] Penulis tidak bisa memberi bintang di ceritanya (403).
- [ ] Review kedua oleh user yang sama ditolak (409).
- [ ] Pesan tanpa review ditolak (`REVIEW_REQUIRED`).
- [ ] Setelah review, user bisa kirim pesan tanpa bintang lagi.
- [ ] Pilihan anonim terkunci; input klien tidak bisa mengubahnya.
- [ ] Penulis hanya bisa kirim pesan sebagai balasan.
- [ ] `story_stats` konsisten setelah operasi.

**Privasi**
- [ ] Tidak ada field identitas (id, nama, email, avatar, bio) bocor pada respons publik untuk konten anonim.
- [ ] Penulis anonim disembunyikan di list, detail, notifikasi, dan laporan publik; admin bisa lihat identitas asli.

**Dashboard**
- [ ] Menampilkan jumlah pembaca, rata-rata bintang, pesan belum dibaca per cerita.
- [ ] Pesan ditandai terbaca saat penulis membuka box.
- [ ] Edit bio dan foto profil berfungsi.

**Laporan**
- [ ] Laporan dengan alasan checklist + catatan tersimpan; duplikat ditolak; melapor milik sendiri ditolak.
- [ ] Transisi `waiting → processing → done` saja; mundur ditolak.
- [ ] Pelapor dapat notifikasi di tiap perubahan status; semua admin dapat notifikasi laporan baru.

**Blokir**
- [ ] Blokir butuh alasan; grace hanya 30/60 menit; durasi jam atau permanen.
- [ ] User dapat notifikasi peringatan saat sanksi dibuat, belum langsung terblokir.
- [ ] Setelah `effective_at`, semua request (dan login) ditolak `ACCOUNT_BLOCKED`; session dihapus.
- [ ] Blokir sementara berakhir otomatis tanpa cron.
- [ ] Admin tidak bisa memblokir diri sendiri/sesama admin; sanksi bisa dicabut.

**Notifikasi**
- [ ] Semua tipe pada 6.14 terkirim ke penerima yang benar dan tidak membocorkan identitas anonim.
- [ ] Unread-count, tandai dibaca, dan tandai semua berfungsi.

**Non-fungsional**
- [ ] Semua input tervalidasi; error terstandar; rate limit aktif.
- [ ] Migrasi & seed berjalan dari database kosong.
- [ ] Test otomatis lulus di CI.
- [ ] Backup terjadwal berjalan.
