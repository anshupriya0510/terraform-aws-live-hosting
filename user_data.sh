
#!/bin/bash
set -euxo pipefail

dnf update -y
dnf install -y nginx

mkdir -p /usr/share/nginx/html

printf '%s' "${index_html_b64}" | base64 -d > /usr/share/nginx/html/index.html
printf '%s' "${style_css_b64}" | base64 -d > /usr/share/nginx/html/style.css
printf '%s' "${game_js_b64}" | base64 -d > /usr/share/nginx/html/game.js

chown -R nginx:nginx /usr/share/nginx/html

systemctl enable nginx
systemctl start nginx
