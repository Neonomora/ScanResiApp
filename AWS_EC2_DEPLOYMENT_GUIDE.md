# AWS EC2 Free Tier Deployment Guide

## 📋 Prerequisites

- AWS Account with Free Tier access
- t2.micro EC2 instance (1 year free)
- Ubuntu 22.04 LTS AMI
- Domain name (optional, but recommended)

## 🚀 Step-by-Step Setup

### Step 1: Launch EC2 Instance

1. Go to [AWS Console](https://console.aws.amazon.com/ec2)
2. Click **Launch Instances**
3. **Choose AMI:** Ubuntu 22.04 LTS (Free Tier eligible)
4. **Instance Type:** t2.micro (Free Tier)
5. **Configure Security Group:**
   - Allow SSH (Port 22) from your IP
   - Allow HTTP (Port 80) from anywhere (0.0.0.0/0)
   - Allow HTTPS (Port 443) from anywhere (0.0.0.0/0)
6. **Storage:** 30 GB (Free Tier eligible)
7. **Launch** and save your `.pem` key file

### Step 2: Connect to EC2

```bash
# Set permissions on key file
chmod 400 your-key-file.pem

# Connect via SSH
ssh -i your-key-file.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

### Step 3: Update System & Install Dependencies

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Node.js (v18 LTS)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs npm

# Install Docker
sudo apt install -y docker.io docker-compose

# Add ubuntu user to docker group
sudo usermod -aG docker ubuntu
newgrp docker

# Verify installations
node --version
npm --version
docker --version
docker-compose --version
```

### Step 4: Setup PostgreSQL (In-server)

Option A: **PostgreSQL in Docker** (Recommended)

```bash
# Create app directory
mkdir -p ~/scan-resi-app && cd ~/scan-resi-app

# Create docker-compose.yml (copy from project)
# Edit docker-compose.yml and change password

# Start PostgreSQL container
docker-compose up -d postgres

# Verify
docker ps
```

Option B: **PostgreSQL System Package** (More resources)

```bash
sudo apt install -y postgresql postgresql-contrib

# Create database and user
sudo -u postgres createdb scan_resi_db
sudo -u postgres createuser scan_resi_user
sudo -u postgres psql -c "ALTER USER scan_resi_user WITH PASSWORD 'your_password';"
```

### Step 5: Clone & Setup Application

```bash
cd ~/scan-resi-app

# Clone your repository (or upload files)
git clone https://github.com/YOUR_USERNAME/scan-resi-app.git .

# Install dependencies
npm install

# Create .env.local with production settings
cat > .env.local << EOF
NODE_ENV=production
DATABASE_URL=postgresql://scan_resi_user:your_password@localhost:5432/scan_resi_db
OCR_SPACE_API_KEY=YOUR_API_KEY
WA_API_URL=https://api.fonnte.com/send
WA_API_KEY=YOUR_WA_KEY
NEXTAUTH_URL=http://YOUR_EC2_PUBLIC_IP
NEXTAUTH_SECRET=$(openssl rand -base64 32)
EOF

# Build application
npm run build
```

### Step 6: Setup Systemd Service for Auto-start

```bash
# Create systemd service file
sudo tee /etc/systemd/system/scan-resi.service > /dev/null << EOF
[Unit]
Description=Scan Resi Next.js Application
After=network.target postgresql.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/scan-resi-app
Environment="NODE_ENV=production"
Environment="PATH=/usr/bin:/usr/local/bin"
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable scan-resi
sudo systemctl start scan-resi

# Check status
sudo systemctl status scan-resi
```

### Step 7: Setup Nginx Reverse Proxy

```bash
# Install Nginx
sudo apt install -y nginx

# Create Nginx config
sudo tee /etc/nginx/sites-available/scan-resi > /dev/null << EOF
upstream nextjs_backend {
    server 127.0.0.1:3000;
}

server {
    listen 80;
    server_name YOUR_DOMAIN_OR_IP;

    location / {
        proxy_pass http://nextjs_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    # API endpoints
    location /api {
        proxy_pass http://nextjs_backend;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }

    # Static files
    location ~* \\.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        proxy_pass http://nextjs_backend;
        proxy_cache_valid 200 1h;
        add_header Cache-Control "public, max-age=3600";
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/scan-resi /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test Nginx config
sudo nginx -t

# Start Nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

### Step 8: Setup SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate (replace with your domain)
sudo certbot certonly --standalone -d yourdomain.com

# Update Nginx to use SSL
sudo nano /etc/nginx/sites-available/scan-resi
# Add:
# listen 443 ssl http2;
# ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
# ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

# Test and reload
sudo nginx -t
sudo systemctl reload nginx

# Auto-renew certificates
sudo systemctl enable certbot.timer
```

### Step 9: Monitor Application

```bash
# View logs
sudo systemctl status scan-resi
sudo journalctl -u scan-resi -f

# View Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# Check disk usage
df -h

# Check memory
free -h
```

## 📊 Performance Tuning for t2.micro

### Optimize Node.js

```bash
# Edit systemd service
sudo systemctl edit scan-resi

# Add under [Service]:
# Environment="NODE_OPTIONS=--max-old-space-size=512"
```

### Setup Swap (Important for t2.micro - only 1GB RAM)

```bash
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
sudo swapon -s

# Make permanent
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### Enable Gzip Compression in Nginx

```bash
# Already configured in nginx.conf
sudo systemctl reload nginx
```

## 🔧 Troubleshooting

### App won't start

```bash
# Check service status
sudo systemctl status scan-resi

# View logs
sudo journalctl -u scan-resi -n 50

# Check port 3000 is open
sudo netstat -tlnp | grep 3000
```

### Database connection fails

```bash
# Test PostgreSQL connection
psql -U scan_resi_user -d scan_resi_db -h localhost

# Check env variables
cat .env.local
```

### Nginx not proxying

```bash
# Test config
sudo nginx -t

# Check if service is running
sudo systemctl status nginx

# View error logs
sudo tail -f /var/log/nginx/error.log
```

## 💾 Backup Strategy

### Backup Database

```bash
# Daily backup script
sudo tee /usr/local/bin/backup-db.sh > /dev/null << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/ubuntu/backups"
mkdir -p $BACKUP_DIR
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
pg_dump -U scan_resi_user scan_resi_db | gzip > $BACKUP_DIR/scan_resi_$TIMESTAMP.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -mtime +30 -delete
EOF

sudo chmod +x /usr/local/bin/backup-db.sh

# Add to crontab
sudo crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-db.sh
```

### Backup to S3 (Optional)

```bash
# Install AWS CLI
pip3 install awscli

# Configure AWS credentials
aws configure

# Add to backup script
aws s3 cp $BACKUP_DIR/scan_resi_$TIMESTAMP.sql.gz s3://your-bucket/backups/
```

## 🚨 Security Best Practices

- ✅ Use strong PostgreSQL password
- ✅ Enable UFW firewall (allow only necessary ports)
- ✅ Use SSL/TLS certificates
- ✅ Rotate API keys regularly
- ✅ Use environment variables for secrets
- ✅ Enable automatic security updates
- ✅ Monitor CloudWatch for suspicious activity

## 📈 Monitoring

### CloudWatch Integration

```bash
# AWS provides free tier CloudWatch monitoring
# View metrics in AWS Console > CloudWatch > Instances
```

### Application Health Check Endpoint

```javascript
// Add to src/app/api/health/route.js
export async function GET() {
  return Response.json({ status: "ok", timestamp: new Date() });
}
```

---

**Estimated Costs:**

- EC2 t2.micro: FREE (1 year)
- Data transfer: $0-2/month (depending on usage)
- **Total: ~FREE first year**

Untuk pertanyaan atau issues, buka GitHub issues di repository Anda!
