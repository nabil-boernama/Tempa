# Tempa — panduan untuk agent AI dan anggota tim

Aplikasi web persiapan karier untuk mahasiswa: CV → skill gap terhadap lowongan → gladi wawancara AI.
Proyek Senior Project TI UGM, Kelompok 16 (Axel `Lexirieru`, Nabil `nabil-boernama`, Yuki `yuukiiiss`).
Spesifikasi produk (sumber kebenaran requirement FR-1..FR-9): `docs/index.md`.

## Struktur
- `backend/` FastAPI + SQLAlchemy + Alembic (Python 3.12, uv). Lihat `backend/AGENTS.md`.
- `frontend/` Next.js 16 + React 19 + TypeScript (Bun). Lihat `frontend/AGENTS.md`.
- `docs/` GitHub Pages (Jekyll). Lihat `docs/AGENTS.md`.
- `deploy/` Compose produksi, Caddyfile, `auto-deploy.sh`, unit systemd.
- `infra/azure/` panduan VM Azure DTETI.

## Aturan kerja tim (wajib)
- Selalu `git fetch` dan cek commit/PR terbaru dari tim sebelum push, PR, atau merge.
- Jangan push ke `main`, merge, atau deploy tanpa persetujuan Axel untuk aksi itu.
- Sebelum push: jalankan tes integrasi dan load test lokal untuk jalur yang diubah; laporkan hasilnya.
- Commit kecil, pesan `feat:`/`fix:`/`docs:`/`test:`. Jangan pernah commit `.env` atau file `*.db`.
- Teks UI untuk pengguna dalam Bahasa Indonesia.
- Perbarui `AGENTS.md`/`CLAUDE.md` di root dan di folder terkait setiap ada perubahan arsitektur,
  perintah, atau aturan.

## Pemeriksaan sebelum push (sama dengan CI)
```bash
(cd frontend && bun run lint && bun run build)
(cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest)
```
CI (`.github/workflows`) menjalankan job docs, GitHub Pages, Frontend (lint + build), Backend (lint + test).

## Produksi
- VM Azure `reguler-kelompok-16` (resource group `Resource_Group_16-18`), URL
  https://tempa-16.southeastasia.cloudapp.azure.com. Aturan lab: satu VM Standard_B2ls_v2, disk ≤ 32 GiB,
  hanya dinyalakan mulai H-1 presentasi; resource di luar aturan dimatikan asisten.
- Auto-deploy: systemd timer tiap 30 detik menjalankan `deploy/auto-deploy.sh`; jika `main` punya commit
  baru dan job CI Backend + Frontend sukses, checkout `/opt/tempa` di-fast-forward lalu stack di-build ulang.
  Backend menjalankan `alembic upgrade head` saat start. Rahasia di `/opt/tempa/deploy/.env` (tidak di-commit).
- SSH dibatasi per IP di NSG; untuk pemeriksaan read-only pakai
  `az vm run-command invoke -g Resource_Group_16-18 -n reguler-kelompok-16 --command-id RunShellScript --scripts '...'`
  (git di `/opt/tempa` perlu `git -c safe.directory=/opt/tempa ...`).
- Produksi diperlakukan read-only kecuali ada persetujuan eksplisit.

## Status fitur (per 4 Des 2026)
- UI mengikuti Figma Yuki (label Indonesia). Sidebar bersama `frontend/src/components/app-shell/AppSidebar.tsx`
  (logo resmi di `frontend/public/brand/`); halaman baru wajib memakainya, jangan menyalin sidebar.
- Landing publik: `/` (Beranda), `/fitur`, `/tentang`, masing-masing halaman terpisah dengan navbar + footer
  bersama `frontend/src/components/landing/LandingShell.tsx`. Animasi di `motion.tsx` (reveal, tilt 3D, video),
  demo kartu hero di `HeroDemo.tsx` (Beranda) dan `FeatureScenes.tsx` (khusus Fitur, sengaja berbeda),
  seksi tambahan Beranda di `HomeExtras.tsx`. Video latar dari MotionSites disimpan lokal di
  `frontend/public/landing/`. Favicon dari `frontend/src/app/icon.png` dan `apple-icon.png`. Data di kartu demo
  hanya ilustrasi. Desain Yuki tetap jadi dasar; tambahan tidak boleh merombak bagian dari Figma.
- Live di `main`/prod: akun email/password + Google dengan nama lengkap, verifikasi email dan lupa
  password (SMTP Gmail), Profil Saya + Edit Profil (telepon, tanggal lahir, lokasi, preferensi karier, mode
  kerja; badge Lengkap/Belum Lengkap per kartu), Pengaturan, My CV (upload, ekstraksi AI, konfirmasi, hapus),
  katalog lowongan + detail, My Jobs (simpan/sudah melamar, lowongan mandiri dari teks/tautan, laporan),
  Skill Analysis (hasil matching terakhir disimpan per lowongan di server), dashboard data asli, sesi
  wawancara 8 pertanyaan + report card + riwayat, panel admin (lowongan, laporan + pelapor, pengguna &
  role, audit log).
- AI: Azure OpenAI deployment `tempa-chat` (gpt-6-luna sejak 4 Des 2026, diganti Nabil di Azure;
  nama deployment tetap sehingga env tidak berubah) dan `tempa-embedding`
  (text-embedding-3-small); Azure Speech untuk baca pertanyaan dan jawaban suara
  (teks muncul langsung saat bicara, salah dengar istilah dirapikan AI sebelum dinilai;
  jalur cadangan mengisi kotak jawaban setelah rekaman berhenti). Penilaian dimulai saat pengguna
  mengirim teks yang sudah diperiksa.
- Simulasi Wawancara mengikuti Figma 16 (pilih lowongan: tab Lowongan Tempa / Lowongan Saya, cari, urutkan,
  plus opsi ketik posisi sendiri; `frontend/src/app/mock-interview/_ui/JobPicker.tsx`). Sesi menyimpan lowongan
  asal (`catalog_id`/`personal_job_id`) dan salinan perusahaan, lokasi, jenis pekerjaan, mode kerja (migrasi 0010),
  sehingga 16B/16C dan Riwayat menampilkan perusahaan dan tag.
- Auth (Figma 2–7) memakai `frontend/src/components/auth/AuthLayout.tsx` + `auth.css` (panel biru, logo resmi).
  Lowongan Kerja/Detail/Lowongan Saya (Figma 12–14) memakai `AppSidebar`, filter jenis/mode kerja, dan paginasi.
- Transisi halaman: `frontend/src/app/template.tsx` membungkus tiap halaman (kecuali landing `/`, `/fitur`,
  `/tentang`) dengan React `<ViewTransition>`; gaya di `components/app-shell/page-transition.css` (sidebar diam,
  konten fade + geser naik, mati saat `prefers-reduced-motion`). `useSession()` menyimpan sesi terakhir di memori
  (terikat token, dihapus saat logout/401) agar halaman baru langsung tampil.
- Ekstraksi CV menampilkan animasi kertas dipindai (`frontend/src/components/cv/CvScanAnimation.tsx`).
- Lowongan katalog dan My Jobs punya `employment_type` dan `work_mode` (nilai sama dengan preferensi profil);
  tag kartu dari `jobTags()` di `frontend/src/lib/jobs.ts`.
- Mock Interview mengikuti Figma 16A (persiapan + tes mikrofon), 16B (sesi rekam layar penuh,
  pertanyaan dibacakan otomatis) dan 16C (hasil); komponennya di `frontend/src/app/mock-interview/_ui/FocusUI.tsx`
  + `interview-focus.css`, aset ikon di `frontend/public/interview/`. "Akhiri sesi" hanya keluar; sesi bisa
  dilanjutkan dari riwayat.
- Riwayat Wawancara mengikuti Figma 17 (tab Semua/Selesai, cari, urutkan, kartu memakai kelas `my-jobs-*`);
  baris ringkasan kartu menunjukkan perubahan skor dari sesi selesai sebelumnya untuk posisi yang sama (FR-8),
  dan tautannya membuka hasil 16C atau melanjutkan sesi di `/mock-interview?session=<id>`.
- Belum: kelancaran bicara tidak dinilai, sesi wawancara tidak bisa diakhiri sebelum 8 soal (hanya keluar).
- Email akun: `SMTP_*` + `ACCOUNT_LINK_BASE_URL` di `/opt/tempa/deploy/.env`; tanpa SMTP endpoint
  verifikasi/reset membalas 503 (pendaftaran tetap jalan).
