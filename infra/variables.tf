variable "mongo_user" {
  type    = string
  default = "iga"
}

variable "mongo_password" {
  type      = string
  sensitive = true

  validation {
    condition     = can(regex("^[A-Za-z0-9_-]{16,}$", var.mongo_password))
    error_message = "Use at least 16 letters, numbers, underscore or hyphen."
  }
}

variable "session_secret" {
  type      = string
  sensitive = true

  validation {
    condition     = length(var.session_secret) >= 32
    error_message = "SESSION_SECRET must be at least 32 characters."
  }
}

variable "admin_email" {
  type    = string
  default = "igasatelier@gmail.com"
}

variable "admin_password" {
  type      = string
  sensitive = true

  validation {
    condition     = length(var.admin_password) >= 8
    error_message = "Use at least 8 characters."
  }
}

variable "vapid_public_key" {
  type    = string
  default = ""
}

variable "vapid_private_key" {
  type      = string
  sensitive = true
  default   = ""
}

variable "vapid_subject" {
  type    = string
  default = "mailto:igasatelier@gmail.com"
}

variable "enable_public" {
  description = "Publish ports 80 and 443. Leave false until the domain points at this server."
  type        = bool
  default     = false
}

variable "public_domain" {
  description = "Bare domain clients use to sign, such as igasmakeover.com."
  type        = string
  default     = ""
}

variable "admin_domain" {
  description = "Studio login host, such as app.igasmakeover.com."
  type        = string
  default     = ""
}

check "public_domains" {
  assert {
    condition     = !var.enable_public || (var.public_domain != "" && var.admin_domain != "" && var.public_domain != var.admin_domain)
    error_message = "Set public_domain and admin_domain to two different hostnames before enable_public."
  }
}
