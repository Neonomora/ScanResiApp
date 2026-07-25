# 🚀 Quick Start - Local Development with Docker

Jalankan aplikasi locally dengan PostgreSQL menggunakan Docker & docker-compose.

## Prerequisites

- Docker installed
- Docker Compose installed
- Port 3000, 5432, 80 available

## 1️⃣ Setup Local Environment

```bash
# Copy environment file
cp .env.example .env.local

# Edit .env.local with your settings
nano .env.local
```

## 2️⃣ Start Services with Docker Compose

```bash
# Start all services (PostgreSQL + Next.js + Nginx)
docker-compose up -d

# Verify services are running
docker-compose ps

# View logs
docker-compose logs -f app
```

## 3️⃣ Access Application

- **Application:** http://localhost:3000
- **Nginx (reverse proxy):** http://localhost (port 80)
- **PostgreSQL:** localhost:5432

## 4️⃣ Useful Docker Commands

```bash
# Stop all services
docker-compose down

# Stop with volume removal (cleanup database)
docker-compose down -v

# Rebuild container
docker-compose build --no-cache

# View specific service logs
docker-compose logs -f postgres
docker-compose logs -f app

# Execute command in container
docker-compose exec app npm run build

# SSH into container
docker-compose exec app sh
```

## 🐛 Development Workflow

### Hot Reload (Auto-refresh on code changes)

```bash
# Already enabled in docker-compose.yml
# Just edit files locally, changes auto-sync to container
```

### Access Database

```bash
# Connect to PostgreSQL inside container
docker-compose exec postgres psql -U scan_resi_user -d scan_resi_db

# List tables
\dt

# View resi data
SELECT * FROM resi;
```

### Clear Database & Start Fresh

```bash
# Remove volume
docker-compose down -v

# Restart (will recreate with init-db.sql)
docker-compose up -d postgres
docker-compose up -d app
```

## 📊 Production Checklist

Before deploying to AWS:

- [ ] Update `.env.local` with production secrets
- [ ] Change PostgreSQL password in `docker-compose.yml`
- [ ] Update `DATABASE_URL` in production settings
- [ ] Generate new `NEXTAUTH_SECRET` if using auth
- [ ] Test build: `npm run build`
- [ ] Test production start: `npm start`

## 🔗 For AWS Deployment

See [AWS_EC2_DEPLOYMENT_GUIDE.md](./AWS_EC2_DEPLOYMENT_GUIDE.md) for step-by-step AWS setup.

---

**Tips:**

- Use `docker-compose.prod.yml` for production deployments
- Always backup database before major updates
- Monitor container resource usage: `docker stats`
