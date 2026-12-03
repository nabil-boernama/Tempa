# Deploy Tempa ke Azure (#10)

Aturan lab DTETI (Senpro): **satu VM per kelompok** di resource group masing-masing, size
`Standard_B2ls_v2` (2 vCPU, 4 GiB), Linux (Ubuntu Server LTS), satu OS disk Standard SSD/HDD
LRS maksimal 32 GiB tanpa data disk, satu Public IP Standard + NSG (tanpa NAT Gateway, Load
Balancer, Application Gateway, Azure Firewall). Nama VM `reguler-kelompok-16`. VM hanya boleh
dinyalakan mulai H-1 presentasi dan dimatikan asisten setelah penilaian. Resource di luar
ketentuan dimatikan tanpa pemberitahuan. Karena itu Container Apps dan PostgreSQL Flexible tidak
dipakai.

## Yang berjalan

| Komponen | Di mana |
| :--- | :--- |
| VM `reguler-kelompok-16` | `Resource_Group_16-18`, southeastasia, `https://tempa-16.southeastasia.cloudapp.azure.com` |
| Postgres 16 + pgvector, backend, frontend, Caddy (HTTPS Let's Encrypt) | Docker Compose di VM: `deploy/docker-compose.prod.yml` |
| File CV | Azure Blob, Storage Account `tempastf2ff3d`, container privat `cvs` |
| LLM / embedding | Azure OpenAI `OpenAI-16-ClaudeFinalBoss` |
| STT/TTS | Azure Speech `Speech-16-ClaudeFinalBoss` |

NSG hanya membuka 80/443 untuk publik dan 22 untuk IP tertentu. Port Postgres, backend, dan
frontend tidak dibuka; semua lewat Caddy.

## Membuat VM (H-1 presentasi)

```bash
az vm create -g Resource_Group_16-18 -n reguler-kelompok-16 -l southeastasia \
  --image Canonical:ubuntu-24_04-lts:server:latest --size Standard_B2ls_v2 \
  --admin-username azureuser --ssh-key-values ~/.ssh/<kunci>.pub \
  --public-ip-sku Standard --public-ip-address-dns-name tempa-16 \
  --public-ip-address-allocation static --nsg-rule NONE \
  --os-disk-size-gb 32 --storage-sku StandardSSD_LRS --custom-data infra/azure/cloud-init.yaml
az network nsg rule create -g Resource_Group_16-18 --nsg-name reguler-kelompok-16NSG \
  -n allow-web --priority 200 --access Allow --protocol Tcp --direction Inbound \
  --source-address-prefixes Internet --destination-port-ranges 80 443
az network nsg rule create -g Resource_Group_16-18 --nsg-name reguler-kelompok-16NSG \
  -n allow-ssh-<nama> --priority 100 --access Allow --protocol Tcp --direction Inbound \
  --source-address-prefixes <ip-anda>/32 --destination-port-ranges 22
```

`infra/azure/cloud-init.yaml` memasang `docker.io`, `docker-compose-v2`, `git`, swap 2 GiB, dan menambahkan
`azureuser` ke grup docker.

## Auto-deploy (CD)

Setiap merge/push ke `main` ter-deploy otomatis **setelah job CI Backend dan Frontend sukses**.
VM menjalankan `deploy/auto-deploy.sh` tiap 30 detik lewat systemd timer
(`deploy/systemd/tempa-deploy.{service,timer}`): cek commit terbaru `main`, cek status CI lewat
API GitHub, lalu `git merge --ff-only` dan `docker compose up -d --build`. Commit dengan CI gagal
dilewati. Tidak perlu membuka SSH untuk GitHub atau secret Azure di repo.

Jarak dari merge sampai live kira-kira: durasi CI (~1 menit) + sampai 30 detik tunggu timer + build
(~3–6 menit). Saat container diganti, situs bisa 502 beberapa detik.

```bash
journalctl -u tempa-deploy -f                 # lihat log deploy
systemctl list-timers tempa-deploy.timer      # jadwal berikutnya
sudo systemctl start tempa-deploy.service     # paksa cek sekarang
```

Pasang di VM baru:
`sudo cp /opt/tempa/deploy/systemd/tempa-deploy.* /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now tempa-deploy.timer`

## Deploy manual

```bash
ssh azureuser@tempa-16.southeastasia.cloudapp.azure.com
cd /opt/tempa && git pull
cd deploy && docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml logs -f backend   # cek log
```

Pertama kali: `git clone https://github.com/nabil-boernama/Tempa.git /opt/tempa`, lalu buat
`deploy/.env` dari `deploy/.env.example` (mode 600). Migrasi database jalan otomatis saat
backend start.

## Akses anggota tim

- **SSH:** kirim public key (`~/.ssh/id_ed25519.pub`) dan IP publik ke pemegang akses. Kunci
  ditambahkan dengan `az vm user update -g Resource_Group_16-18 -n reguler-kelompok-16 -u azureuser
  --ssh-key-value "<public key>"`, lalu buat aturan NSG `allow-ssh-<nama>` untuk IP tersebut.
- **Tanpa SSH:** anggota yang punya akses ke resource group bisa menjalankan perintah lewat
  `az vm run-command invoke -g Resource_Group_16-18 -n reguler-kelompok-16 --command-id RunShellScript --scripts "..."`.
