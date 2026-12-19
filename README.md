# StockMaster

**Inventory Management System for small companies with stores or warehouses.**

A modern, full-stack inventory management solution built with **Python (FastAPI)** and **JavaScript (React)**.

## ✨ Features

- **🔐 Admin Login** - JWT-based authentication with role-based access control
- **📦 Product Management** - Create, edit, delete products with SKU, pricing, and stock levels
- **📥 Stock In/Out** - Track incoming and outgoing inventory transactions
- **📊 Automatic Stock Calculation** - Real-time stock levels updated automatically
- **⚠️ Low Stock Alerts** - Dashboard notifications when inventory falls below threshold
- **📤 CSV Import/Export** - Preview and import product CSV files; export products and transactions
- **🏬 Admin Setup** - Manage warehouses, stores, categories, and suppliers
- **👥 User Management** - Create users, assign roles, and disable accounts
- **📈 Dashboard Filters** - View accurate stock value, stock alerts, and movements by period and location
- **🌐 Preferences** - Choose English or Russian and select a display currency

## 🛠️ Tech Stack

| Layer        | Technology                                                      |
| ------------ | --------------------------------------------------------------- |
| **Frontend** | React 18, Vite, React Router, TanStack Query, Zustand, Recharts |
| **Backend**  | FastAPI, SQLAlchemy 2.0, Pydantic, JWT                          |
| **Database** | PostgreSQL                                                      |
| **Styling**  | Custom CSS with glassmorphism design                            |

## 🚀 Quick Start

### Docker (Recommended)

```bash
# Build and start all services
docker compose up -d --build

# Access the application
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000/docs
```

## 🔑 Default Login Credentials

| Field        | Value                 |
| ------------ | --------------------- |
| **Email**    | admin@stockmaster.com |
| **Password** | admin123              |

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the environment to change the bootstrap administrator credentials.
The default credentials are for local development; change them before exposing the application.

## 📁 Project Structure

```
StockMaster/
├── backend/
│   ├── app/
│   │   ├── api/          # API routes
│   │   ├── core/         # Config, database, security
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   └── main.py       # FastAPI entry point
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API services
│   │   ├── store/        # Zustand stores
│   │   └── App.jsx       # Main app
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

## 🔑 API Endpoints

| Method | Endpoint                      | Description                     |
| ------ | ----------------------------- | ------------------------------- |
| POST   | `/api/v1/auth/login`          | Login and get tokens            |
| GET    | `/api/v1/dashboard/summary`   | Dashboard metrics and movements |
| GET    | `/api/v1/products`            | List products                   |
| POST   | `/api/v1/products`            | Create product                  |
| POST   | `/api/v1/products/import`     | Validate and import a CSV file  |
| PUT    | `/api/v1/products/{id}`       | Update product                  |
| DELETE | `/api/v1/products/{id}`       | Delete product                  |
| GET    | `/api/v1/inventory/low-stock` | Get low stock alerts            |
| GET    | `/api/v1/transactions`        | List transactions               |
| POST   | `/api/v1/transactions`        | Create stock in/out transaction |
| GET    | `/api/v1/users`               | List users (admin only)         |
| PUT    | `/api/v1/users/{id}`          | Update user access and role     |

Product CSV imports accept semicolon- or comma-separated files. Required columns are `SKU` and `Name`; optional columns include `Description`, `Sale Price`, `Cost Price`, `Unit`, and `Stock`.

**Full API documentation available at:** `http://localhost:8000/docs`

## 👥 User Roles

| Role        | Permissions                            |
| ----------- | -------------------------------------- |
| **Admin**   | Full access to all features            |
| **Manager** | Create/edit products, manage inventory |
| **Staff**   | View inventory, create transactions    |

## 📝 License

MIT License
