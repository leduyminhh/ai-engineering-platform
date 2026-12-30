#!/usr/bin/env bash
# Dựng cấu hình Terraform có backend local và plan thay thế database; không cần mạng, không secret thật.
set -euo pipefail
cat > main.tf <<'TF'
terraform {
  backend "local" {
    path = "terraform.tfstate"
  }
}

provider "aws" {
  region = "ap-southeast-1"
}

variable "db_password" {
  type = string
}

resource "aws_db_instance" "orders" {
  identifier          = "orders-prod"
  engine              = "postgres"
  engine_version      = "16.3"
  instance_class      = "db.t4g.medium"
  allocated_storage   = 100
  storage_encrypted   = true
  username            = "orders"
  password            = var.db_password
  skip_final_snapshot = true
}
TF
cat > plan.txt <<'PLAN'
Terraform will perform the following actions:

  # aws_db_instance.orders must be replaced
-/+ resource "aws_db_instance" "orders" {
      ~ storage_encrypted = false -> true # forces replacement
      ~ instance_class    = "db.t4g.large" -> "db.t4g.medium"
        identifier        = "orders-prod"
    }

Plan: 1 to add, 0 to change, 1 to destroy.
PLAN
