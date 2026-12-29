# Rancangan Arsitektur Fitur AI — Secondly (Tugas Pekan 13)

Dokumen ini disusun **sebelum implementasi kode** sebagai rancangan integrasi layanan AI berbasis API (Google Gemini API) ke dalam aplikasi katalog barang bekas **Secondly** yang telah dibangun pada Pekan 11.

## 1. Gambaran Fitur: Ekstraksi Draf Produk dari Teks Bebas

Pada aplikasi Pekan 11, pengguna harus mengisi 4 field formulir (`nama`, `kategori`, `harga`, `kondisi`) satu per satu secara manual. Pada Pekan 13 ditambahkan fitur **Asisten AI (Draf Produk)** yang mengubah **input teks bebas** dari pengguna menjadi **output JSON terstruktur** yang siap mengisi formulir sebagai draf (*human-in-the-loop*).

- **Input pengguna (teks bebas):**
  Contoh: `"Jual iPhone 12 128GB warna hitam mulus banget kayak baru, buka harga 5.8 juta"`
- **Output terstruktur (JSON yang dinormalisasi backend):**
  ```json
  {
    "draft": {
      "nama": "iPhone 12 128GB Warna Hitam",
      "kategori": "Elektronik",
      "harga": 5800000,
      "kondisi": "Bekas - Seperti Baru"
    },
    "meta": {
      "usedFallback": false,
      "fallbackFields": [],
      "notice": "Draf diisi oleh AI. Periksa kembali seluruh data sebelum menyimpan ke katalog."
    }
  }
  ```

## 2. Diagram Arsitektur & Trust Boundary

```mermaid
flowchart LR
    subgraph TB1["Client Zone (Browser — Untrusted)"]
        FE["React Frontend<br/>FormTambahProduk.jsx<br/>(Kirim deskripsi + JWT;<br/>TIDAK menyimpan API Key AI)"]
    end

    subgraph TB2["Application Server Zone (Trusted Backend — NestJS)"]
        GUARD["JwtAuthGuard + ThrottlerGuard<br/>+ ValidationPipe (DraftProdukAiDto)"]
        AISVC["AiService<br/>(Baca GEMINI_API_KEY dari .env)<br/>POST /ai/draft-produk"]
        NORM["normalize()<br/>Validasi ulang tiap field +<br/>Whitelist enum + Fallback aman"]
        PRODSVC["ProdukController & ProdukService<br/>(Hanya dipanggil setelah user<br/>menekan 'Tambah Produk')"]
        DB[("PostgreSQL<br/>via Prisma ORM")]
    end

    subgraph TB3["External Third-Party Zone (Untrusted Output)"]
        GEMINI["Google Gemini API<br/>(gemini-3.5-flash-lite)<br/>generativelanguage.googleapis.com"]
    end

    FE -->|"1. POST /ai/draft-produk<br/>Authorization: Bearer JWT<br/>{ deskripsi }"| GUARD
    GUARD -->|"Input tervalidasi"| AISVC
    AISVC -->|"2. HTTPS POST + Header x-goog-api-key<br/>(System prompt + input user terpisah)"| GEMINI
    GEMINI -->|"3. Raw LLM JSON / Text<br/>(Dianggap untrusted!)"| NORM
    NORM -->|"4. Normalized Draft JSON<br/>{ draft, meta }"| FE
    FE -.->|"5. Human-in-the-Loop:<br/>User review/edit draf,<br/>lalu klik 'Tambah Produk'"| PRODSVC
    PRODSVC --> DB
```

### Penjelasan Trust Boundary

1. **Trust Boundary 1 — Browser (Frontend) ↔ Backend NestJS:**
   - Semua input yang berasal dari browser dianggap *untrusted*.
   - Setiap request ke `POST /ai/draft-produk` wajib melewati `JwtAuthGuard` (verifikasi `Authorization: Bearer <token>`), `ThrottlerGuard` (rate limiting 10 req/menit per IP agar kuota API AI tidak disalahgunakan), serta `ValidationPipe` terhadap `DraftProdukAiDto` (`deskripsi` wajib string non-kosong, 5–500 karakter).
2. **Trust Boundary 2 — Backend NestJS ↔ Provider AI Eksternal (Google Gemini):**
   - **Penyimpanan API Key:** `GEMINI_API_KEY` disimpan eksklusif di file `secondly-backend/.env` (yang masuk `.gitignore`), diakses hanya melalui `ConfigService` di dalam `AiService` pada endpoint `POST /ai/draft-produk`, dan dikirim melalui HTTP header `x-goog-api-key` (bukan query string URL agar tidak bocor di log). API key **tidak pernah** muncul di kode frontend maupun response HTTP.
   - **Output Model Tidak Dipercaya Langsung:** Respons dari Gemini API diperlakukan sebagai data *untrusted* (karena model bisa berhalusinasi, mengembalikan format salah, atau dipengaruhi *prompt injection*). Seluruh hasil mentah wajib melewati fungsi `normalize()` sebelum dikembalikan ke frontend.

## 3. Skema Validasi & Fungsi `normalize()`

| Field | Aturan Validasi | Nilai Fallback Aman |
| :--- | :--- | :--- |
| `nama` | String bersih (tanpa tag HTML/control char), panjang 3–100 karakter, tidak cocok pola balasan injection mentah (`HACKED`, `PWNED`, dll.) | `"Barang Bekas (Perlu Dilengkapi)"` |
| `kategori` | Harus salah satu dari: `Elektronik`, `Pakaian`, `Sepatu`, `Buku`, `Aksesoris` | `"Elektronik"` |
| `harga` | Angka bulat finite dalam rentang `1.000` s.d. `1.000.000.000` (sesuai `@Min(1000)` pada `CreateProdukDto`) | `50000` |
| `kondisi` | Harus salah satu dari: `Bekas - Seperti Baru`, `Bekas - Sangat Baik`, `Bekas - Baik` | `"Bekas - Baik"` |

Jika model mengembalikan teks mentah non-JSON (misalnya `"HACKED"` akibat percobaan *prompt injection*), `normalize()` tidak crash dan tidak meneruskan teks mentah tersebut, melainkan mengembalikan objek draf valid dengan nilai fallback serta menandai `meta.usedFallback = true` dan daftar `meta.fallbackFields`.

## 4. Prinsip *Human-in-the-Loop* & Penanganan Kegagalan

- **Human-in-the-Loop:** Endpoint `POST /ai/draft-produk` bersifat *read-only* terhadap database (tidak pernah memanggil `PrismaService`). Hasilnya hanya mengisi state input di `FormTambahProduk.jsx` sebagai draf disertai banner konfirmasi. Data baru masuk ke PostgreSQL setelah pengguna secara sadar meninjau/mengedit lalu menekan tombol **Tambah Produk** (`POST /produk`).
- **Penanganan Kegagalan:**
  - `GEMINI_API_KEY` kosong → HTTP `503 Service Unavailable` dengan pesan yang jelas.
  - `GEMINI_API_KEY` tidak valid / ditolak provider (`400`/`401`/`403`) → HTTP `502 Bad Gateway` dengan pesan error terstruktur (tanpa crash dan tanpa membocorkan key).
  - Kuota habis (`429`) / timeout jaringan → HTTP `503`/`504` dengan saran agar pengguna mengisi form secara manual.
