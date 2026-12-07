#!/bin/sh
# Run once as root on the Ubuntu droplet, before OpenTofu.
# Creates the unprivileged user "iga", installs Docker, adds swap, and
# leaves the public web ports closed.
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this as root: sudo sh infra/bootstrap.sh"
  exit 1
fi

if ! id iga >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash iga
fi
passwd -l iga >/dev/null 2>&1 || true

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg ufw git

if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi

usermod -aG docker iga
systemctl enable --now docker

if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
fi
grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab

install -d -m 700 -o iga -g iga /home/iga/.ssh
if [ -f /root/.ssh/authorized_keys ]; then
  cp /root/.ssh/authorized_keys /home/iga/.ssh/authorized_keys
  chown iga:iga /home/iga/.ssh/authorized_keys
  chmod 600 /home/iga/.ssh/authorized_keys
fi

ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw --force enable

echo "Host is ready. Log in again as iga, then run OpenTofu from infra/."
