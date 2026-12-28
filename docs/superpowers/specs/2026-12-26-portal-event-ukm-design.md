# Portal Event dan Open Recruitment UKM Kampus — Design Spec

**Status:** Disetujui untuk tahap 1
**Versi:** 1.1
**Tanggal:** 2026-12-26

## 1. Ringkasan

Portal web terpusat untuk publikasi event dan open recruitment UKM kampus. Mahasiswa dapat mendaftar dan memantau status. Pengurus UKM mengelola event, divisi, recruitment, kuota, seleksi, evaluasi, dan laporan. Admin mengelola UKM, pengguna, serta audit log.

Arsitektur yang dipilih adalah modular monolith berlapis dengan FastAPI sebagai backend, Next.js sebagai frontend, Node.js + Socket.IO sebagai server real-time, dan PostgreSQL sebagai database utama.

## 2. Keputusan domain

Pendaftaran event dan recruitment dipisahkan:

- `event_registrations`: unik pada `(user_id, event_id)`; status `registered` atau `cancelled`; memiliki kuota per event.
- Saat mahasiswa mendaftar ulang setelah `cancelled`, service mengaktifkan kembali baris lama menjadi `registered`; sistem tidak membuat baris baru.
- `ukm_members (user_id, ukm_id)` menghubungkan pengurus dengan UKM yang boleh dikelolanya.
- `recruitment_divisions (recruitment_id, division_id, quota, accepted_count)` menyimpan kuota yang spesifik untuk satu periode recruitment.
- `applications`: unik pada `(user_id, recruitment_id)`; menunjuk ke satu `recruitment_division`; status internal `berkas`, `wawancara`, `diterima`, atau `ditolak`.
- `evaluations`: hanya memiliki relasi ke `applications`.

Aturan deadline dan duplikat dibagikan melalui business logic. Kuota event dicek saat mahasiswa mendaftar. Kuota recruitment division tidak dicek saat mahasiswa mengirim aplikasi; kuota tersebut dicek secara atomik saat pengurus memindahkan aplikasi ke `diterima`.

Status aplikasi boleh berpindah dari `berkas` ke `ditolak` secara langsung. Transisi lain yang valid adalah `berkas -> wawancara`, `wawancara -> diterima`, dan `wawancara -> ditolak`. Status `diterima` dan `ditolak` bersifat terminal.

`recruitments.announced_at` mengontrol visibilitas keputusan. Sebelum nilainya terisi, pengurus/admin dapat melihat status internal, tetapi endpoint mahasiswa memetakan `diterima/ditolak` menjadi `menunggu_pengumuman`. Setelah diumumkan, status keputusan ditampilkan. API mahasiswa dan WebSocket juga tidak mengirim `accepted_count` atau metrik yang dapat menurunkan nilai `accepted_count` sebelum `announced_at` terisi.

## 3. Tujuan dan masalah

Informasi event dan recruitment yang tersebar menyebabkan duplikasi pendaftaran, overbooking, status seleksi yang tidak transparan, dan sulitnya audit aktivitas. Portal menyatukan proses tersebut, mencegah pendaftaran tidak valid, menyediakan seleksi bertahap, dan menampilkan kuota secara real-time.

## 4. Peran pengguna

| Peran | Tanggung jawab |
|---|---|
| Mahasiswa | Registrasi, login, melihat event/recruitment, mendaftar, memantau kuota dan status |
| Pengurus UKM | CRUD event, divisi, recruitment, kuota, seleksi, evaluasi, laporan |
| Admin | Kelola pengguna dan UKM, audit log, dashboard sistem |

## 5. Functional requirements

1. Autentikasi, password hashing, dan role-based authorization.
2. Pengurus hanya dapat mengelola UKM yang memiliki relasi aktif pada `ukm_members`.
3. CRUD event dengan deadline, lokasi, waktu, deskripsi, dan kuota.
4. Registrasi event dengan status `registered/cancelled` dan unique constraint.
5. Registrasi ulang event mengaktifkan kembali baris `cancelled`.
6. CRUD recruitment dan divisi.
7. Konfigurasi kuota per periode melalui `recruitment_divisions`.
8. Aplikasi recruitment memilih tepat satu `recruitment_division` dan memiliki unique constraint.
9. Seleksi berurutan: `berkas -> wawancara -> diterima/ditolak`, dengan penolakan langsung dari `berkas` diperbolehkan.
10. Keputusan `diterima/ditolak` tidak terlihat oleh mahasiswa sebelum `announced_at` terisi.
11. Penolakan pendaftaran duplikat atau setelah deadline; kuota event dicek saat mahasiswa mendaftar.
12. Kuota recruitment division dicek saat pengurus menerima aplikasi, bukan saat mahasiswa mengirim aplikasi.
13. Transaksi/locking database menjaga event quota dan recruitment accepted count dari request bersamaan.
14. AI evaluator dengan `GradingSummary(grade, similarity_score, notes)` sebagai rekomendasi saja.
15. Retry maksimal 3 kali setelah percobaan awal dengan jeda 1, 2, dan 4 detik; fallback lokal diberi tanda `fallback`.
16. Dashboard statistik dan laporan.
17. Audit log runtime dan penyimpanan permanen.
18. WebSocket untuk pengguna online, pesan bertimestamp, riwayat, status koneksi, push 5 detik, dan kuota real-time tanpa membocorkan `accepted_count` sebelum pengumuman.
19. Halaman `/csr` dan `/ssr` dengan data/komponen setara.

## 6. Non-functional requirements

- Validasi backend dan Pydantic pada setiap field API.
- ORM/parameterized query, CORS terbatas, secret dari environment variable.
- Error validasi, bisnis, dan sistem dibedakan; detail internal tidak dibocorkan.
- Layered architecture: `presentation`, `business_logic`, `data_access`.
- Constructor injection untuk evaluator, notifier, repository, dan tracker.
- Pytest, Vitest, serta GitHub Actions untuk lint, test, dan build.
- UI responsif, dark mode, progress kuota, countdown, filter, pencarian, form bertahap, timeline, kartu evaluasi, dan skeleton loading.

## 7. Keputusan PostgreSQL

PostgreSQL dipilih karena mendukung foreign key dan unique constraint untuk integritas relasi, transaksi dan row-level locking untuk perlindungan kuota, indeks dan agregasi untuk laporan, serta integrasi langsung dengan SQLAlchemy dan Alembic.

## 8. Ruang lingkup dan batasan

Termasuk: tiga role, CRUD UKM/divisi/event/recruitment, dua alur pendaftaran, seleksi, AI mock, retry/fallback, audit log, REST API, WebSocket, CSR/SSR, testing, CI, dan dokumentasi.

Tidak termasuk: pembayaran, integrasi email/WhatsApp nyata, training model AI, absensi event, aplikasi native, dan multi-kampus.

## 9. Arsitektur

```mermaid
flowchart LR
    Next[Next.js App Router] -->|REST, SSR, CSR| API[FastAPI]
    Next -->|Socket.IO client| WS[Node.js Socket.IO]
    API --> PG[(PostgreSQL)]
    API -->|secured internal endpoint| WS
    API --> L[Layered backend]
    L --> P[presentation]
    L --> B[business_logic]
    L --> D[data_access]
```

## 10. Use Case Diagram

```mermaid
flowchart LR
    M[Mahasiswa]
    P[Pengurus UKM]
    A[Admin]
    W[WebSocket Server]
    AI[AI Evaluator]

    M --> U1[Registrasi dan login]
    M --> U2[Lihat event dan recruitment]
    M --> U3[Daftar event]
    M --> U4[Ajukan aplikasi recruitment]
    M --> U5[Lihat status dan kuota]
    M --> U6[Lihat rekomendasi evaluasi]
    P --> U7[CRUD event UKM yang diizinkan]
    P --> U8[CRUD divisi UKM yang diizinkan]
    P --> U9[CRUD recruitment]
    P --> U10[Kelola kuota recruitment]
    P --> U11[Seleksi pendaftar]
    P --> U12[Publikasikan pengumuman]
    P --> U13[Lihat laporan]
    A --> U14[Kelola pengguna]
    A --> U15[Kelola UKM dan anggota]
    A --> U16[Lihat audit log]
    A --> U17[Lihat dashboard sistem]
    U3 --> V[Validasi deadline, duplikat, kuota]
    U4 --> V
    U11 --> AI
    U3 --> W
    U4 --> W
```

## 11. Class Diagram

```mermaid
classDiagram
    class User
    class UKM
    class UKMMember
    class Division
    class Event
    class EventRegistration
    class Recruitment
    class RecruitmentDivision {
      +UUID recruitment_id
      +UUID division_id
      +int quota
      +int accepted_count
    }
    class Application
    class Evaluation
    class IApplicationRule {
      <<interface>>
      +validate_deadline()
      +validate_duplicate()
      +validate_quota()
    }
    class RegistrationService {
      +register_event()
      +cancel_event()
    }
    class ApplicationService {
      +submit_application()
      +advance_status()
      +reject_application()
    }
    class IAIEvaluator {
      <<interface>>
      +evaluate(application) GradingSummary
    }
    class MockAIEvaluator
    class FallbackEvaluator
    class EvaluationService {
      +evaluate(application, evaluator)
    }
    class ILogTracker {
      <<interface>>
      +record_log(entry)
      +get_frequency_by_status()
    }
    class MemoryLogTracker
    class INotifier {
      <<interface>>
      +notify(message)
    }
    class InAppNotifier
    class EmailNotifier
    class WhatsAppNotifier
    class NotificationService {
      +send(notifier, message)
    }
    class IReportGenerator {
      <<interface>>
      +generate(data)
    }
    class IDataExporter {
      <<interface>>
      +export(report)
    }
    class DataProcessor {
      +process(data)
    }
    class ReportGenerator
    class DataExporter
    class DataRepository {
      +save(data)
      +find(query)
    }

    User "1" --> "*" UKMMember
    UKM "1" --> "*" UKMMember
    User "1" --> "*" EventRegistration
    Event "1" --> "*" EventRegistration
    UKM "1" --> "*" Event
    UKM "1" --> "*" Division
    UKM "1" --> "*" Recruitment
    Recruitment "1" --> "*" RecruitmentDivision
    Division "1" --> "*" RecruitmentDivision
    RecruitmentDivision "1" --> "*" Application
    User "1" --> "*" Application
    Application "1" --> "*" Evaluation
    RegistrationService --> IApplicationRule : depends on
    ApplicationService --> IApplicationRule : depends on
    EvaluationService --> IAIEvaluator
    MockAIEvaluator ..|> IAIEvaluator
    FallbackEvaluator ..|> IAIEvaluator
    EvaluationService --> FallbackEvaluator
    MemoryLogTracker ..|> ILogTracker
    InAppNotifier ..|> INotifier
    EmailNotifier ..|> INotifier
    WhatsAppNotifier ..|> INotifier
    NotificationService --> INotifier : depends on
    ReportGenerator ..|> IReportGenerator
    DataExporter ..|> IDataExporter
    DataProcessor --> DataRepository : depends on
    ReportGenerator --> DataProcessor : consumes
```

`RegistrationService` dan `ApplicationService` bergantung pada `IApplicationRule` melalui dependency injection; keduanya tidak mengimplementasikan interface tersebut. `NotificationService` memanggil `INotifier.notify()` tanpa `isinstance()`, sehingga semua notifier dapat diuji melalui caller yang sama. `DataProcessor`, `ReportGenerator`, dan `DataRepository` memiliki tanggung jawab terpisah.


## 12. ERD

```mermaid
erDiagram
    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        string role
        datetime deleted_at
        datetime created_at
    }
    UKM {
        uuid id PK
        string name UK
        string description
        datetime deleted_at
        datetime created_at
    }
    UKM_MEMBERS {
        uuid user_id PK,FK
        uuid ukm_id PK,FK
        datetime deleted_at
        datetime created_at
    }
    DIVISIONS {
        uuid id PK
        uuid ukm_id FK
        string name
        datetime deleted_at
        datetime created_at
    }
    EVENTS {
        uuid id PK
        uuid ukm_id FK
        string title
        text description
        datetime starts_at
        string location
        datetime deadline
        int quota
        int registered_count
        datetime deleted_at
        string status
    }
    EVENT_REGISTRATIONS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        uuid registration_token UK
        string status
        datetime created_at
        datetime cancelled_at
    }
    RECRUITMENTS {
        uuid id PK
        uuid ukm_id FK
        string title
        text description
        datetime deadline
        datetime announced_at
        datetime deleted_at
        string status
        datetime created_at
    }
    RECRUITMENT_DIVISIONS {
        uuid recruitment_id PK,FK
        uuid division_id PK,FK
        int quota
        int accepted_count
    }
    APPLICATIONS {
        uuid id PK
        uuid user_id FK
        uuid recruitment_id FK
        uuid division_id FK
        string status
        text motivation
        datetime submitted_at
        datetime updated_at
    }
    EVALUATIONS {
        uuid id PK
        uuid application_id FK
        string grade
        decimal similarity_score
        text notes
        boolean is_fallback
        datetime created_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK "nullable"
        string ip_address
        string endpoint
        int status_code
        string method
        datetime created_at
        json metadata
    }
    USERS ||--o{ UKM_MEMBERS : joins
    UKM ||--o{ UKM_MEMBERS : has
    USERS ||--o{ EVENT_REGISTRATIONS : makes
    EVENTS ||--o{ EVENT_REGISTRATIONS : receives
    UKM ||--o{ EVENTS : owns
    UKM ||--o{ DIVISIONS : has
    UKM ||--o{ RECRUITMENTS : opens
    RECRUITMENTS ||--o{ RECRUITMENT_DIVISIONS : configures
    DIVISIONS ||--o{ RECRUITMENT_DIVISIONS : reused_by
    RECRUITMENT_DIVISIONS ||--o{ APPLICATIONS : receives
    USERS ||--o{ APPLICATIONS : submits
    APPLICATIONS ||--o{ EVALUATIONS : receives
    USERS o|--o{ AUDIT_LOGS : performs
```

## 13. Database constraints and domain rules

- `users.email` dan `ukm.name` unik.
- `ukm_members (user_id, ukm_id)` unik untuk membership aktif.
- `event_registrations (user_id, event_id)` tetap unik.
- `applications (user_id, recruitment_id)` tetap unik.
- `applications (recruitment_id, division_id)` memiliki composite foreign key ke `recruitment_divisions (recruitment_id, division_id)`.
- `recruitment_divisions (recruitment_id, division_id)` menjadi primary key komposit dan memastikan kuota benar-benar milik recruitment tersebut.
- Foreign key wajib untuk relasi domain; `audit_logs.user_id` bertipe UUID dan nullable agar request anonim tetap tercatat.
- `quota >= 0`, `accepted_count >= 0`, dan `similarity_score BETWEEN 0.0 AND 1.0`.
- Database menerapkan `CHECK (accepted_count <= quota)` pada `recruitment_divisions`.
- Database menerapkan `CHECK (registered_count <= quota)` pada `events`.
- Grade hanya `A/B/C/D`.
- Status registrasi event hanya `registered/cancelled`.
- Status aplikasi hanya `berkas/wawancara/diterima/ditolak`.
- `deleted_at IS NULL` berarti aktif. Soft delete diterapkan pada users, UKM, UKM members, divisions, events, dan recruitments. Registration/application/evaluation/audit log mempertahankan riwayat.
- Jika baris event registration ditemukan dengan status `cancelled`, pendaftaran ulang mengubah status menjadi `registered`, mengosongkan `cancelled_at`, dan menambah kuota terpakai secara atomik.
- Jika membership UKM ditemukan dengan `deleted_at` terisi, penambahan kembali mengaktifkan baris lama.
- `accepted_count` hanya bertambah saat pengurus menerima aplikasi, bukan saat mahasiswa mengirim aplikasi. Jika batas tercapai, penerimaan ditolak sebagai business error.
- Sebelum `recruitments.announced_at` terisi, status `diterima/ditolak`, `accepted_count`, dan metrik turunan yang dapat mengungkapkannya tidak dikirim ke mahasiswa atau WebSocket.
- Status `ditolak` boleh langsung dari `berkas`; status terminal tidak dapat diproses lagi.

## 14. Kriteria keberhasilan

- Duplikat dan deadline terlewat selalu ditolak; kuota event ditolak saat mahasiswa mendaftar; kuota recruitment ditolak saat pengurus mencoba menerima aplikasi yang sudah penuh.
- Race condition kuota tidak menghasilkan overbooking.
- Status aplikasi tidak dapat melompati tahapan.
- Evaluator dapat ditukar melalui interface.
- Retry/fallback menghasilkan JSON log sesuai skema.
- Dashboard audit menampilkan total request, status frequency, endpoint, IP unik, dan riwayat.
- `/csr` dan `/ssr` menampilkan data setara.
- Backend/frontend test dan CI berhasil.

## 15. Audit log

### 15.1 Model dan tracker

```python
from collections import Counter, defaultdict, namedtuple

LogEntry = namedtuple(
    "LogEntry",
    ["ip_address", "endpoint", "status_code"],
)
# status_code is an int by contract
```

`ILogTracker` adalah interface abstract dengan:

```python
class ILogTracker(ABC):
    @abstractmethod
    def record_log(self, entry: LogEntry) -> None: ...

    @abstractmethod
    def get_frequency_by_status(self) -> Counter: ...
```

`MemoryLogTracker` wajib menggunakan:

- `Counter` untuk frekuensi status, dengan status awal `200`, `404`, dan `500`;
- `defaultdict(list)` untuk daftar endpoint berdasarkan status;
- `set` untuk IP unik.

Tracker menyediakan total request, frekuensi status, daftar endpoint per status, dan jumlah IP unik. `AuditLogRepository` menyimpan setiap entry secara permanen ke `audit_logs`, termasuk request anonim dengan `user_id = NULL`. Dashboard juga menampilkan riwayat aktivitas.

### 15.2 Bukti test

- request berhasil menghasilkan log status `200`;
- request tidak ditemukan menghasilkan log status `404`;
- kegagalan sistem yang dipetakan menghasilkan log status `500`;
- agregasi `Counter`, endpoint, dan IP unik sesuai request yang masuk;
- password, access token, dan secret tidak pernah masuk ke log.

## 16. SOLID

| Prinsip | Desain dan bukti |
|---|---|
| SRP | `DataProcessor` memproses data, `ReportGenerator` membuat laporan, dan `DataRepository` mengakses database. |
| OCP | `INotifier` memiliki `InAppNotifier`, `EmailNotifier` simulasi, dan `WhatsAppNotifier` simulasi. Menambah notifier tidak mengubah `NotificationService`. |
| LSP | Semua notifier dipanggil melalui caller yang sama dengan `notifier.notify(message)`; test tidak memakai `isinstance()`. |
| ISP | `IReportGenerator` hanya berisi operasi laporan; `IDataExporter` hanya berisi operasi ekspor. Konsumen tidak dipaksa bergantung pada method yang tidak dipakai. |
| DIP | Service menerima interface/repository/evaluator/notifier melalui constructor injection; implementasi dapat ditukar di test. |

Bukti test mencakup semua concrete notifier melalui caller yang sama, implementasi evaluator yang dapat diganti, serta mock repository yang di-inject tanpa mengubah service.

## 17. Git dan environment

`.gitignore` minimal berisi:

```gitignore
.venv/
__pycache__/
*.pyc
.env
node_modules/
dist/
build/
```

`.env.example` mendokumentasikan nama variable tanpa secret nyata. `.env` lokal tidak boleh di-commit. Script konfigurasi membaca `SECRET_TOKEN` melalui environment variable untuk kebutuhan internal dan tidak pernah mencetak nilainya.

Urutan bukti Git:

1. `git init` dan commit awal pada branch `main`;
2. buat `feat/audit-log`, implementasi dan commit audit log;
3. kembali ke `main`, jalankan merge `--no-ff`;
4. buat tag `v1.0.0`;
5. buat branch terpisah untuk fitur database, API, frontend, WebSocket, dan dokumentasi.

## 18. Error handling

Backend membedakan error berdasarkan kategori:

| Exception | Kategori | Contoh |
|---|---|---|
| `RequestValidationError` | Validasi | field kosong, tipe salah, nilai di luar batas |
| `AuthenticationError` | Auth | kredensial tidak valid |
| `AuthorizationError` | Auth | role atau membership UKM tidak berwenang |
| `ResourceNotFoundError` | Bisnis | event, recruitment, atau user tidak ditemukan |
| `DuplicateRegistrationError` | Bisnis | pendaftaran aktif sudah ada |
| `DeadlinePassedError` | Bisnis | pendaftaran melewati deadline |
| `QuotaFullError` | Bisnis | kuota event penuh atau acceptance recruitment penuh |
| `InvalidStatusTransitionError` | Bisnis | melompati tahapan seleksi atau mengubah status terminal |
| `SystemFailureError` | Sistem | database/service internal gagal |

Handler mengubah exception menjadi response publik yang aman dengan status HTTP yang sesuai. Detail stack trace dan detail internal hanya masuk ke log internal yang disanitasi.

## 19. REST API

Semua endpoint berada di bawah `/api/v1`. OpenAPI/Swagger tersedia di `/docs`.

| Method | Endpoint | Fungsi | Sukses |
|---|---|---|---|
| POST | `/auth/register` | membuat akun | `201` |
| POST | `/auth/login` | login dan token akses | `200` |
| GET | `/events` | daftar event dengan filter/pagination | `200` |
| GET | `/events/{event_id}` | detail event | `200` |
| POST | `/events` | membuat event oleh pengurus | `201` |
| PUT | `/events/{event_id}` | mengganti seluruh data event | `200` |
| DELETE | `/events/{event_id}` | soft delete event | `204` |
| POST | `/events/{event_id}/registrations` | mendaftar atau mengaktifkan ulang pendaftaran | `201`, token UUID |
| DELETE | `/events/{event_id}/registrations/me` | batal daftar | `200` |
| GET | `/events/{event_id}/registrations/me` | status pendaftaran mahasiswa | `200` |
| GET | `/recruitments` | daftar recruitment | `200` |
| GET | `/recruitments/{recruitment_id}` | detail recruitment | `200` |
| POST | `/recruitments` | membuat recruitment | `201` |
| PATCH | `/recruitments/{recruitment_id}` | mengubah recruitment | `200` |
| DELETE | `/recruitments/{recruitment_id}` | soft delete recruitment | `204` |
| POST | `/recruitments/{recruitment_id}/applications` | mengirim application | `201` |
| GET | `/applications/me` | status lamaran mahasiswa | `200` |
| GET | `/recruitments/{recruitment_id}/applications` | daftar pelamar | `200` |
| PATCH | `/applications/{application_id}/status` | seleksi oleh pengurus | `200` |
| POST | `/applications/{application_id}/evaluations` | jalankan evaluasi AI | `201` |
| POST | `/recruitments/{recruitment_id}/announce` | mengisi `announced_at` | `200` |
| PUT | `/recruitments/{recruitment_id}/divisions/{division_id}` | atur kuota divisi | `200` |
| GET, POST | `/ukm` | daftar dan tambah UKM | `200`, `201` |
| GET, PATCH, DELETE | `/ukm/{ukm_id}` | detail, ubah, hapus UKM | `200`, `200`, `204` |
| GET, POST | `/ukm/{ukm_id}/members` | daftar dan tambah pengurus | `200`, `201` |
| DELETE | `/ukm/{ukm_id}/members/{user_id}` | hapus pengurus | `204` |
| GET, POST | `/ukm/{ukm_id}/divisions` | daftar dan tambah divisi | `200`, `201` |
| PATCH, DELETE | `/divisions/{division_id}` | ubah dan hapus divisi | `200`, `204` |
| GET | `/users` | daftar pengguna (admin) | `200` |
| PATCH, DELETE | `/users/{user_id}` | ubah dan hapus pengguna | `200`, `204` |
| GET | `/dashboard` | statistik ringkas | `200` |
| GET | `/reports` | laporan | `200` |
| GET | `/audit-logs` | audit log untuk admin | `200` |

Response pendaftaran event memuat `registration_token` berbentuk UUID. Pydantic memvalidasi setiap field. Field kosong, tipe salah, nilai di luar batas, dan format UUID salah menghasilkan `422`; duplikat atau pelanggaran aturan bisnis menghasilkan error bisnis, bukan `422`.

## 20. Retry dan fallback

Retry hanya berlaku untuk error evaluator yang retryable. Percobaan awal tidak dihitung sebagai retry; maksimal ada 3 retry tambahan dengan jeda `1`, `2`, dan `4` detik.

Setiap percobaan menulis JSON ke `logs/ai-evaluator.jsonl` dengan bentuk:

```json
{
  "timestamp": "2026-12-26T10:00:00Z",
  "service": "ai-evaluator",
  "attempt": 2,
  "status": "failed",
  "error": "simulated timeout",
  "fallback": false
}
```

Jika retry habis, `FallbackEvaluator` menjalankan aturan lokal, menyimpan hasil dengan `fallback: true`, dan memberi `is_fallback = true` pada evaluation.

Skenario test wajib:

1. sukses langsung pada percobaan awal;
2. gagal lalu sukses pada retry;
3. gagal pada percobaan awal dan seluruh retry;
4. retry habis lalu fallback lokal berhasil.

## 21. WebSocket

Server real-time berada di `websocket-server/` menggunakan Node.js dan Socket.IO. Server mempertahankan jumlah pengguna online, status koneksi, riwayat pesan bertimestamp, dan broadcast kuota yang boleh dilihat oleh role tersebut.

Klien yang login mengirim token saat handshake Socket.IO. Server memverifikasi token dan role sebelum menerima `chat:send` atau mengirim data khusus role. Koneksi tanpa token hanya menerima data publik; token tidak valid ditolak. Riwayat chat disimpan di memori, maksimal 50 pesan. Token tidak disimpan dalam riwayat dan tidak ditulis ke log.

### 21.1 Nama event

| Arah | Event | Isi |
|---|---|---|
| client → server | `connection` | koneksi baru |
| client → server | `disconnect` | koneksi ditutup |
| client → server | `presence:subscribe` | minta status pengguna online |
| client → server | `chat:send` | pesan baru |
| server → client | `presence:update` | jumlah pengguna online |
| server → client | `connection:status` | `connected` atau `disconnected` |
| server → client | `chat:message` | pesan dengan `id`, `user_id` publik, isi, dan timestamp |
| server → client | `quota:update` | sisa kuota yang boleh ditampilkan |
| server → client | `server:tick` | snapshot berkala setiap 5 detik |

### 21.2 Perubahan kuota dari FastAPI

Setelah transaksi pendaftaran atau penerimaan berhasil, FastAPI memanggil endpoint internal Node.js:

```http
POST /internal/quota-update
Host: websocket-server:3001
X-Internal-Secret: <SECRET_TOKEN>
Content-Type: application/json
```

Payload minimal:

```json
{
  "resource_type": "event",
  "resource_id": "uuid",
  "remaining_quota": 42,
  "announced": true
}
```

Untuk recruitment division sebelum `announced_at` terisi, FastAPI tidak mengirim `accepted_count`, `remaining_quota`, atau metrik lain yang dapat menghitung `accepted_count`. Node.js meneruskan `quota:update` hanya setelah payload lolos filter visibilitas. Setelah diumumkan, payload dapat memuat sisa kuota recruitment division.

### 21.3 Push berkala

Node.js menjalankan push ke semua klien setiap 5 detik:

```javascript
setInterval(() => {
  io.emit("server:tick", buildVisibleSnapshot());
}, 5000);
```

`buildVisibleSnapshot()` tidak boleh memasukkan secret, status keputusan tersembunyi, `accepted_count`, atau metrik turunannya sebelum `announced_at`.

### 21.4 Uji dua browser

1. Buka dua browser/session sebagai mahasiswa A dan mahasiswa B.
2. Pastikan `presence:update` berubah dari 1 menjadi 2.
3. Kirim `chat:send` dari A; B menerima `chat:message` dengan timestamp dan pesan tersedia pada riwayat.
4. Tutup browser B; A menerima jumlah online kembali menjadi 1 dan status koneksi diperbarui.
5. Daftarkan event dari satu browser; kedua browser menerima `quota:update` dengan sisa kuota event.
6. Ubah aplikasi recruitment menjadi `diterima` sebagai pengurus sebelum announcement; pastikan kedua browser mahasiswa tidak menerima `accepted_count`, progress penerimaan, atau status keputusan.
7. Isi `announced_at`; pastikan update setelahnya dapat menampilkan status/kuota recruitment yang memang sudah publik.

## 22. CSR, SSR, dan Lighthouse


- `/csr` mengirim HTML awal, fetch data di browser, dan menampilkan loading/error state.
- `/ssr` mengirim data event/recruitment di HTML awal.
- Komponen, data, filter, dan isi halaman harus setara.

Audit dilakukan pada production build dengan throttling **Fast 3G**. Bukti disimpan sebagai screenshot dan tabel:

| Route | FCP | LCP | Performance Score | Screenshot | Analisis |
|---|---:|---:|---:|---|---|
| `/csr` | hasil audit | hasil audit | hasil audit | `docs/evidence/lighthouse-csr.png` | dampak fetch browser dan loading |
| `/ssr` | hasil audit | hasil audit | hasil audit | `docs/evidence/lighthouse-ssr.png` | dampak data pada HTML awal |

Nilai tabel diisi dari audit aktual setelah production build; desain ini tidak mengklaim angka yang belum diukur. Analisis membandingkan FCP, LCP, dan Performance Score serta menjelaskan trade-off CSR versus SSR.

## 23. Risiko keamanan dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Akses pengurus ke UKM yang salah | RBAC + validasi membership aktif pada `ukm_members` di setiap service/route. |
| Overbooking akibat request bersamaan | transaksi, row lock, unique constraint, dan database `CHECK` untuk kuota. |
| Kebocoran status seleksi sebelum pengumuman | response mahasiswa dan WebSocket memfilter status keputusan, `accepted_count`, dan metrik turunannya sampai `announced_at` terisi. |
| SQL injection | SQLAlchemy ORM atau parameterized query; tidak merangkai SQL dari input mentah. |
| Secret, password, atau token bocor di log | hashing password, secret dari environment, log sanitizer, dan audit test yang menolak field sensitif. |
| CORS/XSS/CSRF yang tidak terkendali | allowlist CORS, escaping output, validasi input, dan perlindungan cookie/token sesuai mode autentikasi. |

## 24. Bukti tahap implementasi

Dokumentasi akhir harus menyertakan screenshot atau tautan untuk repository, commit awal, branch, merge `--no-ff`, tag `v1.0.0`, `.gitignore`, `.env.example`, pipeline GitHub Actions, Swagger, dashboard audit, WebSocket dua browser, dan hasil Lighthouse Fast 3G.
