# LeadForge-AI

**AI-Powered Lead Management System**

LeadForge-AI is a full-stack lead management application that enables users to manage sales leads, automatically analyze their potential using Google Gemini, categorize them as HOT, WARM, or COLD, and send email notifications for HOT leads through Resend.

## Features

- **Lead Management:** Create, view, update, search, filter, and delete leads.
- **AI-Powered Analysis:** Automatically analyze lead information using Google Gemini.
- **Lead Classification:** Categorize leads as HOT, WARM, or COLD.
- **Analysis History:** Persist analysis results and track completed or failed analyses.
- **Re-analysis:** Trigger analysis manually or automatically when relevant lead information changes.
- **Email Notifications:** Send email notifications for HOT leads using Resend.
- **Dashboard:** Manage leads through a responsive React interface.
- **API Documentation:** Explore backend endpoints through Swagger.
- **Validation and Security:** Request validation, Helmet security headers, CORS configuration, and rate limiting.

## Technology Stack

### Backend
- Node.js
- NestJS
- TypeScript
- PostgreSQL
- TypeORM
- Google Gemini API
- Resend API
- EventEmitter2
- Jest
- Swagger

### Frontend
- React 19
- TypeScript
- Vite
- CSS
- Fetch API

## Architecture

The application follows a modular backend architecture.

```text
LeadForge-AI/
├── backend/
│   └── src/
│       ├── modules/
│       │   ├── ai/
│       │   ├── analysis/
│       │   ├── health/
│       │   ├── leads/
│       │   └── notifications/
│       ├── database/
│       └── ...
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── pages/
│       └── styles/
├── .env.example
└── README.md
```

### Backend Modules

- **Leads:** Handles lead CRUD operations, filtering, pagination, and lead-related events.
- **Analysis:** Coordinates AI analysis, persists analysis history, and manages analysis status.
- **AI:** Provides an abstraction for AI analysis and integrates with Google Gemini.
- **Notifications:** Handles HOT-lead email notifications through Resend, including idempotency and retry handling.
- **Health:** Provides application health information.

### Lead Analysis Workflow

1. A user creates a lead or updates relevant lead information.
2. The Leads module claims the lead for analysis and emits an analysis event.
3. The Analysis module receives the event and retrieves the lead.
4. The AI module sends the lead's name, company, and message to Gemini.
5. Gemini returns a structured analysis containing category, summary, recommended action, and reasoning.
6. The Analysis module persists the result and updates the lead's analysis status.
7. If the lead is classified as HOT, the Notifications module attempts to send an email through Resend.

EventEmitter2 handles asynchronous in-process communication. This implementation is not a durable message queue; events may be lost if the application stops before processing.

## Prerequisites

Install the following:

- Node.js 20 or later
- npm
- PostgreSQL
- Google Gemini API key
- Resend API key

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/maeedanim/LeadForge-AI.git
cd LeadForge-AI
```

### 2. Configure environment variables

Create a `.env` file in the project root by copying `.env.example`.

```bash
copy .env.example .env
```

Configure the following values:

| Variable | Description |
|---|---|
| PORT | Backend application port |
| FRONTEND_ORIGIN | Frontend origin for CORS |
| DATABASE_HOST | PostgreSQL host |
| DATABASE_PORT | PostgreSQL port |
| DATABASE_USER | Database username |
| DATABASE_PASSWORD | Database password |
| DATABASE_NAME | Database name |
| AI_API_KEY | Google Gemini API key |
| AI_MODEL | Supported Gemini model identifier |
| AI_TIMEOUT_MS | AI request timeout |
| RESEND_API_KEY | Resend API key |
| EMAIL_FROM | Sender email address |
| SALES_NOTIFY_EMAIL | Recipient for HOT-lead notifications |
| ANALYSIS_STALE_AFTER_SECONDS | Threshold for stale analysis recovery |

Never commit the `.env` file or expose API keys in the frontend.

### 3. Set up PostgreSQL

Create a PostgreSQL database and user matching your environment configuration.

For example:

```sql
CREATE USER leadforge_app WITH PASSWORD 'your_password';
CREATE DATABASE leadforge_ai OWNER leadforge_app;
```

### 4. Run database migrations

From the backend directory:

```bash
cd backend
npm install
npm run migration:run
```

Check migration status:

```bash
npm run migration:show
```

The application uses TypeORM migrations. Automatic schema synchronization is disabled.

### 5. Start the backend

From the `backend` directory:

```bash
npm run start:dev
```

Backend URL:

`http://localhost:3000`

Swagger API documentation:

`http://localhost:3000/api/docs`

Health endpoint:

`http://localhost:3000/health`

### 6. Configure and start the frontend

Create `frontend/.env` with:

```env
VITE_API_BASE_URL=http://localhost:3000
```

From the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

## API Endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/leads` | Create a lead |
| GET | `/leads` | List leads with pagination and filters |
| GET | `/leads/:id` | Retrieve a lead |
| PATCH | `/leads/:id` | Update lead information |
| PATCH | `/leads/:id/status` | Update lead status |
| DELETE | `/leads/:id` | Delete a lead |
| POST | `/leads/:id/analyze` | Trigger lead analysis |
| GET | `/leads/:id/analyses` | Retrieve analysis history |
| GET | `/health` | Check application health |

The lead listing endpoint supports pagination and filtering by status, category, and search term.

Refer to Swagger at `/api/docs` for request schemas, response structures, and interactive API exploration.

## Lead Classification

| Category | Meaning |
|---|---|
| HOT | High-potential lead requiring prompt attention |
| WARM | Lead showing moderate interest or potential |
| COLD | Lead with comparatively low current potential |

Lead statuses:

- `NEW`
- `CONTACTED`
- `QUALIFIED`
- `CLOSED`

Analysis statuses:

- `PENDING`
- `COMPLETED`
- `FAILED`

## Testing

### Backend

Run unit tests:

```bash
cd backend
npm run test
```

Run tests with coverage:

```bash
npm run test:cov
```

Build the backend:

```bash
npm run build
```

### Frontend

Run lint:

```bash
cd frontend
npm run lint
```

Build the frontend:

```bash
npm run build
```

## Security and Design Considerations

- Environment-based configuration keeps secrets outside source control.
- DTO validation protects API inputs.
- Helmet provides HTTP security headers.
- CORS restricts browser access to the configured frontend origin.
- Throttling helps limit excessive API requests.
- Database migrations manage schema changes explicitly.
- AI output is validated before persistence.
- Notification processing uses idempotency safeguards to reduce duplicate emails.
- AI and email credentials remain on the backend.

## Known Limitations

- Analysis events use in-process EventEmitter2 and are not durable across application restarts.
- AI analysis depends on the configured provider's availability, API quota, and rate limits.
- Email delivery depends on valid Resend credentials and sender configuration.
- Authentication and role-based access control are not implemented.
- The application is designed as a local-development and demonstration project rather than a fully production-hardened deployment.

## Future Improvements

- Introduce a durable background job queue.
- Add authentication and role-based access control.
- Add automated monitoring and observability.
- Improve analysis recovery and operational visibility.
- Add integration and end-to-end test coverage.

## License

This project is developed as a software engineering assessment project.