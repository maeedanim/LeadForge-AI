# LeadForge-AI

### AI-Powered Lead Management System

LeadForge-AI is a full-stack lead management application designed to streamline sales lead management through AI-powered analysis and automated email notifications.

The system allows users to manage leads, analyze their potential using Google Gemini, classify them into HOT, WARM, or COLD categories, and automatically notify the sales team when a high-potential lead is identified.

---

## Key Features

- **Lead Management:** Create, retrieve, update, search, filter, and delete leads.
- **AI-Powered Analysis:** Automatically analyze lead information using Google Gemini.
- **Intelligent Classification:** Categorize leads as HOT, WARM, or COLD based on AI analysis.
- **Analysis History:** Maintain historical records of completed and failed analyses.
- **Automatic Re-analysis:** Trigger new analysis when relevant lead information changes.
- **Manual Re-analysis:** Allow users to request lead analysis manually.
- **Email Notifications:** Automatically send email notifications for HOT leads using Resend.
- **Notification Reliability:** Implement retry handling and idempotency safeguards.
- **Responsive Dashboard:** Manage leads through a clean, responsive React interface.
- **API Documentation:** Explore and test backend endpoints using Swagger.
- **Input Validation:** Validate incoming API requests using class-validator.
- **Security:** Include Helmet, CORS configuration, and API rate limiting.

---

## Technology Stack

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| NestJS | Backend application framework |
| TypeScript | Type-safe development |
| PostgreSQL | Relational database |
| TypeORM | Database access and migrations |
| Google Gemini | AI-powered lead analysis |
| Resend | Email delivery |
| EventEmitter2 | In-process event-driven communication |
| class-validator | Request validation |
| Joi | Environment configuration validation |
| Swagger | API documentation |
| Helmet | HTTP security headers |
| Jest | Unit testing |

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | UI development |
| TypeScript | Type-safe frontend development |
| Vite | Development server and build tooling |
| CSS | Application styling |
| Fetch API | Backend communication |
| ESLint | Code quality and linting |

---

# Project Architecture

The project is divided into three main parts:

1. Backend — NestJS REST API.
2. Frontend — React application.
3. Root configuration and documentation.

## Complete Project Structure

```text
LeadForge-AI/
│
├── backend/
│   │
│   ├── src/
│   │   │
│   │   ├── config/
│   │   │   ├── ai.config.ts
│   │   │   ├── app.config.ts
│   │   │   ├── database.config.ts
│   │   │   ├── email.config.ts
│   │   │   ├── env.validation.ts
│   │   │   └── swagger.config.ts
│   │   │
│   │   ├── database/
│   │   │   ├── migrations/
│   │   │   │   ├── 1767225600000-CreateLeadsTable.ts
│   │   │   │   ├── 1767225601000-CreateLeadAnalysesTable.ts
│   │   │   │   └── 1767225602000-CreateNotificationsTable.ts
│   │   │   └── data-source.ts
│   │   │
│   │   ├── entities/
│   │   │   ├── lead.entity.ts
│   │   │   ├── lead-analysis.entity.ts
│   │   │   └── notification.entity.ts
│   │   │
│   │   ├── modules/
│   │   │   │
│   │   │   ├── ai/
│   │   │   │   ├── constants/
│   │   │   │   │   └── ai.constants.ts
│   │   │   │   ├── dto/
│   │   │   │   │   └── ai-analysis-response.dto.ts
│   │   │   │   ├── enums/
│   │   │   │   │   └── ai-lead-category.enum.ts
│   │   │   │   ├── helpers/
│   │   │   │   │   └── validate-ai-response.ts
│   │   │   │   ├── interfaces/
│   │   │   │   │   ├── ai-analysis-input.interface.ts
│   │   │   │   │   ├── ai-analysis-result.interface.ts
│   │   │   │   │   └── ai-provider.interface.ts
│   │   │   │   ├── providers/
│   │   │   │   │   └── gemini.provider.ts
│   │   │   │   ├── ai.module.ts
│   │   │   │   ├── ai.service.ts
│   │   │   │   └── ai.service.spec.ts
│   │   │   │
│   │   │   ├── analysis/
│   │   │   │   ├── enums/
│   │   │   │   │   └── analysis-status.enum.ts
│   │   │   │   ├── listeners/
│   │   │   │   │   └── analysis.listener.ts
│   │   │   │   ├── repositories/
│   │   │   │   │   └── lead-analysis.repository.ts
│   │   │   │   ├── analysis.controller.ts
│   │   │   │   ├── analysis.module.ts
│   │   │   │   ├── analysis.service.ts
│   │   │   │   └── analysis.service.spec.ts
│   │   │   │
│   │   │   ├── health/
│   │   │   │   ├── health.controller.ts
│   │   │   │   ├── health.module.ts
│   │   │   │   ├── health.service.ts
│   │   │   │   └── health.service.spec.ts
│   │   │   │
│   │   │   ├── leads/
│   │   │   │   ├── dto/
│   │   │   │   │   ├── create-lead.dto.ts
│   │   │   │   │   ├── list-leads-query.dto.ts
│   │   │   │   │   ├── update-lead-status.dto.ts
│   │   │   │   │   └── update-lead.dto.ts
│   │   │   │   ├── enums/
│   │   │   │   │   └── lead.enums.ts
│   │   │   │   ├── events/
│   │   │   │   │   └── lead.events.ts
│   │   │   │   ├── repositories/
│   │   │   │   │   └── lead.repository.ts
│   │   │   │   ├── leads.controller.ts
│   │   │   │   ├── leads.module.ts
│   │   │   │   ├── leads.service.ts
│   │   │   │   └── leads.service.spec.ts
│   │   │   │
│   │   │   └── notifications/
│   │   │       ├── enums/
│   │   │       │   └── notification.enums.ts
│   │   │       ├── interfaces/
│   │   │       │   ├── hot-lead-notification.interface.ts
│   │   │       │   └── resend-email.interface.ts
│   │   │       ├── repositories/
│   │   │       │   └── notification.repository.ts
│   │   │       ├── services/
│   │   │       │   ├── notifications.service.ts
│   │   │       │   ├── notifications.service.spec.ts
│   │   │       │   ├── resend-api.error.ts
│   │   │       │   └── resend-email.client.ts
│   │   │       └── notifications.module.ts
│   │   │
│   │   ├── app.module.ts
│   │   └── main.ts
│   │
│   ├── .prettierrc
│   ├── eslint.config.mjs
│   ├── jest.config.ts
│   ├── nest-cli.json
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── README.md
│
├── frontend/
│   │
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   │
│   ├── src/
│   │   ├── api/
│   │   │   ├── http.ts
│   │   │   ├── leads.api.ts
│   │   │   └── types.ts
│   │   │
│   │   ├── assets/
│   │   │   ├── hero.png
│   │   │   ├── react.svg
│   │   │   └── vite.svg
│   │   │
│   │   ├── components/
│   │   │   ├── LeadDetails.tsx
│   │   │   ├── LeadFilters.tsx
│   │   │   ├── LeadForm.tsx
│   │   │   └── LeadTable.tsx
│   │   │
│   │   ├── features/
│   │   │   └── leads/
│   │   │       └── hooks/
│   │   │           └── useLeads.ts
│   │   │
│   │   ├── pages/
│   │   │   └── LeadsPage.tsx
│   │   │
│   │   ├── App.css
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   │
│   ├── .env.example
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts
│   └── README.md
│
├── .env.example
└── README.md
```

## Backend Architecture

The backend follows a modular architecture with clear separation between HTTP handling, business logic, persistence, and external integrations.

### 1. Leads Module

Responsible for the complete lead lifecycle.

Responsibilities:

- Create and retrieve leads.
- Update lead information and status.
- Delete leads.
- Search, filter, and paginate lead records.
- Prevent duplicate email addresses.
- Claim leads for analysis.
- Emit events when analysis is required.

Important files:

| File | Responsibility |
|---|---|
| `leads.controller.ts` | Exposes lead REST endpoints. |
| `leads.service.ts` | Implements lead business logic. |
| `lead.repository.ts` | Handles lead database operations. |
| `lead.enums.ts` | Defines lead-related enums. |
| `lead.events.ts` | Defines lead analysis events. |
| `dto/` | Contains request validation DTOs. |

### 2. AI Module

Responsible for communicating with the AI provider and validating analysis results.

Responsibilities:

- Integrate Google Gemini.
- Maintain an AI provider abstraction.
- Construct analysis requests.
- Validate structured AI responses.
- Handle request timeouts and retryable failures.
- Return normalized analysis results.

Important files:

| File | Responsibility |
|---|---|
| `ai.service.ts` | Provides the AI analysis service. |
| `gemini.provider.ts` | Integrates with the Google Gemini API. |
| `ai-provider.interface.ts` | Defines the AI provider contract. |
| `ai-analysis-input.interface.ts` | Defines AI input data. |
| `ai-analysis-result.interface.ts` | Defines normalized AI output. |
| `validate-ai-response.ts` | Validates AI responses. |
| `ai-analysis-response.dto.ts` | Defines the structured response DTO. |

### 3. Analysis Module

Coordinates the complete lead analysis lifecycle.

Responsibilities:

- Listen for lead analysis events.
- Retrieve lead information.
- Request AI analysis.
- Persist successful and failed analysis records.
- Update the lead's analysis status.
- Preserve previous classification when a new analysis fails.
- Trigger HOT-lead notifications after successful analysis.

Important files:

| File | Responsibility |
|---|---|
| `analysis.controller.ts` | Exposes analysis-related endpoints. |
| `analysis.service.ts` | Coordinates analysis processing. |
| `analysis.listener.ts` | Listens for lead analysis events. |
| `lead-analysis.repository.ts` | Manages analysis history persistence. |
| `analysis-status.enum.ts` | Defines analysis statuses. |

### 4. Notifications Module

Responsible for sending sales notifications when a lead is classified as HOT.

Responsibilities:

- Process HOT-lead notification requests.
- Integrate with Resend using native HTTP requests.
- Track notification records.
- Implement idempotency safeguards.
- Retry eligible failed notification requests.
- Handle and sanitize external API errors.

Important files:

| File | Responsibility |
|---|---|
| `notifications.service.ts` | Coordinates notification processing. |
| `resend-email.client.ts` | Communicates with the Resend API. |
| `notification.repository.ts` | Handles notification persistence. |
| `resend-api.error.ts` | Represents Resend API errors. |
| `resend-email.interface.ts` | Defines email request contracts. |
| `notification.enums.ts` | Defines notification-related enums. |

### 5. Health Module

Provides application health information.

Responsibilities:

- Expose a health endpoint.
- Check application and database availability.

Important files:

- `health.controller.ts`
- `health.service.ts`
- `health.module.ts`

### 6. Configuration and Database

Configuration is centralized under `src/config/`.

- `app.config.ts` — application settings.
- `ai.config.ts` — Gemini configuration.
- `database.config.ts` — PostgreSQL and TypeORM configuration.
- `email.config.ts` — Resend configuration.
- `env.validation.ts` — environment validation.
- `swagger.config.ts` — Swagger configuration.

Database entities:

- `lead.entity.ts`
- `lead-analysis.entity.ts`
- `notification.entity.ts`

Database schema changes are managed through TypeORM migrations. Automatic schema synchronization is disabled.

---

## Frontend Architecture

The frontend follows a component-oriented architecture with a dedicated API layer and custom hooks for lead-related state management.

### 1. API Layer

Located in `frontend/src/api/`.

| File | Responsibility |
|---|---|
| `http.ts` | Centralized HTTP client, API errors, and response handling. |
| `leads.api.ts` | Typed API methods for lead operations. |
| `types.ts` | Shared TypeScript interfaces and application types. |

### 2. Components

Located in `frontend/src/components/`.

| Component | Responsibility |
|---|---|
| `LeadForm.tsx` | Lead creation and editing form. |
| `LeadTable.tsx` | Displays lead records and available actions. |
| `LeadFilters.tsx` | Search and filter controls. |
| `LeadDetails.tsx` | Lead details, status management, analysis, and history. |

### 3. Features and Hooks

Located in `frontend/src/features/leads/hooks/`.

- `useLeads.ts` — manages lead data, loading states, pagination, filtering, and related operations.

### 4. Pages

Located in `frontend/src/pages/`.

- `LeadsPage.tsx` — coordinates the main lead management dashboard and its user workflows.

### 5. Application Entry and Styling

| File | Responsibility |
|---|---|
| `main.tsx` | Initializes and mounts the React application. |
| `App.tsx` | Root application component. |
| `App.css` | Application-level styles. |
| `index.css` | Global styles and base design rules. |

---

## System Architecture and Workflow

### Lead Analysis Workflow

```text
                 User
                   |
                   v
             React Frontend
                   |
                   v
              Leads API
                   |
                   v
              Leads Module
                   |
            Create / Update Lead
                   |
                   v
          Claim Analysis Request
                   |
                   v
        EventEmitter2 Event Dispatch
                   |
                   v
             Analysis Module
                   |
                   v
                AI Module
                   |
                   v
             Google Gemini
                   |
                   v
          Structured AI Response
                   |
                   v
          Response Validation
                   |
                   v
          Persist Analysis Result
                   |
                   v
          Update Lead Classification
                   |
                   v
            Is Lead HOT?
              /       \
            Yes        No
             |          |
             v          v
       Notifications   Complete
             |
             v
          Resend API
             |
             v
        Email Delivery
```

### Analysis Output

The AI analysis returns:

- **Category:** HOT, WARM, or COLD.
- **Summary:** A concise summary of the lead.
- **Recommended Action:** A suggested next action for the sales team.
- **Reasoning:** An explanation supporting the classification.

### Lead Statuses

| Status | Description |
|---|---|
| `NEW` | Newly created lead. |
| `CONTACTED` | Lead has been contacted. |
| `QUALIFIED` | Lead has been qualified. |
| `CLOSED` | Lead lifecycle has been closed. |

### Analysis Statuses

| Status | Description |
|---|---|
| `PENDING` | Analysis is pending or processing. |
| `COMPLETED` | Analysis completed successfully. |
| `FAILED` | Analysis failed. |

### Lead Categories

| Category | Description |
|---|---|
| `HOT` | High-potential lead requiring prompt attention. |
| `WARM` | Lead showing moderate potential. |
| `COLD` | Lead showing relatively low potential. |

---

# Getting Started

## Prerequisites

Install the following tools before running the application:

- Node.js 20 or later
- npm
- PostgreSQL
- Google Gemini API key
- Resend API key

## 1. Clone the Repository

```bash
git clone https://github.com/maeedanim/LeadForge-AI.git
cd LeadForge-AI
```

## 2. Configure Environment Variables

Create a root `.env` file using the provided example:

```cmd
copy .env.example .env
```

Configure the following variables:

| Variable | Description |
|---|---|
| `PORT` | Backend application port. |
| `FRONTEND_ORIGIN` | Frontend origin used for CORS. |
| `DATABASE_HOST` | PostgreSQL hostname. |
| `DATABASE_PORT` | PostgreSQL port. |
| `DATABASE_USER` | PostgreSQL username. |
| `DATABASE_PASSWORD` | PostgreSQL password. |
| `DATABASE_NAME` | PostgreSQL database name. |
| `AI_API_KEY` | Google Gemini API key. |
| `AI_MODEL` | Supported Gemini model identifier. |
| `AI_TIMEOUT_MS` | AI request timeout in milliseconds. |
| `RESEND_API_KEY` | Resend API key. |
| `EMAIL_FROM` | Sender email address. |
| `SALES_NOTIFY_EMAIL` | Recipient of HOT-lead notifications. |
| `ANALYSIS_STALE_AFTER_SECONDS` | Stale analysis recovery threshold. |

The frontend also requires its own environment configuration.

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000
```

**Security:** Never commit actual `.env` files or expose API credentials in frontend code.

## 3. Configure PostgreSQL

Create a PostgreSQL user and database matching the root environment configuration.

Example:

```sql
CREATE USER leadforge_app WITH PASSWORD 'your_password';

CREATE DATABASE leadforge_ai OWNER leadforge_app;
```

Make sure PostgreSQL is running before starting the backend.

## 4. Install Backend Dependencies

```cmd
cd backend
npm install
```

## 5. Run Database Migrations

Apply the database migrations:

```cmd
npm run migration:run
```

Check migration status:

```cmd
npm run migration:show
```

The application uses explicit TypeORM migrations rather than automatic schema synchronization.

## 6. Start the Backend

Start the NestJS development server:

```cmd
npm run start:dev
```

Backend:

`http://localhost:3000`

Swagger documentation:

`http://localhost:3000/api/docs`

Health endpoint:

`http://localhost:3000/health`

## 7. Install Frontend Dependencies

Open another terminal:

```cmd
cd frontend
npm install
```

## 8. Start the Frontend

```cmd
npm run dev
```

Frontend:

`http://localhost:5173`

The frontend communicates with the backend through the configured `VITE_API_BASE_URL`.

---

# API Documentation

Base URL:

`http://localhost:3000`

Interactive Swagger documentation:

`http://localhost:3000/api/docs`

## Lead Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/leads` | Create a new lead. |
| `GET` | `/leads` | Retrieve paginated leads. |
| `GET` | `/leads/:id` | Retrieve a lead by ID. |
| `PATCH` | `/leads/:id` | Update lead information. |
| `PATCH` | `/leads/:id/status` | Update lead status. |
| `DELETE` | `/leads/:id` | Delete a lead. |

## Analysis Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/leads/:id/analyze` | Trigger manual lead analysis. |
| `GET` | `/leads/:id/analyses` | Retrieve analysis history. |

## Health Endpoint

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Check application health. |

### Lead Listing Filters

The `GET /leads` endpoint supports:

- `page` — page number.
- `limit` — number of records per page.
- `status` — filter by lead status.
- `category` — filter by AI classification.
- `search` — search lead information.

Refer to Swagger for the exact request schemas and response structures.

---

# Testing

## Backend Tests

Run all backend unit tests:

```cmd
cd backend
npm run test
```

Run tests with coverage:

```cmd
npm run test:cov
```

Run the backend production build:

```cmd
npm run build
```

Run backend linting:

```cmd
npm run lint
```

## Frontend Checks

Run frontend linting:

```cmd
cd frontend
npm run lint
```

Create the frontend production build:

```cmd
npm run build
```

## Verified Test Results

| Check | Result |
|---|---|
| Backend test suites | 5 passed |
| Backend unit tests | 39 passed |
| Backend production build | Passed |
| Frontend ESLint | Passed |
| Frontend TypeScript compilation | Passed |
| Frontend Vite production build | Passed |
| Manual CRUD workflows | Verified |
| Resend email delivery | Verified |

---

# Engineering and Design Decisions

### Modular Backend Design

Each NestJS module has a clearly defined responsibility. This keeps business logic separated and makes the application easier to maintain and extend.

### Event-Driven Analysis

The Leads module emits an analysis event rather than directly performing AI analysis. The Analysis module listens for the event and coordinates the workflow.

EventEmitter2 provides in-process asynchronous communication. It is not a durable message broker, so pending events can be lost if the application stops unexpectedly.

### Database Consistency

- PostgreSQL stores leads, analysis history, and notification records.
- TypeORM manages persistence.
- Database migrations manage schema changes.
- Automatic synchronization is disabled.
- Lead email uniqueness is enforced at the database level.
- Analysis and notification records are persisted separately.

### AI Integration

Gemini is integrated behind an AI provider interface, keeping provider-specific HTTP communication separate from the application-level AI service.

The integration includes structured response validation, timeout handling, retry behavior, and sanitized errors.

### Notification Reliability

HOT-lead email notifications are handled independently from the core analysis workflow.

Notification processing includes persisted notification records, idempotency safeguards, and retry handling. Notification failures do not invalidate an otherwise successful lead analysis.

### Security

- Environment variables hold sensitive configuration.
- DTO validation protects API inputs.
- Helmet adds HTTP security headers.
- CORS controls allowed frontend origins.
- Throttling limits excessive API requests.
- AI and Resend credentials remain on the backend.

---

# Known Limitations

- EventEmitter2 is in-process and does not guarantee durable background job execution.
- AI analysis depends on external provider availability, quotas, and rate limits.
- Email delivery depends on Resend availability and sender configuration.
- Authentication and role-based access control are not currently implemented.
- The application is intended as a software engineering assessment and demonstration project, not a fully production-hardened deployment.

---

# Future Improvements

- Introduce a durable background job processing system.
- Implement authentication and role-based access control.
- Add comprehensive integration and end-to-end testing.
- Introduce application monitoring and observability.
- Improve background analysis recovery and operational visibility.
- Add deployment automation and production infrastructure.

---

# License

Developed as a software engineering assessment project.