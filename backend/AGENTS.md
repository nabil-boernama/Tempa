# Backend — FastAPI

Konteks proyek dan aturan tim: `../AGENTS.md`.

## Menjalankan
```bash
cp -n .env.example .env          # isi JWT_SECRET (openssl rand -hex 32) dan kunci Azure bila perlu
uv sync
uv run alembic upgrade head      # default SQLite ./tempa.db; prod memakai Postgres 16 (pgvector)
uv run uvicorn app.main:app --reload --port 8000   # Swagger di /docs
uv run ruff check . && uv run ruff format --check . && uv run pytest
```
Variabel lingkungan menimpa `.env` (mis. `DATABASE_URL`, `CORS_ORIGINS` dipisah koma).

## Struktur
- `app/main.py` membuat app dan memasang semua router di prefix `/api`.
- `app/api/` satu file per area: `auth` (register/login/Google/me, guard `CurrentUser`, `CurrentAdmin`,
  `CurrentSuperAdmin`), `profile`, `cv`, `jobs` (katalog publik, menyembunyikan lowongan nonaktif dan yang
  lewat tenggat; `admin_router` untuk laporan), `matching`, `personal_jobs` (My Jobs: ekstraksi, CRUD, status,
  matching yang menyimpan `last_match`, laporan), `interview_sessions` (sesi 8 soal + report card; `transcript-cleanup`
  memperbaiki salah dengar istilah di transkrip suara untuk tiap pertanyaan, juga dipakai jalur audio),
  `interview`, `speech` (TTS, transkripsi file, dan `POST /speech/token` token 10 menit untuk transkrip
  streaming di browser), `account_actions` (verifikasi email + reset password via SMTP), `admin_jobs`
  (kurasi), `admin_users` (role + audit log).
- `app/models.py` semua model SQLAlchemy; `app/audit.py` `record()` untuk audit log (ditambahkan ke sesi
  sebelum `commit`, jadi atomik dengan perubahannya).
- `app/services/azure_ai.py` (Azure OpenAI chat JSON + embedding; `azure_post` mengulang otomatis 2x
  untuk 429/5xx karena Azure kadang membalas 500 sesaat), `blob_storage.py` (Azure Blob/Azurite).
  `job_source.py` mengambil teks lowongan dari tautan untuk `/my-jobs/extract`: hanya HTTPS ke alamat publik
  (alamat DNS non-publik dilewati, koneksi ke IP publik yang sudah dicek), HTML/teks maks 512 KiB, PDF maks
  8 MiB dengan penanda `#page=N` sebagai halaman awal.
- `app/admin_cli.py`: `uv run python -m app.admin_cli set-role <email> <user|admin|super_admin>` — cara
  menunjuk super admin pertama (tercatat di audit log sebagai pelaku `cli`).
- `migrations/versions/` Alembic, nomor berurutan. `0009_profile_contact_preferences`: telepon, tanggal lahir,
  lokasi, preferensi karier di `profiles`. `0010_job_type_work_mode` (terbaru): `employment_type`
  (Internship/Full-time/Part-time/Freelance/Kontrak) dan `work_mode` (Office/Hybrid/Remote, kosong = belum
  diketahui) di `curated_jobs` dan `personal_jobs`; sesi wawancara menyimpan lowongan asal (`catalog_id` /
  `personal_job_id`, SET NULL) plus salinan perusahaan, lokasi, dan kedua tag itu. Nomor berikutnya `0011`;
  koordinasikan sebelum menambah migrasi.
- Email akun memakai `SMTP_HOST/PORT/USERNAME/PASSWORD/SENDER` (STARTTLS, kecuali port 465) dan
  `ACCOUNT_LINK_BASE_URL`; tanpa SMTP endpoint request membalas 503. Uji lokal: Mailpit dengan sertifikat
  self-signed + `SSL_CERT_FILE` berisi bundle CA yang ditambah sertifikat itu.

## Konvensi
- Migrasi harus jalan di SQLite (tes, dev) dan Postgres 16 (prod): pakai `op.batch_alter_table` untuk
  ALTER, `server_default` untuk kolom NOT NULL baru. Uji up → down → up sebelum push.
- Pesan error `HTTPException` dalam Bahasa Indonesia; frontend memetakan pesan dari kode status.
- Sebelum memanggil Azure, akhiri transaksi DB (`db.rollback()`) supaya koneksi tidak tertahan.
- Tes memakai `tests/conftest.py` (`client`, `register(client, email)` → header auth; DB SQLite sementara,
  migrasi `head`). Azure selalu di-mock di tes.
