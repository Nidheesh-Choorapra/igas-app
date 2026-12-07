output "private_url" {
  value = "http://127.0.0.1:3000"
}

output "sign_url" {
  value = var.enable_public ? "https://${var.public_domain}" : "http://127.0.0.1:3000"
}

output "admin_url" {
  value = var.enable_public ? "https://${var.admin_domain}" : "http://127.0.0.1:3000"
}
