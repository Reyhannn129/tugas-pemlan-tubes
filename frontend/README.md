# Frontend Ruang UKM

Next.js App Router dengan dua halaman pembanding rendering:

- `/ssr`: data event dan recruitment diambil server sebelum HTML dikirim.
- `/csr`: skeleton tampil lebih dulu, lalu browser mengambil data melalui `useEffect`.

Jika FastAPI belum berjalan, keduanya memakai data demo publik yang tidak memuat token atau status seleksi privat.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000/ssr` atau `http://localhost:3000/csr`.

Backend diproxy melalui `/api/backend/*` ke `BACKEND_URL` atau `http://127.0.0.1:8000`.
