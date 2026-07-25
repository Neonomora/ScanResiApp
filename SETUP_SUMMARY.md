# 🎯 AWS EC2 Free Tier Setup Summary

## ✅ What's Been Setup

Aplikasi Anda sudah dikonfigurasi untuk production-ready di AWS EC2 Free Tier dengan:

### 1. **Database Migration**

- ✅ Dual-support: SQLite (development) & PostgreSQL (production)
- ✅ Database abstraction layer: `src/lib/db-pool.js`
- ✅ PostgreSQL initialization script: `init-db.sql`
- ✅ Automatic table creation dengan indexes

### 2. **Docker Setup**

- ✅ `Dockerfile` - Multi-stage build, optimized
- ✅ `docker-compose.yml` - PostgreSQL + Next.js + Nginx
- ✅ `.dockerignore` - Exclude unnecessary files
- ✅ `.env.example` - Environment template

### 3. **Infrastructure as Code**

- ✅ `nginx.conf` - Reverse proxy, gzip compression, caching
- ✅ Systemd service configuration (auto-start)
- ✅ Swap memory setup untuk t2.micro stability

### 4. **Deployment**

- ✅ `deploy.sh` - Fully automated deployment script
- ✅ `AWS_EC2_DEPLOYMENT_GUIDE.md` - Step-by-step instructions
- ✅ `DEPLOYMENT_CHECKLIST.md` - Pre/during/post deployment checks
- ✅ `QUICK_START_DOCKER.md` - Local development guide

### 5. **Monitoring & Health**

- ✅ `/api/health` endpoint untuk status checking
- ✅ Docker health checks configured
- ✅ Logging setup untuk troubleshooting

### 6. **API Updates**

- ✅ `src/app/api/resi/route.js` - Updated ke db-pool
- ✅ `src/app/api/send-wa/route.js` - Updated ke db-pool
- ✅ Parameterized queries (SQL injection protection)

---

## 🚀 Next Steps untuk Deploy ke AWS

### Step 1: Setup Local Development (Optional)

```bash
# Test locally dengan Docker
docker-compose up -d

# Access: http://localhost:3000
# Database: PostgreSQL di port 5432

# Stop
docker-compose down -v
```

### Step 2: Prepare AWS

1. Login ke [AWS Console](https://console.aws.amazon.com)
2. Launch EC2 t2.micro instance (Ubuntu 22.04 LTS)
3. Setup security group:
   - SSH (22): Your IP
   - HTTP (80): 0.0.0.0/0
   - HTTPS (443): 0.0.0.0/0

### Step 3: Deploy (1 command!)

```bash
# On your EC2 instance:
ssh -i your-key.pem ubuntu@YOUR_EC2_IP

# Clone repository
git clone <YOUR_REPO> ~/scan-resi-app
cd ~/scan-resi-app

# Make deploy script executable
chmod +x deploy.sh

# Run automated deployment
./deploy.sh

# Follow prompts to set up .env.local
```

### Step 4: Verify Deployment

```bash
# Check service status
sudo systemctl status scan-resi

# Check health
curl http://YOUR_EC2_IP/api/health

# View logs
sudo journalctl -u scan-resi -f
```

### Step 5: Setup Domain (Optional)

```bash
# Update Nginx config dengan domain Anda
sudo nano /etc/nginx/sites-available/scan-resi

# Setup SSL dengan Let's Encrypt
sudo certbot certonly --standalone -d yourdomain.com
sudo certbot --nginx -d yourdomain.com
```

---

## 📊 Architecture Overview

```
Internet → Nginx (Reverse Proxy, SSL/TLS, Gzip)
         → Next.js App (Port 3000)
         → PostgreSQL (Port 5432)
```

## 💾 Cost Estimation (AWS Free Tier)

- **EC2 t2.micro:** FREE (750 hours/month, 1 year)
- **Data Transfer:** ~$0-2/month (generous free tier)
- **Total:** **~FREE untuk tahun pertama**

Setelah free tier berakhir:

- EC2 t2.micro: ~$8-10/month
- Data transfer: ~$1-2/month
- **Total: ~$10-12/month**

---

## 🔧 File Structure

```
scan-resi-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.js          ← NEW: Health check
│   │   │   ├── resi/route.js            ← UPDATED: db-pool
│   │   │   ├── scan-ai/route.js         ← (unchanged)
│   │   │   ├── send-wa/route.js         ← UPDATED: db-pool
│   │   │   └── webhook/...              ← (unchanged)
│   │   ├── page.jsx                     ← (unchanged)
│   │   └── layout.jsx
│   ├── components/
│   ├── lib/
│   │   ├── db.js                        ← OLD: Keep for backward compat
│   │   ├── db-pool.js                   ← NEW: Production DB layer
│   │   └── parser.js
├── docker-compose.yml                   ← NEW: Docker setup
├── Dockerfile                           ← NEW: Container image
├── nginx.conf                           ← NEW: Web server config
├── init-db.sql                          ← NEW: DB initialization
├── deploy.sh                            ← NEW: Auto-deploy script
├── .env.example                         ← NEW: Env template
├── .gitignore                           ← UPDATED
├── AWS_EC2_DEPLOYMENT_GUIDE.md          ← NEW: Step-by-step guide
├── DEPLOYMENT_CHECKLIST.md              ← NEW: QA checklist
├── QUICK_START_DOCKER.md                ← NEW: Local dev guide
└── package.json                         ← UPDATED: Added pg, dotenv
```

---

## ⚡ Production Optimization Tips

### 1. Database

```sql
-- Indexes sudah dibuat di init-db.sql
-- Query cache bisa ditambah di Nginx
```

### 2. Node.js

```bash
# Set memory limit for t2.micro (1GB RAM)
NODE_OPTIONS="--max-old-space-size=512"
```

### 3. Nginx

```
# Gzip compression enabled
# Static file caching enabled
# Connection pooling configured
```

### 4. Monitoring

```bash
# Monitor service
sudo systemctl status scan-resi

# Monitor logs
sudo journalctl -u scan-resi -f

# Monitor resources
htop
```

---

## 🆘 Troubleshooting

### Service won't start

```bash
sudo systemctl status scan-resi
sudo journalctl -u scan-resi -n 50
```

### Database connection failed

```bash
# Test connection
psql -U scan_resi_user -d scan_resi_db -h localhost

# Check credentials in .env.local
cat .env.local
```

### Port 3000 already in use

```bash
sudo netstat -tlnp | grep 3000
sudo kill -9 <PID>
```

### Nginx not proxying

```bash
sudo nginx -t
sudo systemctl restart nginx
tail -f /var/log/nginx/error.log
```

---

## 📚 Dokumentasi Lengkap

- **Untuk deployment step-by-step:** Lihat [AWS_EC2_DEPLOYMENT_GUIDE.md](./AWS_EC2_DEPLOYMENT_GUIDE.md)
- **Untuk local development:** Lihat [QUICK_START_DOCKER.md](./QUICK_START_DOCKER.md)
- **Untuk pre-deployment checks:** Lihat [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)

---

**Ready to deploy? Good luck! 🚀**

Untuk questions, buka issue di GitHub repository Anda.
