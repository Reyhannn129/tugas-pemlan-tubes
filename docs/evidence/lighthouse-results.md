# Hasil Lighthouse — Fast 3G

Audit dilakukan pada **production build Next.js** menggunakan Lighthouse CLI dan Chrome headless. Konfigurasi audit memakai emulasi mobile dengan `--throttling-method=devtools` (Fast 3G).

Tanggal audit: 28 Desember 2026.

## Hasil

| Route | FCP | LCP | Performance Score | Data mentah |
|---|---:|---:|---:|---|
| `/csr` | 1,7 s | 1,7 s | 96/100 | `lighthouse-csr.json` |
| `/ssr` | 2,3 s | 2,3 s | 92/100 | `lighthouse-ssr.json` |

## Analisis

- **CSR** mendapatkan score 96/100. Halaman awal dirender oleh browser dan data portal diambil setelah JavaScript berjalan. Pada audit ini FCP dan LCP tercatat 1,7 detik.
- **SSR** mendapatkan score 92/100. Data portal sudah disiapkan pada server sebelum HTML dikirim. Namun request SSR dan pemrosesan data server menghasilkan FCP/LCP 2,3 detik pada kondisi audit ini.
- Selisih score adalah 4 poin dan selisih FCP/LCP adalah 0,6 detik. Hasil ini hanya berlaku untuk run audit ini; Lighthouse dapat berubah berdasarkan beban mesin, cache, dan kondisi server.
- CSR dan SSR tetap memiliki trade-off: CSR memprioritaskan shell interaktif lalu mengambil data di browser, sedangkan SSR memprioritaskan HTML berisi data sejak awal. Angka benchmark ini tidak menggantikan pengujian UX pada perangkat pengguna nyata.

## Cara reproduksi

```powershell
$env:CHROME_PATH="C:\Users\Reyhan\Downloads\TUBES PEMLAN PRAK\chrome\win64-159.0.8154.112\chrome-win64\chrome.exe"
cd frontend
npx lighthouse http://127.0.0.1:3000/csr --only-categories=performance --form-factor=mobile --throttling-method=devtools --output=json --output-path=../docs/evidence/lighthouse-csr.json
npx lighthouse http://127.0.0.1:3000/ssr --only-categories=performance --form-factor=mobile --throttling-method=devtools --output=json --output-path=../docs/evidence/lighthouse-ssr.json
```
