# Открытка в контейнере nginx: http://localhost:8080
export MSYS_NO_PATHCONV=1

# ▸ 1
docker run -d --name ml-card -p 8080:80 nginx:alpine > id.txt
sleep 1
curl -s localhost:8080 | grep title
# ◂

# ▸ 2
docker ps --filter name=ml-card --format "{{.Names}}: {{.Image}}, {{.State}}"
docker logs ml-card 2> start.txt | grep -c "GET /"
# ◂

# ▸ 3
docker stop ml-card
docker ps -a --filter name=ml-card --format "{{.Names}}: {{.State}}"
docker rm ml-card
# ◂

# ▸ 4
docker run -d --name ml-card -p 8080:80 \
  -v ./card:/usr/share/nginx/html nginx:alpine > id.txt
sleep 1
curl -s localhost:8080 | grep title
# ◂

# ▸ 5
echo "Айбек, приезжай! Вода +22" > card/text.txt
curl -s localhost:8080/text.txt
# ◂
