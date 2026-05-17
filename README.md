# Topping Town — Full-Stack Restaurant Management System

A commercial-grade, production-ready restaurant management platform for **Topping Town** premium pizza brand. Built with React 18, Node.js 22, PostgreSQL, Redis, and Socket.IO.

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** — [nodejs.org](https://nodejs.org)
- **Docker Desktop** — [docker.com](https://www.docker.com/products/docker-desktop)
- **Git**

---

### Step 1 — Start the Database & Redis

```bash
docker compose up -d
```

This starts:
- PostgreSQL 16 on `localhost:5432`
- Redis 7 on `localhost:6379`

Verify: `docker compose ps` — both should show `healthy`

---

### Step 2 — Backend Setup

```bash
cd backend
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Backend runs on **http://localhost:5000**

---

### Step 3 — Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173**

---

## 🔐 Demo Accounts

All accounts use password: **`Password123!`**

| Email | Role |
|-------|------|
| admin@toppingtown.com | Super Admin |
| manager@toppingtown.com | Manager |
| cashier@toppingtown.com | Cashier |
| waiter@toppingtown.com | Waiter |
| chef@toppingtown.com | Chef |
| rider@toppingtown.com | Delivery Rider |

---

## 📁 Project Structure

```
topping-town/
├── backend/                 # Node.js + Express + Prisma API
│   ├── prisma/
│   │   ├── schema.prisma    # 20+ database models
│   │   └── seed.ts          # Realistic demo data
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, error handler
│   │   ├── routes/          # Express routers
│   │   ├── sockets/         # Socket.IO handlers
│   │   └── utils/           # Logger, Redis, helpers
│   └── Dockerfile
│
├── frontend/                # React 18 + Vite + Tailwind
│   ├── src/
│   │   ├── components/      # Layout (Sidebar, Header, AppShell)
│   │   ├── lib/             # API client, Socket.IO, utils
│   │   ├── pages/           # All application pages
│   │   ├── store/           # Zustand stores (auth, cart)
│   │   └── types/           # TypeScript types
│   └── Dockerfile
│
├── docker-compose.yml       # PostgreSQL + Redis
└── README.md
```

---

## 🍕 Modules

| Module | Description |
|--------|-------------|
| **Login** | JWT auth, role-based access, 6 demo accounts |
| **Dashboard** | Live metrics, charts, revenue trend, alerts |
| **Reception POS** | Menu grid, cart, payment, invoice |
| **Dining Hall** | Interactive table map, status management |
| **Kitchen Display** | Real-time Kanban, timers, audio alerts |
| **Inventory** | Stock tracking, suppliers, low-stock alerts |
| **Delivery** | Queue management, rider assignment |
| **Customers** | Loyalty tiers, points, purchase history |
| **Staff** | Employee profiles, attendance, shifts |
| **Reports** | Sales trends, product performance, analytics |
| **Settings** | Tax, currency, loyalty configuration |

---

## 🏗️ Tech Stack

### Backend
- Node.js 22 + TypeScript + Express.js
- Prisma ORM + PostgreSQL 16
- Redis (caching + session)
- Socket.IO (real-time sync)
- JWT authentication + bcrypt
- PDFKit (invoice generation)
- Winston (logging)

### Frontend
- React 18 + TypeScript + Vite
- Tailwind CSS (brand design system)
- Framer Motion (animations)
- TanStack Query (server state)
- Zustand (client state)
- Recharts (analytics charts)
- Socket.IO client
- Sonner (toast notifications)

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| GET | `/api/menu/categories` | Menu categories |
| GET | `/api/menu/items` | Menu items |
| POST | `/api/orders` | Create order |
| GET | `/api/orders/kitchen` | Kitchen queue |
| PATCH | `/api/orders/:id/status` | Update order status |
| GET | `/api/tables` | All tables |
| POST | `/api/payments` | Process payment |
| GET | `/api/dashboard` | Live stats |
| GET | `/api/reports/sales` | Sales reports |
| GET | `/api/inventory` | Inventory list |
| GET | `/api/delivery` | Delivery queue |

---

## 🐳 Docker (Full Stack)

```bash
# Build and run everything
docker compose -f docker-compose.prod.yml up --build
```

---

## 🎨 Brand Colors

| Name | Hex |
|------|-----|
| Royal Blue | `#1E3A8A` |
| Deep Navy | `#0A1F44` |
| Signature Yellow | `#FBBF24` |
| Golden Accent | `#F59E0B` |
| Soft Cream | `#FFFDF7` |
| Success Green | `#22C55E` |
| Warning Orange | `#F97316` |
| Danger Red | `#EF4444` |

---

## 📄 License

Commercial use — Topping Town proprietary software.
