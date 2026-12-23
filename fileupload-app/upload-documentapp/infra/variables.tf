variable "region" {
  type    = string
  default = "eu-west-2"
}

variable "project" {
  type    = string
  default = "upload-documentapp"
}

variable "instance_type" {
  type    = string
  default = "t3.small"
}

variable "disk_size_gb" {
  type    = number
  default = 20
}

variable "max_file_size_mb" {
  type    = number
  default = 25
}

variable "max_files_per_upload" {
  type    = number
  default = 20
}
