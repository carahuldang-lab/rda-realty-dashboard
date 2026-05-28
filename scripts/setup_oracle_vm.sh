#!/usr/bin/env bash
# ============================================================================
# RDA Realty Dashboard — Oracle Cloud VM bootstrap
# Single command sets up: Docker, n8n, Caddy (TLS), Python scraper, cron-ready.
#
# Run on a fresh Ubuntu 22.04 ARM VM (4 OCPU / 24GB / Always Free):
#   curl -fsSL https://raw.githubusercontent.com/<you>/<repo>/main/scripts/setup_oracle_vm.sh | bash
# Or after SCP:
#   bash setup_oracle_vm.sh
#
# Expects you to have set: N8N_DOMAIN, EMAIL_FOR_CADDY, REPO_URL
# Edit the VARS block below, then run.
# ============================================================================
set -euo pipefail

# ---------------- VARS — edit these before running ----------------
N8N_DOMAIN="${N8N_DOMAIN:-n8n.rdarealty.com}"
EMAIL_FOR_CADDY="${EMAIL_FOR_CADDY:-carahuldang@gmail.com}"
REPO_URL="${REPO_URL:-}"  # e.g. https://github.com/yourorg/rda-realty-dashboard.git

# ---------------- 1. System packages ----------------
echo "==> Updating apt + installing base packages"
sudo apt update
sudo apt install -y docker.io docker-compose-v2 caddy git python3 python3-venv python3-pip curl

sudo usermod -aG docker "$USER"
echo "==> If this is the first time, you may need to logout/login for docker group to apply"

# ---------------- 2. Firewall (Oracle Cloud also needs Ingress rules in VCN) ----------------
echo "==> Allowing HTTP/HTTPS through iptables"
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80  -j ACCEPT  || true
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT  || true
sudo netfilter-persistent save || true

# ---------------- 3. Clone repo to /opt/rda ----------------
if [ -n "$REPO_URL" ]; then
  echo "==> Cloning repo to /opt/rda"
  sudo mkdir -p /opt/rda && sudo chown "$USER:$USER" /opt/rda
  if [ ! -d /opt/rda/.git ]; then
    git clone "$REPO_URL" /opt/rda
  else
    cd /opt/rda && git pull
  fi
fi

# ---------------- 4. Python scraper venv ----------------
if [ -d /opt/rda/scraper ]; then
  echo "==> Setting up scraper venv"
  cd /opt/rda/scraper
  python3 -m venv .venv
  source .venv/bin/activate
  pip install --upgrade pip
  pip install -r requirements.txt
  playwright install chromium
  playwright install-deps
  deactivate
fi

# ---------------- 5. n8n Docker container ----------------
echo "==> Starting n8n container"
mkdir -p ~/n8n_data
if [ ! -f ~/n8n.env ]; then
  cat > ~/n8n.env <<EOF
# Fill these in before restarting n8n
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
TELEGRAM_BOT_TOKEN=
TELEGRAM_ADMIN_CHAT_ID=
META_VERIFY_TOKEN=
META_PAGE_ACCESS_TOKEN=
EOF
  echo "==> Created ~/n8n.env — fill it in, then re-run this script's restart step"
fi

docker rm -f n8n 2>/dev/null || true
docker run -d --name n8n --restart unless-stopped \
  -p 127.0.0.1:5678:5678 \
  --env-file ~/n8n.env \
  -e N8N_HOST="$N8N_DOMAIN" \
  -e N8N_PROTOCOL=https \
  -e WEBHOOK_URL="https://$N8N_DOMAIN/" \
  -e GENERIC_TIMEZONE=Asia/Kolkata \
  -v ~/n8n_data:/home/node/.n8n \
  n8nio/n8n

# ---------------- 6. Caddy reverse proxy with automatic TLS ----------------
echo "==> Configuring Caddy for $N8N_DOMAIN"
sudo tee /etc/caddy/Caddyfile >/dev/null <<EOF
{
    email $EMAIL_FOR_CADDY
}

$N8N_DOMAIN {
    reverse_proxy localhost:5678
}
EOF
sudo systemctl enable caddy
sudo systemctl restart caddy

# ---------------- 7. Done ----------------
echo ""
echo "============================================================"
echo "  SETUP COMPLETE"
echo "============================================================"
echo "  n8n:        https://$N8N_DOMAIN"
echo "  Scraper:    /opt/rda/scraper (venv ready)"
echo "  Caddy logs: sudo journalctl -u caddy -f"
echo "  n8n logs:   docker logs -f n8n"
echo ""
echo "Next: open https://$N8N_DOMAIN in browser → set up your n8n owner account."
echo "Then import the workflow JSONs from /opt/rda/n8n/"
echo "============================================================"
