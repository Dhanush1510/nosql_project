# Kafka Docker Compose

This file starts a local Zookeeper and Kafka broker on ports 2181 and 9092 respectively.

Usage:

1. Ensure Docker is installed and running.
2. From the project root run:

```bash
docker compose -f docker-compose.kafka.yml up -d
```

3. Verify Kafka is listening on 127.0.0.1:9092:

```powershell
Test-NetConnection -ComputerName 127.0.0.1 -Port 9092
```

4. To stop:

```bash
docker compose -f docker-compose.kafka.yml down
```

Notes:
- `KAFKA_ADVERTISED_LISTENERS` is set to `127.0.0.1:9092` so your local kafkajs client can connect using IPv4.
- If you modify `KAFKA_BROKERS` in `server/.env`, restart the backend afterwards.
