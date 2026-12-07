locals {
  app_url   = var.enable_public ? "https://${var.public_domain}" : "http://127.0.0.1:3000"
  admin_url = var.enable_public ? "https://${var.admin_domain}" : ""
  source_hash = sha1(join("", concat(
    [
      filesha1("${path.module}/../Dockerfile"),
      filesha1("${path.module}/../package-lock.json"),
      filesha1("${path.module}/../package.json"),
      filesha1("${path.module}/../next.config.ts"),
      filesha1("${path.module}/../middleware.ts"),
      filesha1("${path.module}/../tsconfig.json"),
    ],
    [for f in fileset("${path.module}/../app", "**") : filesha1("${path.module}/../app/${f}")],
    [for f in fileset("${path.module}/../lib", "**") : filesha1("${path.module}/../lib/${f}")],
    [for f in fileset("${path.module}/../components", "**") : filesha1("${path.module}/../components/${f}")],
    [for f in fileset("${path.module}/../public", "**") : filesha1("${path.module}/../public/${f}")],
  )))
}

resource "docker_network" "igas" {
  name = "igas"
}

resource "docker_volume" "mongo" {
  name = "igas-mongo"
}

resource "docker_volume" "agreements" {
  name = "igas-agreements"
}

resource "docker_volume" "caddy" {
  name = "igas-caddy"
}

resource "docker_image" "mongo" {
  name         = "mongo:7.0.48"
  keep_locally = true
}

resource "docker_image" "caddy" {
  name         = "caddy:2.11.9-alpine"
  keep_locally = true
}

resource "docker_image" "app" {
  name = "igas-app:${substr(local.source_hash, 0, 12)}"
  build {
    context    = abspath("${path.module}/..")
    dockerfile = "Dockerfile"
  }
  triggers = {
    source = local.source_hash
  }
  keep_locally = false
}

resource "docker_container" "mongo" {
  name     = "igas-mongo"
  image    = docker_image.mongo.image_id
  restart  = "unless-stopped"
  must_run = true
  command  = ["mongod", "--wiredTigerCacheSizeGB", "0.25"]
  env = [
    "MONGO_INITDB_ROOT_USERNAME=${var.mongo_user}",
    "MONGO_INITDB_ROOT_PASSWORD=${var.mongo_password}",
    "MONGO_INITDB_DATABASE=igas",
  ]
  networks_advanced {
    name    = docker_network.igas.name
    aliases = ["mongo"]
  }
  mounts {
    type   = "volume"
    source = docker_volume.mongo.name
    target = "/data/db"
  }
  healthcheck {
    test         = ["CMD", "mongosh", "--quiet", "-u", var.mongo_user, "-p", var.mongo_password, "--authenticationDatabase", "admin", "--eval", "db.adminCommand('ping')"]
    interval     = "10s"
    timeout      = "5s"
    retries      = 10
    start_period = "30s"
  }
}

resource "docker_container" "app" {
  name         = "igas-app"
  image        = docker_image.app.image_id
  restart      = "unless-stopped"
  must_run     = true
  depends_on   = [docker_container.mongo]
  env = [
    "NODE_ENV=production",
    "TZ=Asia/Kolkata",
    "PORT=3000",
    "HOSTNAME=0.0.0.0",
    "PDF_DIR=/srv/igas/storage/agreements",
    "PLAYWRIGHT_BROWSERS_PATH=/ms-playwright",
    "MONGODB_URI=mongodb://${var.mongo_user}:${var.mongo_password}@mongo:27017/igas?authSource=admin",
    "SESSION_SECRET=${var.session_secret}",
    "ADMIN_EMAIL=${var.admin_email}",
    "ADMIN_PASSWORD=${var.admin_password}",
    "APP_URL=${local.app_url}",
    "ADMIN_URL=${local.admin_url}",
    "VAPID_PUBLIC_KEY=${var.vapid_public_key}",
    "VAPID_PRIVATE_KEY=${var.vapid_private_key}",
    "VAPID_SUBJECT=${var.vapid_subject}",
  ]
  networks_advanced {
    name    = docker_network.igas.name
    aliases = ["app"]
  }
  mounts {
    type   = "volume"
    source = docker_volume.agreements.name
    target = "/srv/igas/storage"
  }

  dynamic "ports" {
    for_each = var.enable_public ? [] : [1]
    content {
      internal = 3000
      external = 3000
      ip       = "127.0.0.1"
    }
  }
}

resource "local_file" "caddyfile" {
  count    = var.enable_public ? 1 : 0
  filename = "${path.module}/.generated/Caddyfile"
  content = templatefile("${path.module}/Caddyfile.tftpl", {
    public_domain = var.public_domain
    admin_domain  = var.admin_domain
  })
}

resource "docker_container" "caddy" {
  count      = var.enable_public ? 1 : 0
  name       = "igas-caddy"
  image      = docker_image.caddy.image_id
  restart    = "unless-stopped"
  must_run   = true
  depends_on = [docker_container.app, local_file.caddyfile]
  networks_advanced {
    name = docker_network.igas.name
  }
  ports {
    internal = 80
    external = 80
  }
  ports {
    internal = 443
    external = 443
  }
  mounts {
    type   = "bind"
    source = abspath("${path.module}/.generated/Caddyfile")
    target = "/etc/caddy/Caddyfile"
  }
  mounts {
    type   = "volume"
    source = docker_volume.caddy.name
    target = "/data"
  }
}
