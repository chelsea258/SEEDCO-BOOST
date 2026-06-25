# System Architecture & Database ERD

This document details the system design, components, and data structures for **BOOST SeedCo Nexus AI**.

---

## 🏗️ Core Architecture Overview

The system is built following **Clean Architecture** and **Domain-Driven Design (DDD)** principles to maximize testability, loose coupling, and maintainability.

```mermaid
graph TD
    subgraph Client Layer
        Web[React / TS Web Portal]
        Mobile[Extension Officer Mobile App]
        USSD[SMS / USSD Gateway]
    end

    subgraph API Gateway Layer
        Gateway[YARP / Nginx Reverse Proxy]
        Auth[JWT Authenticator & RBAC Middleware]
    end

    subgraph Core Backend Layer
        API[ASP.NET Core Web API]
        Domain[Domain Model Entities & Agregates]
        App[Application Services / MediatR Handlers]
        Infra[Infrastructure / Data Layer]
    end

    subgraph Storage Layer
        Postgres[(PostgreSQL Relational DB)]
        Redis[(Redis Cache & Session DB)]
    end

    Client Layer --> API Gateway Layer
    API Gateway Layer --> Core Backend Layer
    Core Backend Layer --> Storage Layer
```

---

## 🗄️ Relational Database ERD

The database uses PostgreSQL as the primary transactional storage engine. Below is the relational structure.

```mermaid
erDiagram
    USERS {
        uuid UserId PK
        varchar Name
        varchar Role "Farmer, Officer, CEO, Warehouse, Guest"
        varchar PhoneNumber UNIQUE
        varchar PasswordHash
        timestamp CreatedAt
    }
    
    FARMS {
        uuid FarmId PK
        uuid FarmerId FK "References USERS.UserId"
        varchar FarmName
        decimal Latitude
        decimal Longitude
        varchar SoilType
        decimal SoilOrganicCarbon
    }

    SEED_VERIFICATIONS {
        uuid VerificationId PK
        varchar SerialCode UNIQUE
        varchar SeedVariety
        varchar Status "Genuine, Fake"
        decimal Latitude
        decimal Longitude
        timestamp CheckedAt
    }

    OUTBREAKS {
        uuid OutbreakId PK
        uuid ReporterId FK "References USERS.UserId"
        varchar DiseaseName
        varchar Severity "Low, Medium, High"
        decimal Latitude
        decimal Longitude
        varchar Status "Unresolved, In-Treatment, Resolved"
        timestamp ReportedAt
    }

    INVENTORIES {
        uuid ItemId PK
        varchar SeedVariety
        integer QuantityMT
        varchar DepotLocation
        timestamp LastUpdated
    }

    USERS ||--o{ FARMS : "owns"
    USERS ||--o{ OUTBREAKS : "reports"
    USERS ||--o{ SEED_VERIFICATIONS : "validates"
```

---

## 📶 Offline-First Synchronization Strategy

For mobile clients and low-bandwidth users, the platform leverages local caching using SQLite:

1. **Local Writes**: When the network status is `offline`, transactions (outbreak reports, soil tests) are committed to a local SQLite database on the mobile device.
2. **Sync Queue**: Sync payloads are placed in a serial queue.
3. **Background Sync**: An active Service Worker or background task detects when cellular or Wi-Fi signals return, executing a batch sync payload to `/api/v1/sync/upload` with automatic conflict resolution.
