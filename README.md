## Communication Aggregator System – Backend

### 1. Overview

This repository contains a **3‑microservice backend** that simulates a Communication Aggregator:

- **Task Router Service** – public API, validates requests, applies routing logic, and publishes messages to Kafka.
- **Delivery Service** – consumes channel‑specific messages from Kafka, simulates sending (Email/SMS/WhatsApp), and stores status in MongoDB.
- **Logging Service** – receives structured log events from other services and indexes them into Elasticsearch for observability (Kibana).

All services are independent Node.js/Express apps and can be run locally on separate ports or in separate containers.

### 2. Architecture Overview

- **Client → Task Router (REST)**  
  - Endpoint: `POST /messages`  
  - Validates input (`channel`, `to`, `body`), enforces idempotency using a message ID, enriches with trace information, and publishes to Kafka topics based on `channel`:
    - `delivery.email`
    - `delivery.sms`
    - `delivery.whatsapp`

- **Task Router → Kafka (Async)**  
  - Uses Kafka as the **message broker** to decouple request handling from delivery.
  - Each channel has its own topic so consumers can scale independently.

- **Kafka → Delivery Service (Consumers)**  
  - Delivery service runs three consumers:
    - `email.consumer` → `delivery.email`
    - `sms.consumer` → `delivery.sms`
    - `whatsapp.consumer` → `delivery.whatsapp`
  - Each consumer:
    - Simulates delivery (no real third‑party integrations).
    - Upserts a record into the `deliveries` collection in MongoDB.
    - Emits a structured log to the Logging Service.

- **Services → Logging Service (REST)**  
  - Other services call `POST /logs` with JSON log entries that include:
    - `service`, `level`, `traceId`, `spanId`, `message`, and `meta` (e.g. `messageId`, `channel`, `to`).
  - Logging service writes logs to Elasticsearch so they can be explored via Kibana.

- **Observability and Tracing**
  - A `traceId` is generated at Task Router when a request first arrives.
  - The same `traceId` flows through Kafka and is included in all logs for that request.
  - This makes it easy to reconstruct an end‑to‑end journey in Kibana.

### 3. Communication Method and Reasoning

- **HTTP REST for Client → Task Router**
  - Simple, familiar interface for external clients and Postman.
  - Allows immediate feedback: the client quickly knows if a message is accepted and queued.

- **Kafka for Task Router → Delivery**
  - **Asynchronous** communication so that request handling is fast and not blocked by sending delays.
  - Natural fit for fan‑out routing based on channel, and for adding consumers without changing the producer.
  - Topics per channel (`delivery.email`, `delivery.sms`, `delivery.whatsapp`) allow fine‑grained scaling and independent failure handling.

- **HTTP REST for Service → Logging**
  - Simple ingestion endpoint (`POST /logs`) that any internal service can call.
  - Keeps logging out of the main service process while centralising index and storage concerns.

This mix of REST + Kafka gives a clear separation between **synchronous API** and **asynchronous processing**, which is exactly what the assignment is asking for.

### 4. Local Setup

#### 4.1 Prerequisites

- Node.js (LTS)
- npm
- Docker and Docker Compose
- A MongoDB instance reachable via connection string (e.g. Atlas or local Mongo)

#### 4.2 Environment Variables

Each service has its own `.env` file (not committed). Typical values:

- **Task Router Service (`services/task-router/.env`)**
  - `PORT=3000`
  - `KAFKA_BROKER=localhost:9092`
  - `KAFKA_TOPIC_EMAIL=delivery.email`
  - `KAFKA_TOPIC_SMS=delivery.sms`
  - `KAFKA_TOPIC_WHATSAPP=delivery.whatsapp`
  - `LOGGING_URL=http://localhost:3002/logs`

- **Delivery Service (`services/delivery/.env`)**
  - `PORT=3001`
  - `KAFKA_BROKER=localhost:9092`
  - `KAFKA_TOPIC_EMAIL=delivery.email`
  - `KAFKA_TOPIC_SMS=delivery.sms`
  - `KAFKA_TOPIC_WHATSAPP=delivery.whatsapp`
  - `MONGO_URI=<your-mongodb-connection-string>`
  - `LOGGING_URL=http://localhost:3002/logs`

- **Logging Service (`services/logger/.env`)**
  - `PORT=3002`
  - `ELASTIC_URL=http://localhost:9200`
  - `ELASTIC_INDEX=aggregator-logs`

> Note: For a real deployment, Redis would be used for idempotency; in this prototype, an in‑memory store is used to keep the code simple while matching the HLD behaviour.

#### 4.3 Install Dependencies

From the project root:

```bash
npm install
```

This installs dependencies for all services via npm workspaces.

#### 4.4 Start Infrastructure (Kafka + Elasticsearch)

From the project root:

```bash
docker compose up -d
```

This brings up:

- Zookeeper
- Kafka (with topics `delivery.email`, `delivery.sms`, `delivery.whatsapp` pre‑created)
- Elasticsearch (single node, no security, on port `9200`)

You can verify Elasticsearch with:

```bash
curl http://localhost:9200
```

#### 4.5 Start the Services

Open three terminals and run:

- **Task Router Service**

```bash
cd services/task-router
npm run dev
```

- **Delivery Service**

```bash
cd services/delivery
npm run dev
```

- **Logging Service**

```bash
cd services/logger
npm run dev
```

Health endpoints:

- Task Router: `GET http://localhost:3000/health`
- Delivery: `GET http://localhost:3001/health`
- Logger: `GET http://localhost:3002/health`

### 5. How to Exercise the Flow (Postman / cURL)

#### 5.1 Create a Message (Task Router)

**Request**

- Method: `POST`
- URL: `http://localhost:3000/messages`
- Body (JSON), for example:

```json
{
  "id": "11111111-2222-3333-4444-555555555555",
  "channel": "email",
  "to": "test@example.com",
  "body": "Hello from aggregator",
  "metadata": {
    "source": "postman-demo"
  }
}
```

**Expected response**

```json
{
  "messageId": "11111111-2222-3333-4444-555555555555",
  "traceId": "<uuid>",
  "status": "queued"
}
```

Sending the same `id` again will return `status: "duplicate_ignored"` to demonstrate idempotency.

#### 5.2 Check Delivery Status (Delivery Service)

Once the Delivery service consumer has processed the Kafka message, you can query the status:

- Method: `GET`
- URL: `http://localhost:3001/deliveries/11111111-2222-3333-4444-555555555555`

If processing succeeded, you will see a document similar to:

```json
{
  "_id": "...",
  "messageId": "11111111-2222-3333-4444-555555555555",
  "channel": "email",
  "to": "test@example.com",
  "body": "Hello from aggregator",
  "status": "DELIVERED",
  "attempts": 1,
  "traceId": "<same-trace-id>",
  "createdAt": "...",
  "updatedAt": "..."
}
```

#### 5.3 Inspect Logs (Logging Service / Elasticsearch)

Every significant step produces a structured log that is:

1. Sent via `POST http://localhost:3002/logs`.
2. Printed to the console by the logging service.
3. Indexed into Elasticsearch (index `aggregator-logs` by default).

You can:

- Watch the logger service console to see logs go by.
- Use Kibana (pointed at `http://localhost:9200`) to query by:
  - `service` (e.g. `"task-router"`, `"delivery-service"`)
  - `traceId` to follow full request journeys.

### 6. Postman Collection Notes

You can quickly build a Postman collection with three folders:

- **Task Router**
  - `GET {{task_router_base_url}}/health`
  - `POST {{task_router_base_url}}/messages`
- **Delivery**
  - `GET {{delivery_base_url}}/health`
  - `GET {{delivery_base_url}}/deliveries/:messageId`
- **Logging**
  - `GET {{logger_base_url}}/health`
  - `POST {{logger_base_url}}/logs`

With environment variables:

- `task_router_base_url = http://localhost:3000`
- `delivery_base_url = http://localhost:3001`
- `logger_base_url = http://localhost:3002`

This is the collection you can export and attach with the assignment.

### 7. Using ngrok for External Testing

For the live demo or external testing, you can expose local services via ngrok:

- Task Router:

```bash
ngrok http 3000
```

- Delivery:

```bash
ngrok http 3001
```

Share the generated HTTPS URLs with the interviewer so they can call your `/messages` and `/deliveries/:messageId` endpoints over the internet while everything runs on your machine.



