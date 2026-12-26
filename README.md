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

## Menjalankan backend (baseline)

```bash
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Health check tersedia di `GET /health`.

## Menjalankan frontend

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000/ssr` untuk SSR atau `http://localhost:3000/csr` untuk CSR.

## Struktur

Detail struktur dan tanggung jawab layer ada di `docs/README.md` dan design spec pada `docs/superpowers/specs/`.
