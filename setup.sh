#!/usr/bin/env bash
# Installs Kommi on a fresh Ubuntu or Debian server.
#   sudo bash setup.sh
# It asks for your domain, installs what is missing, starts the site and prints the link for finishing
# the setup in your browser. Running it again later is safe: it keeps your settings and only updates.
set -euo pipefail

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
note() { printf '  %s\n' "$*"; }
stop() { printf '\n\033[31mStopped: %s\033[0m\n' "$*" >&2; exit 1; }

cd "$(dirname "$0")"
[ "$(id -u)" -eq 0 ] || stop "Please run this as root:  sudo bash setup.sh"
[ -f docker-compose.yml ] || stop "Run this from inside the project folder (the one with docker-compose.yml)."
command -v apt-get >/dev/null || stop "This installer is made for Ubuntu and Debian servers."

# ---- 1. The domain -----------------------------------------------------------------
if [ -f .env ] && grep -q '^DOMAIN=' .env; then
  DOMAIN=$(grep '^DOMAIN=' .env | head -1 | cut -d= -f2-)
  say "Updating the site at $DOMAIN"
else
  say "Which domain should the site use?"
  note "Type it without https://, for example: commissions.yourname.com"
  while :; do
    read -r -p "  Domain: " DOMAIN
    DOMAIN=$(printf '%s' "$DOMAIN" | tr 'A-Z' 'a-z' | sed -e 's#^https\?://##' -e 's#/.*$##' -e 's/[[:space:]]//g')
    printf '%s' "$DOMAIN" | grep -Eq '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' && break
    note "That does not look like a domain. Try again."
  done
fi

# The certificate for https can only be issued once the domain points at this server.
SERVER_IP=$(curl -4 -fsS --max-time 8 https://api.ipify.org 2>/dev/null || true)
DOMAIN_IP=$(getent ahostsv4 "$DOMAIN" 2>/dev/null | awk 'NR==1 {print $1}' || true)
if [ -n "$SERVER_IP" ] && [ "$DOMAIN_IP" != "$SERVER_IP" ]; then
  say "Heads up: $DOMAIN does not point at this server yet."
  note "This server's address is ${SERVER_IP}. The domain currently leads to: ${DOMAIN_IP:-nowhere}."
  note "Add an A record for the domain with the value $SERVER_IP where you bought the domain."
  note "New records can take a few minutes (sometimes an hour) to work."
  read -r -p "  Continue anyway? The site starts working once the record is in place. [y/N] " answer
  case "$answer" in y | Y | yes) ;; *) stop "Add the record, wait a few minutes and run this again." ;; esac
fi

# ---- 2. What the server needs ------------------------------------------------------
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  say "Installing Docker (this takes a minute or two)"
  curl -fsSL https://get.docker.com | sh >/dev/null
fi

# Small servers run out of memory while building without some swap space.
MEMORY_MB=$(awk '/MemTotal/ {print int($2 / 1024)}' /proc/meminfo)
if [ "$MEMORY_MB" -lt 1900 ] && [ "$(swapon --noheadings | wc -l)" -eq 0 ] && [ ! -e /swapfile ]; then
  say "Adding swap space, because this server has little memory"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >>/etc/fstab
fi

if command -v ufw >/dev/null && ufw status | grep -q 'Status: active'; then
  ufw allow 80/tcp >/dev/null && ufw allow 443 >/dev/null
fi

# ---- 3. Settings file --------------------------------------------------------------
if [ ! -f .env ]; then
  SETUP_CODE=$(head -c 12 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 14)
  printf 'DOMAIN=%s\nSETUP_CODE=%s\n' "$DOMAIN" "$SETUP_CODE" >.env
  chmod 600 .env
fi
grep -q '^DOMAIN=' .env || echo "DOMAIN=$DOMAIN" >>.env
SETUP_CODE=$(grep '^SETUP_CODE=' .env | head -1 | cut -d= -f2- || true)

# ---- 4. Get the site and start it --------------------------------------------------
# Sets one line of .env, which docker compose reads every time, also when run by hand later.
set_env() {
  if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else echo "$1=$2" >>.env; fi
}

# A released version, unchanged, is downloaded ready to run. Building needs far more memory than
# running, and every server would build the very same thing. Anything else is built here.
TAG=$(git describe --exact-match --tags HEAD 2>/dev/null || true)
if [ -n "$TAG" ] && git diff --quiet HEAD -- 2>/dev/null; then
  set_env KOMMI_IMAGE ghcr.io/notetuwu/kommi
  set_env KOMMI_VERSION "$TAG"
  say "Downloading Kommi ${TAG#v}"
  if ! docker compose pull app; then
    note "The download did not work, so the site is built on this server instead (3 to 10 minutes)."
    docker compose build app
  fi
else
  set_env KOMMI_IMAGE kommi-local
  set_env KOMMI_VERSION latest
  say "Building the site from this folder (the first time takes 3 to 10 minutes)"
  docker compose build app
fi

docker compose up -d

printf '  Waiting for the site to start'
for _ in $(seq 1 60); do
  status=$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q app)" 2>/dev/null || true)
  [ "$status" = healthy ] && break
  printf '.'
  sleep 3
done
echo
[ "${status:-}" = healthy ] || stop "The site did not start. Show what went wrong with:  docker compose logs --tail 50 app"

# Every build leaves the previous version and its building steps behind, and over a year of updates
# that fills a small disk. Only what nothing uses any more is removed; the site and its data stay.
docker image prune -f >/dev/null 2>&1 || true
docker builder prune -f >/dev/null 2>&1 || true

# ---- 5. Done -----------------------------------------------------------------------
NEEDS_SETUP=$(docker compose exec -T app node -e "fetch('http://127.0.0.1:8787/api/public/site').then(r=>r.json()).then(d=>console.log(d.needsSetup?'yes':'no'))" 2>/dev/null || echo unknown)
if [ "$NEEDS_SETUP" = yes ] && [ -n "$SETUP_CODE" ]; then
  say "The site is running. One step left: open this link in your browser"
  printf '\n    https://%s/setup/%s\n\n' "$DOMAIN" "$SETUP_CODE"
  note "There you choose your login and your artist name. The link is only for you: do not share it."
  note "If the browser says the page is not secure, wait two minutes and reload: the certificate is still being made."
else
  say "Done. Your site is up to date at https://$DOMAIN"
fi
