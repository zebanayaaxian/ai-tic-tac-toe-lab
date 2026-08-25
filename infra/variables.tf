variable "aws_region" {
  description = "AWS region used for the website bucket."
  type        = string
  default     = "us-west-2"
}

variable "project_name" {
  description = "Name prefix used for AWS resources."
  type        = string
  default     = "ai-tic-tac-toe-lab"
}

variable "bucket_name" {
  description = "Optional globally unique bucket name. Defaults to project name plus AWS account ID."
  type        = string
  default     = null
  nullable    = true
}

variable "github_owner" {
  description = "GitHub organization or user that owns the repository."
  type        = string
  default     = "Axian-Inc"
}

variable "github_repository" {
  description = "GitHub repository allowed to deploy."
  type        = string
  default     = "ai-tic-tac-toe-lab"
}

variable "github_branch" {
  description = "GitHub branch allowed to deploy."
  type        = string
  default     = "main"
}

variable "github_oidc_provider_arn" {
  description = "ARN of an existing GitHub OIDC provider. Leave null to create one in this account."
  type        = string
  default     = null
  nullable    = true
}

variable "github_oidc_subject" {
  description = "Optional exact GitHub OIDC subject override for repositories using immutable subject claims."
  type        = string
  default     = null
  nullable    = true
}
