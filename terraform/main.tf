
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {}

resource "docker_image" "nginx" {
  name = "nginx:latest"
}

resource "docker_container" "web" {
  name  = "medical-web"
  image = docker_image.nginx.image_id

  ports {
    internal = 80
    external = 8080
  }
}

# Image officielle MySQL
resource "docker_image" "mysql" {
  name = "mysql:8.4"
}

# Volume pour conserver les données
resource "docker_volume" "mysql_data" {
  name = "medical-mysql-data"
}

# Conteneur MySQL
resource "docker_container" "mysql" {
  name  = "medical-mysql"
  image = docker_image.mysql.image_id

  env = [
    "MYSQL_ROOT_PASSWORD=${var.mysql_root_password}",
    "MYSQL_DATABASE=medical_db"
  ]

  ports {
    internal = 3306
    external = 3307
  }

  volumes {
    volume_name    = docker_volume.mysql_data.name
    container_path = "/var/lib/mysql"
  }
}
