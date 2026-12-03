# Docs — GitHub Pages

Situs Jekyll (tema `jekyll-theme-slate`) di https://nabil-boernama.github.io/Tempa/. Konteks proyek:
`../AGENTS.md`.

- `index.md` dokumen desain produk: latar belakang, fitur, FR-1..FR-9, ERD, use case, wireframe, Gantt
  12 minggu, status MVP dan panduan demo. Sumber kebenaran requirement.
- `assets/` gambar, dirujuk dengan path relatif `assets/<nama>.png`.
- Semua `.md` di folder ini ikut dipublikasikan; file internal (`AGENTS.md`, `CLAUDE.md`) harus ada di
  daftar `exclude` `_config.yml`.
- CI mewajibkan `index.md` dan `_config.yml` ada dan menjalankan build Pages di setiap PR ke `main`.
