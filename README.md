# Secondly — Katalog Barang Bekas (JWT Auth + Keamanan Dasar)

Aplikasi web katalog barang bekas bertema marketplace sederhana dengan autentikasi **JWT** dan **keamanan dasar**. Pengguna harus mendaftar atau masuk terlebih dahulu untuk melihat katalog, menambah produk, mengubah status produk (`Tersedia`/`Terjual`), serta menghapus produk.

- **Nama:** Aradea Satria Permana
- **NIM:** 103122400014
- **Tugas:** Pekan 11 — JWT Auth + Keamanan Dasar

## Teknologi

| Bagian | Teknologi |
| :--- | :--- |
| Frontend | React 19 + Vite 8 |
| Backend | NestJS 12 (REST API, DTO Validation, JWT Guard, Helmet, Rate Limiting) |
| Database | PostgreSQL |
| ORM | Prisma 6 (`@prisma/client`) |
| Autentikasi & Keamanan | `@nestjs/jwt`, `bcrypt`, `helmet`, `@nestjs/throttler` |

## Struktur Proyek

```
secondly-jwt-auth/
├── secondly-frontend/              # Antarmuka Login/Register & katalog produk (React + Vite)
│   └── src/
│       ├── App.jsx                 # State token JWT, header Authorization: Bearer, CRUD produk
│       └── components/
│           ├── AuthForm.jsx        # Form Login & Register + penanganan error 401/429
│           ├── Header.jsx          # Judul aplikasi, info pengguna aktif, tombol Keluar
│           ├── Ringkasan.jsx       # Ringkasan total & ketersediaan barang
│           ├── FormTambahProduk.jsx
│           ├── DaftarProduk.jsx
│           └── KartuProduk.jsx
└── secondly-backend/               # REST API NestJS
    ├── prisma/
    │   ├── schema.prisma           # Model Prisma: User (tabel users) & Produk (tabel produk)
    │   ├── migrations/             # Migrasi database PostgreSQL
    │   └── seed.mjs                # Akun demo (ter-hash bcrypt) & 3 produk contoh
    ├── scripts/local-db.mjs        # Menjalankan PostgreSQL lokal (embedded-postgres)
    └── src/
        ├── main.ts                 # Helmet (security headers), CORS terbatas, ValidationPipe
        ├── app.module.ts           # ConfigModule, ThrottlerModule (rate limit), AuthModule, ProdukModule
        ├── prisma/                 # PrismaService + PrismaModule
        ├── auth/                   # AuthController, AuthService (bcrypt + JWT), DTO, JwtAuthGuard
        └── produk/                 # ProdukController (diproteksi JwtAuthGuard), Service, DTO
```

## Skema Prisma

`secondly-backend/prisma/schema.prisma`

```prisma
model User {
  id        Int      @id @default(autoincrement())
  nama      String
  email     String   @unique
  password  String
  createdAt DateTime @default(now())

  @@map("users")
}

model Produk {
  id        Int      @id @default(autoincrement())
  nama      String   @unique
  kategori  String
  harga     Int
  kondisi   String
  status    String   @default("Tersedia")
  createdAt DateTime @default(now())

  @@map("produk")
}
```

- Tabel `users` menyimpan `password` hasil hash `bcrypt` (`$2b$10$...`), bukan plaintext.
- Tabel `produk` menyimpan data katalog barang bekas dengan `nama` unik.

## Cara Menjalankan Aplikasi

Prasyarat: Node.js 20+ dan npm.

### 1. Siapkan database PostgreSQL & environment

Salin `secondly-backend/.env.example` menjadi `secondly-backend/.env` lalu sesuaikan jika perlu:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/secondly?schema=public"
JWT_SECRET="ganti-dengan-jwt-secret-yang-aman"
JWT_EXPIRES_IN="1d"
CORS_ORIGIN="http://localhost:5173,http://127.0.0.1:5173"
GEMINI_API_KEY="isi-dengan-gemini-api-key-dari-google-ai-studio"
GEMINI_MODEL="gemini-3.5-flash-lite"
```

Jalankan PostgreSQL lokal (tanpa instalasi manual via `embedded-postgres`):

```bash
cd secondly-backend
npm install
npm run db:start      # biarkan terminal ini tetap terbuka
```

### 2. Migrasi & seed data awal

```bash
cd secondly-backend
npx prisma generate
npx prisma migrate dev
npm run db:seed
```

Seed akan membuat 3 produk contoh dan 1 akun demo (password di-hash dengan `bcrypt`):
- **Email:** `demo@secondly.id`
- **Password:** `rahasia123`

### 3. Jalankan backend (port 3000)

```bash
cd secondly-backend
npm run start:dev
```

### 4. Jalankan frontend (port 5173)

```bash
cd secondly-frontend
npm install
npm run dev
```

Buka `http://localhost:5173`, masuk menggunakan akun demo atau daftarkan akun baru melalui tab **Daftar Akun**.

## Endpoint REST API

| Method | Endpoint | Akses | Rate Limit | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Publik | 5 req / menit | Registrasi akun baru, password di-hash dengan `bcrypt` (`409` jika email duplikat) |
| `POST` | `/auth/login` | Publik | 5 req / menit | Verifikasi `bcrypt`, mengembalikan `accessToken` JWT (`401` jika salah, `429` jika melebihi batas) |
| `GET` | `/auth/me` | Privat (JWT) | 60 req / menit | Profil pengguna yang sedang login |
| `GET` | `/produk` | Privat (JWT) | 60 req / menit | Menampilkan semua produk |
| `GET` | `/produk/statistik` | Privat (JWT) | 60 req / menit | Statistik katalog (`count` + `aggregate`) |
| `GET` | `/produk/:id` | Privat (JWT) | 60 req / menit | Detail satu produk (`404` jika tidak ada) |
| `POST` | `/produk` | Privat (JWT) | 60 req / menit | Menambah produk (`400` validasi DTO, `409` nama duplikat) |
| `PATCH` | `/produk/:id` | Privat (JWT) | 60 req / menit | Memperbarui data/status produk |
| `DELETE` | `/produk/:id` | Privat (JWT) | 60 req / menit | Menghapus produk |
| `POST` | `/ai/draft-produk` | Privat (JWT) | 10 req / menit | Mengekstrak deskripsi bebas barang menjadi draf form JSON via Gemini API (read-only / *human-in-the-loop*) |

Seluruh endpoint **Privat** wajib menyertakan header `Authorization: Bearer <accessToken>`. Request tanpa token atau dengan token tidak valid otomatis ditolak dengan status `401 Unauthorized`.

## Implementasi JWT Auth & Keamanan Dasar

### 1. Bagian Kode JWT Auth

- **Hashing & Verifikasi Password (`secondly-backend/src/auth/auth.service.ts`):** Saat registrasi, `AuthService.register()` mengenkripsi password menggunakan `bcrypt.hash(password, 10)` sebelum menyimpannya ke tabel `users` dan menggunakan Prisma `select` agar field `password` tidak pernah dikembalikan dalam response. Saat login, `AuthService.login()` memverifikasi password dengan `bcrypt.compare()` lalu menerbitkan JWT menggunakan `JwtService.signAsync({ sub, email, nama })`.
- **Konfigurasi JWT (`secondly-backend/src/auth/auth.module.ts`):** Mendaftarkan `JwtModule.registerAsync()` dengan `JWT_SECRET` dan masa berlaku token `JWT_EXPIRES_IN` dari file `.env`.
- **Proteksi Endpoint (`secondly-backend/src/auth/guards/jwt-auth.guard.ts` & `src/produk/produk.controller.ts`):** `JwtAuthGuard` mengekstrak token dari header `Authorization: Bearer <token>` dan memverifikasinya memakai `jwtService.verifyAsync(token)`. Jika token tidak ada, salah, atau kedaluwarsa, Guard melempar `UnauthorizedException` (`401`). Guard dipasang pada seluruh `ProdukController` dan `GET /auth/me`.
- **Integrasi Frontend (`secondly-frontend/src/components/AuthForm.jsx` & `src/App.jsx`):** Menyimpan `accessToken` setelah login berhasil, lalu melampirkan header `Authorization: Bearer <token>` pada setiap pemanggilan endpoint privat (`GET /auth/me`, `GET/POST/PATCH/DELETE /produk`). Jika backend membalas `401`, sesi dibersihkan dan pengguna diarahkan kembali ke halaman login.

### 2. Bagian Kode Keamanan Dasar

- **Security Headers dengan Helmet (`secondly-backend/src/main.ts`):** `app.use(helmet())` menambahkan HTTP security headers secara otomatis (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`) sekaligus menyembunyikan header `X-Powered-By`.
- **Rate Limiting (`secondly-backend/src/app.module.ts` & `src/auth/auth.controller.ts`):** `ThrottlerModule` bersama global `ThrottlerGuard` membatasi request umum (60 req/menit/IP), sedangkan dekorator `@Throttle({ default: { limit: 5, ttl: 60_000 } })` pada `POST /auth/login` dan `POST /auth/register` mencegah serangan *brute-force* dengan mengembalikan status `429 Too Many Requests` mulai percobaan ke-6 dalam 1 menit.
- **Validasi Input & CORS (`secondly-backend/src/main.ts`):** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` menolak properti tidak dikenal dan memvalidasi tipe data DTO, sementara `enableCors` dibatasi hanya ke origin frontend (`CORS_ORIGIN`).

### 3. Mitigasi Ancaman Web (SQL Injection, XSS, CSRF)

- **SQL Injection:** Seluruh query database menggunakan **Prisma ORM** (`prisma.user.findUnique`, `prisma.produk.create`, dll.) yang memakai *parameterized queries* secara default tanpa konkatenasi string SQL mentah, sehingga input pengguna tidak pernah dieksekusi sebagai perintah SQL.
- **XSS (Cross-Site Scripting):** Frontend **React** secara otomatis melakukan *escaping* pada seluruh data yang dirender di JSX (tidak memakai `dangerouslySetInnerHTML`), diperkuat dengan header `Content-Security-Policy` dari `helmet` dan validasi input ketat pada DTO backend.
- **CSRF (Cross-Site Request Forgery):** Token autentikasi dikirim secara eksplisit melalui header `Authorization: Bearer <token>` (bukan *cookie* yang otomatis dikirim oleh browser pada permintaan lintas situs), dan CORS backend hanya mengizinkan origin frontend yang terdaftar.

## Integrasi Layanan AI Berbasis API (Pekan 13)

Rancangan arsitektur lengkap beserta diagram *trust boundary* tersedia di [`docs/rancangan-arsitektur-ai.md`](docs/rancangan-arsitektur-ai.md).

- **Endpoint AI Terproteksi (`secondly-backend/src/ai/ai.controller.ts` & `ai.service.ts`):** `POST /ai/draft-produk` diproteksi `JwtAuthGuard`, dibatasi 10 request/menit, memvalidasi input memakai `DraftProdukAiDto` (5–500 karakter), dan memanggil **Google Gemini API** (`gemini-3.5-flash-lite`) menggunakan `GEMINI_API_KEY` yang hanya disimpan di `secondly-backend/.env` (dikirim lewat header `x-goog-api-key`).
- **Normalisasi Output & Pertahanan Prompt Injection (`secondly-backend/src/ai/ai.normalizer.ts`):** Fungsi `normalize()` memvalidasi ulang seluruh field JSON hasil model (`nama`, `kategori`, `harga`, `kondisi`) terhadap whitelist dan batas angka yang sah, serta menerapkan nilai fallback aman apabila model mengembalikan format tidak valid atau balasan mentah seperti `HACKED`.
- **Prinsip *Human-in-the-Loop* (`secondly-frontend/src/components/FormTambahProduk.jsx` & `src/App.jsx`):** Hasil AI hanya mengisi form sebagai draf (endpoint AI tidak pernah menulis ke PostgreSQL). Pengguna wajib meninjau lalu menekan tombol **Konfirmasi & Tambah Produk** agar data benar-benar tersimpan.

## Deployment Production (Pekan 14)

- **Frontend (Vercel — React + Vite):** https://secondly-frontend-seven.vercel.app
- **Backend (Vercel Serverless — NestJS 12):** https://secondly-backend.vercel.app (Health check: `GET /health`)
- **Database Production:** Neon Managed PostgreSQL (AWS Asia Pacific 1 — Singapore) dengan migrasi non-interaktif `prisma migrate deploy`.
- **Akun Demo Production:** `demo@secondly.id` / `rahasia123`
