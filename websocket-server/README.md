# WebSocket Server

Socket.IO service untuk presence, chat, dan kuota publik real-time.

## Menjalankan

```bash
npm install
SECRET_TOKEN=replace-with-local-secret-32-chars-min npm start
```

Server berjalan di `http://localhost:3001`.

## Protocol

- `presence:update`: jumlah pengguna online.
- `connection:status`: status koneksi klien.
- `chat:send`: hanya klien dengan JWT valid.
- `chat:message`: pesan bertimestamp, tanpa token.
- `quota:update`: perubahan kuota publik.
- `server:tick`: snapshot setiap lima detik.

FastAPI mengirim perubahan kuota ke `POST /internal/quota-update` dengan header `X-Internal-Secret`.
