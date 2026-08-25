output "bucket_name" {
  description = "S3 bucket that receives the Vite build."
  value       = aws_s3_bucket.website.id
}

output "website_url" {
  description = "Public HTTP endpoint for the S3 website."
  value       = "http://${aws_s3_bucket_website_configuration.website.website_endpoint}"
}

output "github_deploy_role_arn" {
  description = "Role ARN to store as the AWS_ROLE_ARN GitHub Actions variable."
  value       = aws_iam_role.github_deploy.arn
}
