#!/usr/bin/env bash
# Deploy Tempa ke Azure Container Apps (#10).
#
# Membuat (jika belum ada) di satu resource group:
#   - Azure Container Registry (Basic) untuk image; image di-build di cloud (az acr build)
#   - Storage Account + container privat "cvs" untuk PDF CV (#16)
#   - Azure Database for PostgreSQL Flexible (B1ms, PG16, ekstensi vector) kecuali DATABASE_URL diisi
#   - Container Apps environment + app "tempa-api" (backend) dan "tempa-web" (frontend)
#
# Pemakaian (dari root repo, setelah `az login`):
#   export AZURE_OPENAI_ENDPOINT=... AZURE_OPENAI_API_KEY=... AZURE_OPENAI_CHAT_DEPLOYMENT=...
#   export GOOGLE_CLIENT_ID=...            # opsional
#   export DATABASE_URL=...                # opsional: pakai Postgres yang sudah ada
#   infra/azure/deploy.sh
#
# Catatan subscription lab DTETI (role "Praktikan", hanya di level resource group):
#   - Tidak bisa membuat role assignment, jadi ACR memakai admin user, bukan managed identity.
#   - Tidak bisa mendaftarkan resource provider. Microsoft.DBforPostgreSQL harus didaftarkan
#     admin lab dulu, atau isi DATABASE_URL dengan database lain.
set -euo pipefail

RG="${RG:-Resource_Group_16-18}"
LOCATION="${LOCATION:-southeastasia}"
PREFIX="${PREFIX:-tempa}"
SUFFIX="${SUFFIX:-$(az group show -n "$RG" --query id -o tsv | shasum | cut -c1-6)}"
ACR="${ACR:-${PREFIX}acr${SUFFIX}}"
STORAGE="${STORAGE:-${PREFIX}st${SUFFIX}}"
PG_SERVER="${PG_SERVER:-${PREFIX}-pg-${SUFFIX}}"
ENV_NAME="${ENV_NAME:-${PREFIX}-env}"
API_APP="${API_APP:-${PREFIX}-api}"
WEB_APP="${WEB_APP:-${PREFIX}-web}"
TAG="${TAG:-$(git rev-parse --short HEAD)}"

: "${AZURE_OPENAI_ENDPOINT:?isi AZURE_OPENAI_ENDPOINT}"
: "${AZURE_OPENAI_API_KEY:?isi AZURE_OPENAI_API_KEY}"
: "${AZURE_OPENAI_CHAT_DEPLOYMENT:?isi AZURE_OPENAI_CHAT_DEPLOYMENT}"
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-}"

step() { printf '\n==> %s\n' "$*"; }
exists() { "$@" >/dev/null 2>&1; }

step "Container Registry $ACR"
exists az acr show -n "$ACR" -g "$RG" ||
  az acr create -n "$ACR" -g "$RG" -l "$LOCATION" --sku Basic --admin-enabled true -o none
ACR_SERVER="$(az acr show -n "$ACR" -g "$RG" --query loginServer -o tsv)"
ACR_PASSWORD="$(az acr credential show -n "$ACR" -g "$RG" --query 'passwords[0].value' -o tsv)"

step "Storage Account $STORAGE (container privat cvs)"
exists az storage account show -n "$STORAGE" -g "$RG" ||
  az storage account create -n "$STORAGE" -g "$RG" -l "$LOCATION" --sku Standard_LRS \
    --kind StorageV2 --min-tls-version TLS1_2 --allow-blob-public-access false -o none
STORAGE_CONN="$(az storage account show-connection-string -n "$STORAGE" -g "$RG" -o tsv)"
az storage container create -n cvs --connection-string "$STORAGE_CONN" --public-access off -o none

if [[ -z "${DATABASE_URL:-}" ]]; then
  step "PostgreSQL Flexible $PG_SERVER"
  state="$(az provider show -n Microsoft.DBforPostgreSQL --query registrationState -o tsv)"
  if [[ "$state" != "Registered" ]]; then
    echo "Microsoft.DBforPostgreSQL berstatus '$state'. Minta admin lab mendaftarkannya," >&2
    echo "atau isi DATABASE_URL dengan Postgres lain, lalu jalankan ulang." >&2
    exit 1
  fi
  PG_PASSWORD_FILE="${PG_PASSWORD_FILE:-.azure-pg-password}"
  [[ -f "$PG_PASSWORD_FILE" ]] || (umask 077; openssl rand -hex 24 >"$PG_PASSWORD_FILE")
  PG_PASSWORD="$(cat "$PG_PASSWORD_FILE")"
  if ! exists az postgres flexible-server show -n "$PG_SERVER" -g "$RG"; then
    az postgres flexible-server create -n "$PG_SERVER" -g "$RG" -l "$LOCATION" \
      --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 16 \
      --admin-user tempa --admin-password "$PG_PASSWORD" --database-name tempa \
      --public-access 0.0.0.0 --yes -o none
    az postgres flexible-server parameter set -g "$RG" -s "$PG_SERVER" \
      --name azure.extensions --value VECTOR -o none
  fi
  PG_HOST="$(az postgres flexible-server show -n "$PG_SERVER" -g "$RG" --query fullyQualifiedDomainName -o tsv)"
  DATABASE_URL="postgresql+psycopg://tempa:${PG_PASSWORD}@${PG_HOST}:5432/tempa?sslmode=require"
fi

step "Container Apps environment $ENV_NAME"
exists az containerapp env show -n "$ENV_NAME" -g "$RG" ||
  az containerapp env create -n "$ENV_NAME" -g "$RG" -l "$LOCATION" -o none
DOMAIN="$(az containerapp env show -n "$ENV_NAME" -g "$RG" --query properties.defaultDomain -o tsv)"
API_URL="https://${API_APP}.${DOMAIN}"
WEB_URL="https://${WEB_APP}.${DOMAIN}"

step "Build image di ACR (tag $TAG)"
az acr build -r "$ACR" -t "tempa-api:$TAG" backend -o none
az acr build -r "$ACR" -t "tempa-web:$TAG" --build-arg "NEXT_PUBLIC_API_URL=$API_URL" frontend -o none

JWT_SECRET_FILE="${JWT_SECRET_FILE:-.azure-jwt-secret}"
[[ -f "$JWT_SECRET_FILE" ]] || (umask 077; openssl rand -hex 32 >"$JWT_SECRET_FILE")

step "Backend $API_APP"
secrets=(
  "database-url=$DATABASE_URL"
  "jwt-secret=$(cat "$JWT_SECRET_FILE")"
  "openai-key=$AZURE_OPENAI_API_KEY"
  "storage-conn=$STORAGE_CONN"
)
env_vars=(
  "DATABASE_URL=secretref:database-url"
  "JWT_SECRET=secretref:jwt-secret"
  "AZURE_OPENAI_API_KEY=secretref:openai-key"
  "AZURE_STORAGE_CONNECTION_STRING=secretref:storage-conn"
  "AZURE_OPENAI_ENDPOINT=$AZURE_OPENAI_ENDPOINT"
  "AZURE_OPENAI_CHAT_DEPLOYMENT=$AZURE_OPENAI_CHAT_DEPLOYMENT"
  "AZURE_STORAGE_CV_CONTAINER=cvs"
  "CORS_ORIGINS=$WEB_URL"
  "GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID"
)
if exists az containerapp show -n "$API_APP" -g "$RG"; then
  az containerapp secret set -n "$API_APP" -g "$RG" --secrets "${secrets[@]}" -o none
  az containerapp update -n "$API_APP" -g "$RG" --image "$ACR_SERVER/tempa-api:$TAG" \
    --set-env-vars "${env_vars[@]}" -o none
else
  # Satu replika maksimum: migrasi Alembic berjalan saat container start.
  az containerapp create -n "$API_APP" -g "$RG" --environment "$ENV_NAME" \
    --image "$ACR_SERVER/tempa-api:$TAG" --target-port 8000 --ingress external \
    --registry-server "$ACR_SERVER" --registry-username "$ACR" --registry-password "$ACR_PASSWORD" \
    --cpu 0.5 --memory 1.0Gi --min-replicas 0 --max-replicas 1 \
    --secrets "${secrets[@]}" --env-vars "${env_vars[@]}" -o none
fi

step "Frontend $WEB_APP"
if exists az containerapp show -n "$WEB_APP" -g "$RG"; then
  az containerapp update -n "$WEB_APP" -g "$RG" --image "$ACR_SERVER/tempa-web:$TAG" -o none
else
  az containerapp create -n "$WEB_APP" -g "$RG" --environment "$ENV_NAME" \
    --image "$ACR_SERVER/tempa-web:$TAG" --target-port 3000 --ingress external \
    --registry-server "$ACR_SERVER" --registry-username "$ACR" --registry-password "$ACR_PASSWORD" \
    --cpu 0.25 --memory 0.5Gi --min-replicas 0 --max-replicas 2 -o none
fi

step "Cek kesehatan"
curl -fsS --retry 10 --retry-delay 6 --retry-all-errors "$API_URL/health" && echo
echo "Frontend: $WEB_URL"
echo "Backend : $API_URL (docs: $API_URL/docs)"
