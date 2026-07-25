#!/bin/bash
# deploy.sh - Automated deployment script for AWS EC2
# Usage: ./deploy.sh

set -e

echo "🚀 Starting Scan Resi App Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as correct user
if [ "$USER" != "ubuntu" ]; then
  echo -e "${RED}❌ This script must be run as 'ubuntu' user${NC}"
  exit 1
fi

# Step 1: Update system
echo -e "${YELLOW}📦 Step 1: Updating system packages...${NC}"
sudo apt update && sudo apt upgrade -y

# Step 2: Install Node.js if not already installed
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}📦 Step 2: Installing Node.js v18...${NC}"
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt install -y nodejs npm
else
  echo -e "${GREEN}✓ Node.js already installed${NC}"
fi

# Step 3: Install Docker if not already installed
if ! command -v docker &> /dev/null; then
  echo -e "${YELLOW}📦 Step 3: Installing Docker...${NC}"
  sudo apt install -y docker.io docker-compose
  sudo usermod -aG docker ubuntu
  newgrp docker
else
  echo -e "${GREEN}✓ Docker already installed${NC}"
fi

# Step 4: Create app directory
echo -e "${YELLOW}📁 Step 4: Creating app directory...${NC}"
mkdir -p ~/scan-resi-app
cd ~/scan-resi-app

# Step 5: Pull latest code from git
echo -e "${YELLOW}🔄 Step 5: Pulling latest code...${NC}"
if [ -d .git ]; then
  git pull origin main
else
  echo -e "${RED}⚠️  Git repository not found. Please clone the repository manually:${NC}"
  echo "git clone <YOUR_REPO_URL> ~/scan-resi-app"
  exit 1
fi

# Step 6: Setup environment
echo -e "${YELLOW}⚙️  Step 6: Setting up environment...${NC}"
if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo -e "${YELLOW}⚠️  Please edit .env.local with your settings:${NC}"
  echo "nano .env.local"
  read -p "Press Enter when done..."
fi

# Step 7: Install dependencies
echo -e "${YELLOW}📦 Step 7: Installing dependencies...${NC}"
npm install

# Step 8: Build application
echo -e "${YELLOW}🔨 Step 8: Building application...${NC}"
npm run build

# Step 9: Start PostgreSQL (using Docker)
echo -e "${YELLOW}🐘 Step 9: Starting PostgreSQL...${NC}"
docker-compose up -d postgres

# Wait for PostgreSQL to be ready
echo "Waiting for PostgreSQL to be ready..."
sleep 10

# Step 10: Create systemd service
echo -e "${YELLOW}⚙️  Step 10: Creating systemd service...${NC}"
sudo tee /etc/systemd/system/scan-resi.service > /dev/null << EOF
[Unit]
Description=Scan Resi Next.js Application
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/scan-resi-app
Environment="NODE_ENV=production"
Environment="PATH=/usr/bin:/usr/local/bin"
EnvironmentFile=/home/ubuntu/scan-resi-app/.env.local
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

# Step 11: Setup Nginx
echo -e "${YELLOW}🔗 Step 11: Setting up Nginx...${NC}"
if ! command -v nginx &> /dev/null; then
  sudo apt install -y nginx
fi

sudo tee /etc/nginx/sites-available/scan-resi > /dev/null << 'EOF'
upstream nextjs_backend {
    server 127.0.0.1:3000;
}

server {
    listen 80;
    server_name _;

    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    location / {
        proxy_pass http://nextjs_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
    }

    location /api {
        proxy_pass http://nextjs_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Static files caching
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        proxy_pass http://nextjs_backend;
        proxy_cache_valid 200 1h;
        add_header Cache-Control "public, max-age=3600";
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/scan-resi /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl restart nginx

# Step 12: Enable and start service
echo -e "${YELLOW}🚀 Step 12: Starting services...${NC}"
sudo systemctl daemon-reload
sudo systemctl enable scan-resi
sudo systemctl restart scan-resi

# Step 13: Setup swap (for t2.micro stability)
echo -e "${YELLOW}💾 Step 13: Setting up swap memory...${NC}"
if [ ! -f /swapfile ]; then
  sudo fallocate -l 1G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
  echo -e "${GREEN}✓ Swap configured${NC}"
else
  echo -e "${GREEN}✓ Swap already exists${NC}"
fi

# Step 14: Verification
echo -e "${YELLOW}🔍 Step 14: Verifying installation...${NC}"
sleep 5

echo ""
echo -e "${GREEN}✅ Deployment completed!${NC}"
echo ""
echo "📊 Service Status:"
sudo systemctl status scan-resi --no-pager
echo ""
echo "📝 Logs:"
echo "sudo journalctl -u scan-resi -n 20 -f"
echo ""
echo "🔗 Health Check:"
echo "curl http://localhost/api/health"
echo ""
echo "📈 Monitoring:"
echo "top -b -n 1 | head -20"
echo ""
