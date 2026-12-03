# Deploy Tempa ke Azure (#10)

Arsitektur: **Azure Container Apps** (frontend `tempa-web`, backend `tempa-api`) + **Azure Database
for PostgreSQL Flexible** (pgvector) + **Azure Blob Storage** (PDF CV) + **Azure OpenAI**
(resource `OpenAI-16-ClaudeFinalBoss`). Image di-build di cloud dengan `az acr build`, jadi tidak
butuh Docker lokal.

## Lokal (meniru produksi)

```bash
cp backend/.env.example backend/.env   # isi JWT_SECRET dan AZURE_OPENAI_*
docker compose up --build              # db (Postgres+pgvector), azurite (Blob), backend, frontend
```

Backend menjalankan `alembic upgrade head` setiap start. Postgres lokal di port host 5433.

## Deploy

```bash
az login
set -a; source backend/.env; set +a   # AZURE_OPENAI_*, GOOGLE_CLIENT_ID
infra/azure/deploy.sh
```

Skrip idempoten: aman dijalankan ulang untuk merilis versi baru (tag image = commit pendek).
Secret yang dibuat skrip (`.azure-jwt-secret`, `.azure-pg-password`) disimpan di root repo dan
di-ignore git. Simpan baik-baik: kehilangan JWT secret membuat semua sesi login tidak berlaku.

## Batasan subscription lab (DTETI-LabIT, role "Praktikan")

- Role hanya berlaku di `Resource_Group_16-18`; tidak bisa membuat role assignment, jadi ACR memakai
  admin user (bukan managed identity).
- Provider `Microsoft.DBforPostgreSQL` berstatus **NotRegistered** (dicek 3 Des 2026). Pendaftaran
  provider butuh izin level subscription: minta admin lab, atau isi `DATABASE_URL` dengan Postgres lain.

## Biaya kasar

Container Apps dengan `min-replicas 0` hanya ditagih saat ada request. Biaya tetap: ACR Basic,
Postgres B1ms, dan Storage (kecil).
