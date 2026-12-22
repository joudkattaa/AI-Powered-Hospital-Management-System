
<div align="center">

# AI-Powered Hospital Management System

### Intelligent Healthcare & Appointment Management Platform

A full-stack healthcare application connecting patients, doctors, and hospital administrators through a secure, multilingual platform.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Gemini_AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

[![Live Demo](https://img.shields.io/badge/Explore_Live_Demo-287D70?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-powered-hospital-management-syst-six.vercel.app/)

</div>

---

![Hospital Management System](screenshots/landing.png)

## Project Overview

The AI-Powered Hospital Management System is a Computer Engineering graduation project designed to simplify hospital operations, appointment scheduling, and communication between patients and healthcare professionals.

The application combines full-stack web development, relational database management, artificial intelligence integration, secure authentication, and responsive user interface design.

## Key Features

| Feature | Description |
|---|---|
| Appointment Management | Doctor availability, appointment booking, cancellation, and history |
| Patient Portal | Profile management, hospital discovery, appointments, and notifications |
| Doctor Portal | Appointment management, availability, and consultation notes |
| Admin Portal | Hospital management, doctor approval, and hospital assignment |
| AI Integration | Gemini-powered symptom assistance, laboratory PDF analysis, report drafting, and medical translation |
| Secure Authentication | Encrypted sessions, role-based authorization, and resource ownership checks |
| Multilingual Interface | Turkish, English, and Arabic |
| Responsive Design | Desktop, tablet, and mobile layouts |
| Theme Support | Light and dark modes |

---


## Application Screenshots

### Patient Authentication

Secure and user-friendly login and registration interfaces for patients.

| Patient Login | Patient Registration |
| :---: | :---: |
| ![Patient Login](screenshots/patient-login.png) | ![Patient Registration](screenshots/patient-register.png) |

### Doctor Authentication

Dedicated authentication interfaces for doctors, with administrator approval required for clinical access.

| Doctor Login | Doctor Registration |
| :---: | :---: |
| ![Doctor Login](screenshots/doctor-login.png) | ![Doctor Registration](screenshots/doctor-register.png) |

### Patient & Doctor Dashboards

Dedicated workspaces for appointment management, healthcare services, and clinical workflows.

| Patient Dashboard | Doctor Dashboard — Dark Mode |
| :---: | :---: |
| ![Patient Dashboard](screenshots/patient-dashboard.png) | ![Doctor Dashboard](screenshots/doctor-dark-mode.png) |

> Registration is available in private development mode and disabled in the public demo for security reasons.

---


## Live Demonstration

Explore the application through its public demonstration.

| Portal | Demo Access |
|---|---|
| Main Website | [Open Website](https://ai-powered-hospital-management-syst-six.vercel.app/) |
| Patient Portal | [Patient Demo](https://ai-powered-hospital-management-syst-six.vercel.app/auth/hasta-giris) |
| Doctor Portal | [Doctor Demo](https://ai-powered-hospital-management-syst-six.vercel.app/auth/giris) |
| Admin Portal | [Admin Demo](https://ai-powered-hospital-management-syst-six.vercel.app/yonetici/yonetici-giris) |

Select the demo login button to explore the available portal.

> **Public Demo Notice:** The public demonstration uses synthetic data and read-only sessions. Data modification, AI generation, laboratory PDF analysis, email services, and scheduled reminders are disabled in the public demo. These restrictions protect privacy, security, and shared resources.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Next.js App Router, TypeScript |
| Styling | Tailwind CSS, Radix UI |
| Animations | Framer Motion |
| Icons | Lucide |
| Backend | Next.js API Routes, Node.js |
| Database | PostgreSQL, Neon, pg |
| Authentication | iron-session, bcrypt |
| Artificial Intelligence | Google Gemini API |
| Email | Nodemailer |
| Maps | Leaflet, React Leaflet |
| PDF Processing | PDF.js, pdf-lib, jsPDF |
| Deployment | Vercel |
| Testing | Node.js Test Runner, ESLint, TypeScript |

## System Architecture

```text
             Patient / Doctor / Administrator
                           |
                           v
                 React + Next.js Frontend
                           |
                           v
                   Next.js REST APIs
                           |
             Authentication & Authorization
                           |
               +-----------+-----------+
               |                       |
               v                       v
        PostgreSQL / Neon       Server Integrations
        Sessions & Records      Gemini AI / SMTP
        Appointment Data        PDF Processing
```

The application follows a unified Next.js architecture with server-side API routes and PostgreSQL database integration.

Appointment booking and cancellation use database transactions and uniqueness constraints to prevent concurrent double-booking.

## Security

- Encrypted HTTP-only session cookies
- Secure cookies in production
- Role-based access control (RBAC)
- Resource ownership validation
- CSRF protection
- Database-backed session revocation
- bcrypt password hashing
- Rate limiting
- Secure environment variable management
- PDF validation and bounded AI requests
- Read-only public demonstration
- Synthetic demonstration data

## Testing & Validation

The documented release validation includes:

- 73 automated tests
- TypeScript type checking
- ESLint validation
- Production build verification with external services blocked
- Authentication and authorization testing
- Appointment transaction testing
- Concurrent booking protection
- Isolated staging verification

In a previous isolated staging test, 20 concurrent booking attempts resulted in one successful reservation and 19 conflicts, preventing double-booking.

Browser and device coverage remains partial.

## Project Structure

```text
app/          Application pages and API routes
components/   Reusable UI components
context/      Application state and language context
hooks/        Custom React hooks
lib/          Database, authentication and business logic
migrations/   Database migrations
public/       Static assets and synthetic demo files
screenshots/  Application screenshots
scripts/      Development and validation scripts
tests/        Automated tests
deployment/   Deployment documentation
```

## Local Development

### Prerequisites

- Node.js 24.x
- PostgreSQL 16
- npm

### Installation

```bash
git clone https://github.com/joudkattaa/AI-Powered-Hospital-Management-System.git

cd AI-Powered-Hospital-Management-System

npm ci
```

Create a private `.env.local` file using `.env.example` as a reference. Do not overwrite an existing environment file.

Configure the required database, authentication, application, and demo environment variables.

Use a new, isolated synthetic database. Review the database preparation files and migrations before executing them.

Start the development server after completing the database setup:

```bash
npm run dev
```

Open `http://localhost:3000`.

### Validation Commands

Run the build separately from automated tests.

```bash
npm run check:build
node --test tests/*.test.mjs
npx eslint . --max-warnings 0
npx tsc --noEmit --incremental false
npm run check:syntax
```

## Deployment

The application is deployed using Vercel and Neon PostgreSQL.

For detailed deployment configuration, database preparation, environment variables, and security requirements, see the [Vercel Environment Checklist](deployment/VERCEL_ENVIRONMENT_CHECKLIST.md).

## Current Limitations

- The public demo is read-only and uses synthetic data.
- AI generation, translation, and PDF analysis are disabled in the public demo.
- Email services and scheduled reminders are inactive in the public demo.
- Registration, password resets, and credential changes are disabled in public demo mode.
- Browser and device verification is not exhaustive.
- The application is an educational project and is not a clinically validated medical system.

## Author

**Joud Kattaa**

Computer Engineering Graduate  
Istanbul Arel University

Full-Stack Development | Artificial Intelligence Integration | UI/UX

[GitHub Profile](https://github.com/joudkattaa)

---

<div align="center">

Designed and developed as a Computer Engineering graduation project.

</div>
