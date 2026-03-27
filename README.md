# RentFlow

Production-ready multi-landlord SaaS property management platform. Manage properties, units, tenants, leases, payments, maintenance, and documents — all in one place.

## Prerequisites

- [Node.js 20](https://nodejs.org/)
- [Docker](https://www.docker.com/) (for Postgres, Redis, MinIO)
- [Flutter 3.19+](https://flutter.dev/docs/get-started/install)

## Quick Start

```bash
# 1. Clone and copy env
cp .env.example .env

# 2. Start infrastructure
docker-compose up -d postgres redis minio

# 3. Backend
cd backend
npm install
npm run seed         # Creates demo data (runs TypeORM synchronize automatically)
npm run start:dev    # http://localhost:3001

# 4. Frontend (new terminal)
cd frontend
npm install
npm run dev          # http://localhost:3000

# 5. Mobile (new terminal)
cd mobile
flutter pub get
flutter run          # Requires Android emulator or device
```

## Run Everything in Docker

```bash
docker-compose up
```

## Ports

| Service         | URL                              |
|-----------------|----------------------------------|
| API             | http://localhost:3001            |
| Web App         | http://localhost:3000            |
| Swagger Docs    | http://localhost:3001/api/docs   |
| MinIO Console   | http://localhost:9001            |
| Nginx           | http://localhost:80              |

## Demo Credentials

| Role     | Email                  | Password    |
|----------|------------------------|-------------|
| Landlord | demo@rentflow.app      | Demo1234!   |
| Tenant   | alice@example.com      | Tenant1234! |

## Stack

- **Backend** — NestJS, TypeORM, Postgres 16, Redis 7, MinIO, BullMQ, Nodemailer
- **Frontend** — Next.js 14, TanStack Query, Recharts, Radix UI, Tailwind CSS
- **Mobile** — Flutter, Riverpod, GoRouter, fl_chart, Firebase Messaging
- **Infra** — Docker Compose, Nginx

## Project Structure

```
rentflow/
├── backend/          # NestJS REST API (port 3001)
├── frontend/         # Next.js 14 web app (port 3000)
├── mobile/           # Flutter mobile app
├── nginx/            # Nginx reverse proxy config
├── docker-compose.yml
└── .env.example
```

## Firebase (Mobile Push Notifications)

Push notifications require a real Firebase project:

```bash
cd mobile
dart pub global activate flutterfire_cli
flutterfire configure
```

Replace the stub in `lib/firebase_options.dart` with the generated file.

## Features

- Multi-landlord SaaS with JWT auth (landlord, staff, tenant roles)
- Property & unit management with occupancy tracking
- Tenant & lease management with document storage (MinIO)
- Automated monthly payment record creation (daily cron)
- Auto-mark payments late after 5 days past due (daily cron)
- 12-month revenue analytics with CSV export
- Maintenance request tracking with image uploads
- Email reminders via BullMQ (weekly lease-expiry alerts)
- Tenant portal (separate login, own lease/payments/maintenance/documents)
- Swagger API docs at `/api/docs`
