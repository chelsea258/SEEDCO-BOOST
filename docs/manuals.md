# BOOST SeedCo Nexus AI — User Manual, Admin Manual, Deployment Guide & Risk Assessment

---

## PART 1: USER MANUAL

### 1.1 Farmer Portal

**Getting Started**
1. Open your web browser and navigate to `https://nexus.seedco.co.zw`, or for feature phone users, dial `*143#`.
2. Log in using your registered mobile number and PIN.
3. First-time users: tap **Register** and complete your farm profile (name, location, soil type, farm size).

**Core Features for Farmers**

| Feature | How to Access | Description |
|---|---|---|
| AI Crop Doctor | Left sidebar → AI Crop Doctor | Upload or take a photo of a diseased leaf for instant diagnosis |
| Seed Matcher | Left sidebar → Seed Matcher AI | Input soil and weather data to match best Seed Co hybrids |
| Weather Alerts | Dashboard home → Weather card | View forecast and AI-generated planting advice |
| Seed Verification | Left sidebar → Anti-Fake Scan | Input serial code from seed bag to verify authenticity |
| Digital Passport | Left sidebar → Farmer Passport | View XP points, badges, and farm history |

**USSD Feature Phone Access (No Internet Required)**

| Code | Action |
|---|---|
| `*143#` | Open Seed Co USSD main menu |
| Option 1 | Verify seed bag serial code |
| Option 2 | View weather advisory for your district |
| Option 3 | Check grain market prices |
| Option 4 | Report a crop disease outbreak |
| Option 5 | Exit the session |

> **Tip (Shona)**: Gadzirisa mbeu yako nekushanya *143# pa phone yako. Hausi bata internet.
>
> **Tip (Ndebele)**: Hlola imbewu yakho ngokutsintsa *143# ku phone yakho. Akudingeki internet.

---

### 1.2 Extension Officer App Usage

1. Log in with your **Officer** role credentials.
2. Use the **GPS capture** tool to tag your exact field location.
3. Submit field reports including:
   - Disease observations (select from dropdown list)
   - Uploaded crop photos
   - Voice notes (recorded directly in the app)
4. Reports are automatically synced to the GIS hotspot map visible to agronomists and management.
5. **Offline mode**: All reports are stored locally on the device and queued for sync when connectivity returns.

---

### 1.3 Agronomist & Management Portal

The Agronomist dashboard provides:
- **GIS Intelligence Map** — Overlay toggleable layers (Farms, Outbreaks, Warehouses, Logistics Routes)
- **Yield Projections** — Predicted t/ha by region based on current weather and hybrid data
- **Outbreak Heatmap** — Disease spread radius indicators with severity level classification
- **Extension Officer Reports** — Structured field reports from all deployed officers

---

### 1.4 CEO / Executive Console

The Executive Console features:
- **National KPIs**: Total sales, farmer registrations, stock levels, and active alerts
- **AI Business Co-Pilot**: Chat interface powered by Google Gemini API for strategic queries
- **Digital Twin Simulator**: Simulate drought or flood impacts on national yield and revenue
- **What-If Engine**: Model decisions like opening new warehouses or shifting distribution routes

---

## PART 2: ADMINISTRATOR MANUAL

### 2.1 User Management (RBAC)

Roles and their access scopes:

| Role | Permissions |
|---|---|
| System Admin | Full access to all modules, user management, audit logs |
| CEO | Executive Console, Digital Twin, GIS Map, Co-Pilot |
| Regional Manager | GIS Map, Regional KPIs, Inventory dashboard |
| Agronomist | GIS Map, Crop Doctor results, Seed Recommendations |
| Extension Officer | Field Reports, Offline Sync, GPS capture |
| Warehouse Manager | Inventory Forecasting, Stock Redistribution |
| Farmer | Crop Doctor, Seed Matcher, Passport, Weather |
| Guest | Public-facing dashboard (read-only) |

### 2.2 Audit Logging

All user actions are written to the `AuditLogs` PostgreSQL table:
- Login events (IP address, timestamp, user agent)
- Seed verification checks (code, status, geolocation)
- Disease outbreak reports
- AI recommendations served
- Data exports and downloads

Retain logs for a minimum of **5 years** in line with GDPR/POPIA compliance.

### 2.3 Multi-Factor Authentication (MFA)

Administrators should enforce MFA for roles: CEO, System Admin, and Regional Manager. OTP is sent via SMS (Twilio) or Authenticator App (TOTP).

---

## PART 3: DEPLOYMENT GUIDE

### 3.1 Prerequisites

- Docker Engine 24+
- .NET 8 SDK
- Node.js 20+ (for frontend build pipeline)
- PostgreSQL 16
- Redis 7
- Azure Subscription (AKS, Azure Container Registry, Azure Monitor)

### 3.2 Local Development with Docker

```bash
# 1. Clone the repository
git clone https://github.com/seedco-nexus/nexus-ai.git
cd nexus-ai

# 2. Copy environment configuration template
cp .env.example .env
# Edit .env with your database passwords and API keys

# 3. Build and start all services
docker-compose up --build -d

# Services available at:
# - Frontend SPA:   http://localhost:3000
# - API Backend:    http://localhost:5000/swagger
# - PostgreSQL DB:  localhost:5432
# - Redis Cache:    localhost:6379
```

### 3.3 Azure Kubernetes Service (AKS) Production Deployment

```bash
# Step 1: Create resource group and AKS cluster
az group create --name SeedCoNexusRG --location eastus
az aks create \
  --resource-group SeedCoNexusRG \
  --name NexusAICluster \
  --node-count 3 \
  --node-vm-size Standard_D4s_v3 \
  --enable-addons monitoring \
  --generate-ssh-keys

# Step 2: Get credentials
az aks get-credentials --resource-group SeedCoNexusRG --name NexusAICluster

# Step 3: Build and push Docker images to Azure Container Registry (ACR)
az acr create --resource-group SeedCoNexusRG --name SeedCoNexusACR --sku Basic
az acr login --name SeedCoNexusACR
docker build -t seedconexusacr.azurecr.io/backend:v1 ./Backend
docker push seedconexusacr.azurecr.io/backend:v1

# Step 4: Deploy to Kubernetes
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/redis-deployment.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/ingress.yaml

# Step 5: Verify pods running
kubectl get pods -n seedco-nexus
```

### 3.4 CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
name: BOOST SeedCo Nexus CI/CD

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run .NET Tests
        run: dotnet test ./Backend/tests --configuration Release

  build-push:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build & Push Docker Image
        run: |
          docker build -t $ACR_URL/backend:$GITHUB_SHA ./Backend
          docker push $ACR_URL/backend:$GITHUB_SHA

  deploy:
    needs: build-push
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to AKS
        run: |
          az aks get-credentials --resource-group SeedCoNexusRG --name NexusAICluster
          kubectl set image deployment/backend backend=$ACR_URL/backend:$GITHUB_SHA -n seedco-nexus
```

---

## PART 4: RISK ASSESSMENT

### 4.1 Technical Risks

| Risk | Severity | Probability | Mitigation |
|---|---|---|---|
| AI model misdiagnosis | High | Medium | Confidence threshold + human review flag |
| Mobile network downtime in rural areas | High | High | SQLite offline-first + USSD fallback |
| Database compromise / data breach | Critical | Low | Encryption at rest, WAF, penetration testing |
| API key leakage (Gemini/Twilio) | High | Low | Environment variables, vault secrets (Azure Key Vault) |
| Scalability under farmer peak season | Medium | High | Auto-scaling AKS node pools + Redis queue |
| GPS spoofing in counterfeit reports | Medium | Low | Machine-learning anomaly detection on geo-clusters |

### 4.2 Business Risks

| Risk | Severity | Probability | Mitigation |
|---|---|---|---|
| Low farmer smartphone adoption | High | High | USSD + SMS channel — no smartphone required |
| Competition from global agri-tech platforms | Medium | Medium | Hyper-localised Seed Co catalog + Shona/Ndebele UI |
| Telco USSD gateway partnership failure | High | Low | Multi-MNO redundancy (Econet + NetOne) |
| Regulatory approval delays | Medium | Low | Early POTRAZ engagement; phase rollout |
| Seed Co executive buy-in delays | Low | Low | ROI projections ($4.8M value) presented at board level |

### 4.3 Climate Risks

| Risk | Impact | Mitigation |
|---|---|---|
| El Niño drought season (crop failure) | Increased demand for early-maturity varieties | Dynamic inventory shift alerts + demand predictor |
| Cyclone / flooding events | Logistics disruption | Route replanning engine + depot redistribution |
| Prolonged dry spells (soil carbon depletion) | Reduced yields, lower seed demand | Carbon dashboard early warning + advisory alerts |

---

## PART 5: MAINTENANCE PLAN

### 5.1 Routine Operations

| Task | Frequency | Responsible |
|---|---|---|
| Monitor API uptime (Azure Monitor) | Continuous | DevOps Engineer |
| Database backups (PostgreSQL WAL) | Daily | Database Admin |
| AI model accuracy drift checks | Monthly | ML Engineer |
| Security patch updates | Monthly | DevOps / Security |
| USSD menu accuracy validation | Seasonal (before plant) | Product Manager |
| User license renewals | Annual | Business Dev |

### 5.2 Disaster Recovery Objectives

- **RTO (Recovery Time Objective)**: < 2 hours
- **RPO (Recovery Point Objective)**: < 1 hour (backed by Azure PostgreSQL geo-replication)
- **Database Backup Retention**: 30 days rolling backups + annual archive.

### 5.3 Version Control & Release Schedule

- **Patch releases** (bug fixes): Every 2 weeks
- **Minor releases** (new features): Every 6 weeks
- **Major releases** (breaking changes): Every 6 months, with 3-month migration notice to enterprise clients
