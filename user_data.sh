
#!/bin/bash
set -euxo pipefail

dnf update -y
dnf install -y nginx curl

mkdir -p /usr/share/nginx/html

cd /usr/share/nginx/html

curl -fL https://raw.githubusercontent.com/anshupriya0510/terraform-aws-live-hosting/main/index.html -o index.html
curl -fL https://raw.githubusercontent.com/anshupriya0510/terraform-aws-live-hosting/main/style.css -o style.css
curl -fL https://raw.githubusercontent.com/anshupriya0510/terraform-aws-live-hosting/main/game.js -o game.js

chown -R nginx:nginx /usr/share/nginx/html

systemctl enable nginx
systemctl start nginx

