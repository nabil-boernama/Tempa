# Tempa

Tempa membantu mahasiswa dan lulusan baru mempersiapkan lamaran magang. Pengguna dapat mengunggah CV, membandingkan skill dengan satu lowongan, lalu berlatih wawancara berbahasa Indonesia dan mendapat umpan balik.

[Buka aplikasi Tempa](https://tempa-16.southeastasia.cloudapp.azure.com/) · [Dokumentasi API](https://tempa-16.southeastasia.cloudapp.azure.com/docs) · [Dokumentasi proyek dan panduan demo](https://nabil-boernama.github.io/Tempa/)

## Tim

Kelompok Claude Final Boss, Senior Project TI DTETI UGM.

| Nama | NIM |
| :--- | :--- |
| Axel Urwawuska Atarubby (ketua) | 24/545465/TK/60670 |
| Muhammad Nabil Fitriansyah Boernama | 24/545232/TK/60628 |
| Yuki Shafa Maheswari | 24/545600/TK/60708 |

## Fitur backend

- **CV dan katalog lowongan.** Ekstraksi skill, pengalaman, dan pendidikan dari PDF, konfirmasi hasil ekstraksi, serta akses ke lowongan kurasi.
- **Matching dan skill gap.** Skor menggabungkan 60% kemiripan embedding dan 40% kecocokan skill. Hasilnya mencakup skill yang cocok, skill yang masih kurang, dan saran latihan.
- **Gladi wawancara.** Azure Speech membacakan pertanyaan dan mentranskripsikan jawaban. Backend menilai transkrip berdasarkan struktur, relevansi, kedalaman teknis, dan hasil terukur.

## Stack teknologi

| Bagian | Teknologi |
| :--- | :--- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, Bun |
| Backend | Python 3.12, FastAPI, SQLAlchemy, Alembic, uv |
| Database | PostgreSQL 16 dengan image pgvector |
| Penyimpanan CV | Azure Blob Storage, Azurite untuk pengembangan lokal |
| AI dan audio | Azure OpenAI, Azure Speech |
| Hosting dan CI | VM Azure DTETI, Docker Compose, Caddy, GitHub Actions |

## Struktur folder

```text
backend/     API, model data, migrasi, dan tes
frontend/    Antarmuka web
docs/        Dokumentasi proyek dan panduan demo
deploy/      Docker Compose produksi dan konfigurasi Caddy
infra/azure/ Panduan dan konfigurasi VM Azure
.github/    Workflow CI
```

## Menjalankan secara lokal

Siapkan Docker dan Docker Compose. Dari root repositori, buat `backend/.env` dari template jika file tersebut belum ada.

```bash
test -f backend/.env || cp backend/.env.example backend/.env
```

Isi `JWT_SECRET` dengan nilai acak dari `openssl rand -hex 32`. Untuk menguji fitur AI dan audio, isi konfigurasi Azure OpenAI dan Azure Speech sesuai [template backend](backend/.env.example). Simpan kredensial di file `.env` lokal.

```bash
docker compose up --build
```

Compose menjalankan frontend, backend, PostgreSQL, dan Azurite untuk penyimpanan CV lokal. Backend menjalankan migrasi saat dimulai. Buka [frontend lokal](http://localhost:3000) atau [Swagger lokal](http://localhost:8000/docs).

### Alur backend tambahan di Swagger

- **Lowongan pribadi.** Gunakan `POST /api/my-jobs/extract` untuk membuat draf dari deskripsi atau URL HTTPS publik. Simpan draf yang sudah diperiksa dengan `POST /api/my-jobs`, ubah status dengan `PATCH /api/my-jobs/{id}/status`, lalu cocokkan dengan CV terkonfirmasi lewat `POST /api/my-jobs/{id}/match`.
- **Sesi gladi.** Mulai sesi dengan `POST /api/interviews/sessions`. Setiap respons mengembalikan pertanyaan berikutnya. Kirim transkrip atau WAV melalui endpoint jawaban. Sesudah delapan jawaban, sesi menampilkan kartu hasil. Daftar sesi dapat disaring berdasarkan posisi.
- **Kurasi.** Endpoint `/api/admin/jobs` dan `/api/admin/job-reports` memerlukan akun dengan role admin atau super admin. Penonaktifan menyembunyikan entri dari katalog publik.
- **Email akun.** Isi konfigurasi SMTP dan `ACCOUNT_LINK_BASE_URL` untuk verifikasi email dan reset kata sandi. Tautan membawa token pada fragmen URL. Halaman frontend perlu membaca token itu dan memanggil endpoint konfirmasi untuk menyelesaikan alur dari UI.

## Deployment dan demo

Tempa di-host pada satu VM Azure DTETI. Frontend Next.js, backend FastAPI, dan PostgreSQL berjalan di Docker Compose. Caddy menyediakan akses HTTPS, sementara file CV disimpan di Azure Blob Storage.

- [Panduan deployment VM](infra/azure/README.md)
- [Status MVP dan alur demonstrasi](docs/index.md#6-status-mvp-dan-panduan-demo)

## Pemeriksaan sebelum push

```bash
(cd frontend && bun run lint && bun run build)
(cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest)
```
