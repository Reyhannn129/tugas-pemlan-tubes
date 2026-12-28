# Portal Event dan Open Recruitment UKM Kampus

Portal web untuk event dan open recruitment UKM kampus dengan seleksi bertahap, kuota real-time, audit log, dan evaluasi AI sebagai rekomendasi.

## Status

Tahap 6 — Frontend Next.js dengan CSR, SSR, dark mode, dan tampilan responsif.

## Layanan

- `frontend/`: Next.js App Router, Tailwind CSS, dan komponen UI.
- `backend/`: FastAPI, business logic, repository, autentikasi, audit log, dan evaluator.
- `websocket-server/`: Node.js + Socket.IO untuk fitur real-time.
- `database/migrations/`: migrasi Alembic PostgreSQL.
- `docs/`: spesifikasi, rencana, dan bukti proyek.
- `logs/`: log JSONL runtime; jangan simpan secret, password, atau token.

## Prasyarat

- Python 3.11+
- Node.js 20+
- PostgreSQL 15+
- Git

## Konfigurasi lokal

Salin `.env.example` menjadi `.env`, lalu isi nilai lokal. File `.env` diabaikan Git dan tidak boleh di-commit.

### Object storage dokumen

Dokumen lamaran baru tidak diunggah melalui portal. Dokumen lama tetap menggunakan storage S3-compatible untuk arsip dan download jika konfigurasinya tersedia; isi variabel `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, dan `S3_PRESIGNED_URL_TTL_SECONDS` hanya jika arsip lama perlu diakses.

Contoh lokal MinIO: jalankan MinIO pada `http://127.0.0.1:9000`, buat bucket `ukm-documents`, lalu salin variabel S3 dari `.env.example`. Credential S3 hanya dipakai backend; browser menerima URL download sementara.

### Menghubungkan PostgreSQL ke backend

Backend tidak terhubung langsung ke database dari browser. Alurnya adalah `Next.js -> FastAPI -> SQLAlchemy/psycopg -> PostgreSQL`. `DATABASE_URL` hanya dibaca oleh backend dan tidak boleh diberi prefix `NEXT_PUBLIC_`.

Jalankan dari folder utama proyek pada PowerShell:

```powershell
# Jika ada DATABASE_URL lama dari environment Windows, hapus agar .env dipakai.
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue

# Pastikan database PostgreSQL ukm_portal sudah dibuat.
# Jalankan ini dari psql/pgAdmin jika database belum ada:
# CREATE DATABASE ukm_portal;

.venv\Scripts\Activate.ps1
alembic upgrade head
python -m backend.seed_demo
```

Urutan pemeriksaan koneksi:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/api/v1/portal
```

Respons kedua harus memuat data event dan recruitment dari PostgreSQL. Setelah itu jalankan frontend dan buka `http://localhost:3000/ssr` atau `http://localhost:3000/csr`. SSR mengambil data melalui `BACKEND_URL`; CSR memakai proxy Next.js `/api/backend/v1`, bukan koneksi langsung ke PostgreSQL.

Jika `DATABASE_URL` sengaja diberikan dari environment deployment, nilainya akan diprioritaskan oleh `python-dotenv` dibanding `.env`. Pastikan nilainya memakai driver PostgreSQL, misalnya `postgresql+psycopg://...`, bukan `sqlite:///...`.

## Menjalankan backend (baseline)

```bash
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Health check tersedia di `GET /health`.

## Menjalankan seluruh layanan lokal

Jalankan setiap layanan pada terminal terpisah dari folder utama proyek.

Backend FastAPI:

```powershell
.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload
```

WebSocket Socket.IO:

```powershell
$env:SECRET_TOKEN="local-development-secret-32chars"
cd websocket-server
npm install
npm run dev
```

Nilai `SECRET_TOKEN` WebSocket harus sama dengan `SECRET_TOKEN` pada file `.env` backend.

Frontend Next.js:

```powershell
cd frontend
npm install
npm run dev
```

URL layanan default:

- Frontend: `http://localhost:3000`
- Backend API dan Swagger: `http://localhost:8000/docs`
- WebSocket health check: `http://localhost:3001/health`

Halaman aplikasi:

- `/login` dan `/register`: autentikasi mahasiswa
- `/ssr` atau `/csr`: portal event dan recruitment
- `/applications`: status lamaran mahasiswa
- `/manage`: panel UKM/admin

## Menjalankan frontend

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000/ssr` untuk SSR atau `http://localhost:3000/csr` untuk CSR.

## Struktur

Detail struktur dan tanggung jawab layer ada di `docs/README.md` dan design spec pada `docs/superpowers/specs/`.

## Deployment

Panduan hosting Vercel + Render + Supabase ada di [`docs/deployment.md`](docs/deployment.md).
