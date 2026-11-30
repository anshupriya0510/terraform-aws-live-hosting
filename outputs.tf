
output "public_ip" {
  description = "Public IP address of the game server"
  value       = aws_instance.web.public_ip
}

output "website_url" {
  description = "Public URL of Space Defender"
  value       = "http://${aws_instance.web.public_ip}"
}

output "instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.web.id
}
