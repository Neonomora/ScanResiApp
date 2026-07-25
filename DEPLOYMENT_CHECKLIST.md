# Deployment Checklist for AWS EC2

## Pre-Deployment (Local)

- [ ] Code tested locally with `npm run dev`
- [ ] Database migrated from SQLite to PostgreSQL
- [ ] Environment variables configured in `.env.local`
- [ ] All secrets secured (API keys, passwords)
- [ ] `.gitignore` configured properly
- [ ] `npm run build` passes without errors
- [ ] Dependencies clean: `npm install`
- [ ] Docker image builds: `docker build -t scan-resi-app .`
- [ ] docker-compose works locally: `docker-compose up -d`

## AWS Setup

- [ ] EC2 t2.micro instance launched
- [ ] Security group configured (ports 22, 80, 443)
- [ ] Key pair downloaded and secured
- [ ] Elastic IP assigned (optional but recommended)
- [ ] Ubuntu 22.04 LTS running
- [ ] SSH access verified

## On EC2 Instance

### System Setup

- [ ] Ubuntu updated: `sudo apt update && sudo apt upgrade -y`
- [ ] Node.js 18 installed and verified
- [ ] Docker installed and user added to docker group
- [ ] docker-compose installed
- [ ] PostgreSQL installed (or Docker container created)
- [ ] Swap configured (1GB) for t2.micro stability

### Application Setup

- [ ] Repository cloned or uploaded
- [ ] `npm install` completed
- [ ] `.env.local` created with production settings
- [ ] `npm run build` successful
- [ ] Database initialized with `init-db.sql`

### Service Configuration

- [ ] Systemd service created and enabled
- [ ] Application starts with: `sudo systemctl start scan-resi`
- [ ] Service auto-starts on reboot: `sudo systemctl enable scan-resi`
- [ ] Application accessible on localhost:3000

### Nginx Setup

- [ ] Nginx installed
- [ ] Site config created at `/etc/nginx/sites-available/scan-resi`
- [ ] Site symlinked to sites-enabled
- [ ] Nginx config tests: `sudo nginx -t`
- [ ] Nginx running: `sudo systemctl status nginx`
- [ ] Application accessible on port 80

### SSL/TLS (If using custom domain)

- [ ] Domain DNS pointing to EC2 public IP
- [ ] Certbot installed: `sudo apt install -y certbot python3-certbot-nginx`
- [ ] Certificate generated: `sudo certbot certonly --standalone -d yourdomain.com`
- [ ] Nginx updated with SSL config
- [ ] Auto-renewal configured: `sudo systemctl enable certbot.timer`
- [ ] HTTPS working on port 443

## Testing

- [ ] Health check endpoint working: `curl http://EC2_IP/api/health`
- [ ] API endpoints responding
- [ ] Database queries working
- [ ] OCR API integration working
- [ ] WhatsApp API integration working
- [ ] Static assets loading
- [ ] No console errors in browser

## Monitoring & Logging

- [ ] Application logs accessible: `sudo journalctl -u scan-resi -f`
- [ ] Nginx error logs checked
- [ ] Nginx access logs monitored
- [ ] Database connections stable
- [ ] CPU/Memory usage normal (use `free -h`, `df -h`)
- [ ] Swap usage monitored

## Security Verification

- [ ] SSH key secured (chmod 400)
- [ ] PostgreSQL password strong
- [ ] API keys not in version control
- [ ] `.env.local` not committed to git
- [ ] UFW firewall configured (optional): `sudo ufw enable`
- [ ] Allowed ports: 22 (SSH), 80 (HTTP), 443 (HTTPS)

## Backup & Recovery

- [ ] Database backup script created
- [ ] Backup tested: `sudo /usr/local/bin/backup-db.sh`
- [ ] Backup location verified
- [ ] AWS S3 backup configured (optional)
- [ ] Recovery procedure documented

## Performance Optimization

- [ ] Gzip compression enabled in Nginx
- [ ] Static file caching configured
- [ ] Database indexes created
- [ ] slow query log monitored
- [ ] Application memory limit set (512MB for t2.micro)

## Ongoing Maintenance

### Weekly

- [ ] Check system logs for errors
- [ ] Monitor disk space
- [ ] Test backup process

### Monthly

- [ ] Review database size
- [ ] Analyze application performance
- [ ] Check for security updates
- [ ] Verify backup integrity

### Quarterly

- [ ] Update Node.js dependencies: `npm update`
- [ ] Security audit
- [ ] Database optimization
- [ ] Review CloudWatch metrics

## Post-Deployment

- [ ] DNS configured (if using custom domain)
- [ ] Application URL shared with team
- [ ] Monitoring dashboard setup
- [ ] Incident response plan documented
- [ ] Team trained on monitoring alerts

---

## Quick Verification Commands

```bash
# Check application status
sudo systemctl status scan-resi

# Check Nginx status
sudo systemctl status nginx

# View application logs
sudo journalctl -u scan-resi -n 50

# Check database connection
psql -U scan_resi_user -d scan_resi_db -h localhost -c "SELECT COUNT(*) FROM resi;"

# Check disk space
df -h

# Check memory
free -h

# Check CPU usage
top -b -n 1 | head -20
```

---

**Deployment Date:** ******\_\_\_******  
**Deployed By:** ******\_\_\_******  
**Notes:** ******\_\_\_******
