# Travel Assistant

Hệ thống gồm 3 phần: **frontend** (React), **backend** (8 microservice Spring Boot), và **chatbot** (FastAPI + Gemini RAG).

## 1. Yêu cầu cài đặt

| Công cụ | Phiên bản | Dùng cho |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | mới nhất | Kafka, MySQL, MongoDB, Neo4j |
| [JDK](https://adoptium.net/) | 21 | Backend (Spring Boot) |
| [Node.js](https://nodejs.org/) | 18+ | Frontend (React) |
| [Python](https://www.python.org/) | 3.10+ | Chatbot (FastAPI) |

Không cần cài Maven/sẵn Kafka/MySQL/MongoDB/Neo4j riêng — `./mvnw` (Maven Wrapper) tự tải Maven, và các DB chạy qua Docker Compose.

## 2. Khởi động hạ tầng (Docker)

```bash
cd backend
docker compose up -d
```

Khởi động 4 container:

| Service | Port | Tài khoản |
|---|---|---|
| MySQL | 3306 | root / root |
| MongoDB | 27017 | root / root |
| Neo4j | 7474 (UI), 7687 (bolt) | neo4j / 12345678 |
| Kafka | 9094 | — |

Kiểm tra: `docker ps` phải thấy `kafka`, `mysql`, `mongodb`, `neo4j` đều `Up`.

> Lần đầu chạy MySQL, cần tạo sẵn các database rỗng mà từng service dùng (xem `application.yaml` của mỗi service để biết tên database, mặc định JPA tự tạo bảng nếu database đã tồn tại).

## 3. Chạy backend (8 service)

Mỗi service có `application.yaml` riêng dưới `backend/<tên-service>/src/main/resources/`. Cổng mặc định:

| Service | Port |
|---|---|
| api-gateway | 8888 |
| identity-service | 8080 |
| profile-service | 8081 |
| notification-service | 8082 |
| post-service | 8083 |
| file-service | 8084 |
| chat-service | 8085 |
| search-service | 8086 |

Chạy từng service (mở 8 terminal, hoặc chạy nền):

```bash
cd backend/identity-service && ./mvnw spring-boot:run
cd backend/profile-service && ./mvnw spring-boot:run
cd backend/notification-service && ./mvnw spring-boot:run
cd backend/post-service && ./mvnw spring-boot:run
cd backend/file-service && ./mvnw spring-boot:run
cd backend/chat-service && ./mvnw spring-boot:run
cd backend/search-service && ./mvnw spring-boot:run
cd backend/api-gateway && ./mvnw spring-boot:run
```

Luôn khởi động `api-gateway` **sau cùng** (nó route request tới các service khác qua tiền tố `/api/v1/...`, ví dụ `/api/v1/identity/...` → identity-service).

Tất cả request từ frontend nên đi qua gateway ở **http://localhost:8888**, không gọi trực tiếp từng service.

Đăng nhập Google (identity-service) dùng OAuth client ID có sẵn trong `application.yaml`; nếu cần đổi, set biến môi trường `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` trước khi chạy.

## 4. Chạy chatbot (FastAPI + Gemini)

```bash
cd chatbot
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Mở `.env` và điền `GOOGLE_API_KEY` (lấy ở [Google AI Studio](https://aistudio.google.com/apikey) — bắt buộc, chatbot không chạy được nếu thiếu).

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Chatbot chạy ở **http://localhost:8000** (xem API docs tại `/docs`).

## 5. Chạy frontend (React)

```bash
cd frontend
npm install
npm start
```

Mở **http://localhost:3000**.

## 6. Kiểm tra nhanh (smoke test)

```bash
curl http://localhost:3000            # frontend
curl http://localhost:8000/docs       # chatbot
curl http://localhost:8888/api/v1/identity/users -X POST -d "{}" -H "Content-Type: application/json"
# -> 401 là bình thường (thiếu token), 404/Connection refused mới là lỗi
```

## 7. Thứ tự khởi động khuyến nghị

1. Docker Desktop → `docker compose up -d` (hạ tầng)
2. 7 backend service → `api-gateway` (sau cùng)
3. Chatbot (`uvicorn`)
4. Frontend (`npm start`)

## 8. Build production

```bash
# Frontend
cd frontend && npm run build

# Backend (kiểm tra compile từng service)
cd backend/<service> && ./mvnw -o compile test-compile
```

> Không set biến môi trường `CI=true` khi build frontend — CRA sẽ biến một số ESLint warning có sẵn thành lỗi chặn build.

## 9. Cấu trúc thư mục

```
backend/     8 microservice Spring Boot + docker-compose.yml (hạ tầng)
frontend/    React (CRA) + MUI
chatbot/     FastAPI + Gemini + Chroma (RAG)
```
