# Deployment Vercel + Render + Supabase

## Hasil akhir

Pengguna membuka satu URL Vercel:

```text
https://<frontend-vercel>.vercel.app
```

Service internal yang dipanggil aplikasi:

- Vercel: frontend Next.js.
- Render: backend FastAPI.
- Render: Socket.IO WebSocket.
- Supabase: PostgreSQL.

Pengguna tidak perlu membuka URL backend, WebSocket, atau Supabase.

## Batas akses asisten

Pembuatan akun GitHub, Supabase, Render, dan Vercel, verifikasi email/OTP, serta pengisian password database harus dilakukan oleh pemilik akun. File deployment dan langkah konfigurasi dapat disiapkan dari repository ini, tetapi credential nyata tidak boleh ditulis ke repository.

## 1. GitHub

1. Buat repository GitHub baru.
2. Pastikan `.env`, `.venv`, `node_modules`, `.next`, database lokal, dan log runtime tidak di-commit.
3. Commit perubahan project yang memang akan dipublikasikan.
4. Push branch yang akan dideploy.

Jangan commit nilai nyata dari:

```text
DATABASE_URL
SECRET_TOKEN
S3_ACCESS_KEY_ID
S3_SECRET_ACCESS_KEY
```

## 2. Supabase PostgreSQL

1. Buat project baru di <https://supabase.com>.
2. Buka **Connect** dan salin connection string PostgreSQL.
3. Jika string memakai `postgresql://`, tambahkan driver SQLAlchemy menjadi `postgresql+psycopg://`.
4. Jalankan migrasi dari komputer lokal menggunakan database Supabase:

```powershell
$env:DATABASE_URL="postgresql+psycopg://..."
.venv\Scripts\Activate.ps1
alembic upgrade head
python -m backend.seed_demo
```

Simpan connection string hanya sebagai environment variable. Jangan memasukkannya ke source code.

## 3. Render

File `render.yaml` mendefinisikan dua service:

- `portal-ukm-api`: FastAPI.
- `portal-ukm-ws`: Socket.IO.

Di Render pilih **New > Blueprint** dan pilih repository GitHub. Jika Blueprint tidak dipakai, buat dua Web Service dengan konfigurasi berikut.

### Backend FastAPI

```text
Root Directory: .
Build Command: pip install -r backend/requirements.txt
Start Command: uvicorn backend.main:app --host 0.0.0.0 --port $PORT
Health Check Path: /health
```

Environment variables:

```env
APP_ENV=production
DATABASE_URL=postgresql+psycopg://...
SECRET_TOKEN=<secret-acak-minimal-32-karakter>
WEBSOCKET_INTERNAL_URL=https://<websocket-render>.onrender.com
```

Catat URL service, misalnya:

```text
https://portal-ukm-api.onrender.com
```

Periksa:

```text
https://portal-ukm-api.onrender.com/health
https://portal-ukm-api.onrender.com/docs
```

### WebSocket Socket.IO

```text
Root Directory: websocket-server
Build Command: npm ci
Start Command: npm start
Health Check Path: /health
```

Environment variable:

```env
SECRET_TOKEN=<nilai-yang-sama-dengan-backend>
```

Catat URL service, misalnya:

```text
https://portal-ukm-ws.onrender.com
```

Periksa:

```text
https://portal-ukm-ws.onrender.com/health
```

`WEBSOCKET_INTERNAL_URL` backend harus menunjuk ke URL WebSocket tanpa path tambahan. Backend memanggil `/internal/quota-update` dan `/internal/notification` secara internal.

## 4. Vercel

1. Import repository GitHub di <https://vercel.com>.
2. Set **Root Directory** menjadi `frontend`.
3. Pilih framework **Next.js**.
4. Tambahkan environment variables berikut pada Production dan Preview bila diperlukan:

```env
BACKEND_URL=https://portal-ukm-api.onrender.com
NEXT_PUBLIC_SOCKET_URL=https://portal-ukm-ws.onrender.com
```

`BACKEND_URL` dipakai oleh SSR dan rewrite Next.js. `NEXT_PUBLIC_SOCKET_URL` dipakai browser untuk koneksi Socket.IO. Jangan menambahkan `DATABASE_URL` ke Vercel.

Setelah deploy, URL publiknya misalnya:

```text
https://portal-ukm.vercel.app
```

## 5. Smoke test production

Buka URL Vercel dan periksa:

1. `/login` dapat dibuka.
2. Login dengan akun demo yang sudah di-seed.
3. `/ssr` dan `/csr` menampilkan event/recruitment dari backend.
4. Panel real-time menunjukkan `Terhubung`.
5. Kirim pesan live chat.
6. Daftarkan atau batalkan event.
7. Login sebagai `pengurus@example.com` dan periksa `/manage`.
8. Buka DevTools Network dan pastikan tidak ada request database langsung dari browser.

Akun demo dari `backend/seed_demo.py`:

```text
alya@example.com / password123
bima@example.com / password123
admin@example.com / password123
pengurus@example.com / password123
```

## Catatan layanan gratis

Render Free dapat menidurkan service ketika idle. Request pertama setelah idle dapat lebih lambat. WebSocket dan backend juga bergantung pada service Render yang aktif. Untuk demo atau tugas kuliah, batasan ini biasanya dapat diterima.
