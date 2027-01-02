# ▸ 7
docker run -d --name ml-friend \
  -p 3001:3000 -e HERO="Айбек" ml-praise > id2.txt
sleep 3
curl -s localhost:3001
docker rm -f ml-friend
# ◂
