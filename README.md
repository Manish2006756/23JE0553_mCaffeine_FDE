# mCaffeine | Purchase Order Management System

<p align="center">

**A Role-Based Purchase Order Creation, Submission & Approval Platform**

Built as part of the **PEP Brands – FDE Technical Assignment**

[Live Application](https://23je0553-m-caffeine-fde.vercel.app) · [GitHub Repository](https://github.com/Manish2006756/23JE0553_mCaffeine_FDE)

</p>

---

## 👨‍💻 Developer

| Detail | Information |
|---|---|
| Name | Manish Mundel |
| Roll Number | 23JE0553 |
| Institute | IIT (ISM) Dhanbad |
| Assignment | PEP Brands – mCaffeine FDE Technical Assignment |

---

## 1. Overview

The **mCaffeine Purchase Order Management System** is a full-stack web application designed to digitize and streamline the purchase order lifecycle.

It provides a centralized platform where Operations users can create and manage purchase orders, while Finance and Leadership users can review submitted orders and make approval decisions.

The system focuses on three important aspects:

- **Workflow Management:** Structured purchase order creation, submission, approval, and rejection.
- **Role-Based Access Control:** Different permissions for Operations, Finance, and Leadership users.
- **Traceability:** An audit history of important purchase order actions.

The application is built using Next.js, TypeScript, PostgreSQL, and Supabase, and is deployed on Vercel.

**Live Demo:** https://23je0553-m-caffeine-fde.vercel.app

---

## 2. Key Features

### 🔐 Authentication & Authorization
- Username and password-based authentication.
- Password hashing using bcrypt.
- JWT-based session management using HTTP-only cookies.
- Server-side role verification.
- Separate creator and approver permissions.

### 📄 Purchase Order Management
- Create new purchase orders.
- Maintain PO number, vendor name, date, and total amount.
- Add and manage individual line items.
- Edit eligible draft and rejected purchase orders.
- Submit and resubmit purchase orders.

### ✅ Approval Workflow
- Finance users can review submitted purchase orders.
- Authorized approvers can approve or reject orders.
- Rejection requires a remark.
- Users cannot approve or reject their own purchase orders.
- Purchase order status changes are handled through backend APIs.

### 📎 PDF Document Management
- Upload PDF purchase order documents.
- Validate file type and file size.
- Store documents in a private Supabase Storage bucket.
- Generate temporary signed URLs for document access.

### 📋 Audit History
- Record important purchase order actions.
- Maintain the acting user's information.
- Store action remarks and timestamps.
- Protect audit records against updates and deletions through a database trigger.

### 🗄️ Database & Data Integrity
- PostgreSQL relational database.
- Foreign key constraints and unique PO numbers.
- Parameterized SQL queries.
- Transaction-based operations for critical updates.
- Monetary values stored in integer paise to avoid floating-point precision issues.

---

## 3. User Roles & Permissions

The system supports three user roles:

| Role | Capabilities |
|---|---|
| Operations Executive | Create, edit, submit, and manage own purchase orders |
| Finance Manager | View submitted purchase orders and approve or reject them |
| Leadership | Both creator and approver permissions |

### Access Control Rules

- Creators can manage only their own purchase orders.
- Approvers can review submitted purchase orders.
- Only authorized users can perform approval actions.
- A user cannot approve or reject their own purchase order, even if they have both roles.
- Rejected purchase orders can be corrected and resubmitted by their creator.

---

## 4. Purchase Order Lifecycle

The application follows a structured purchase order workflow.

```mermaid
flowchart TD
    A[Creator Login] --> B[Create Purchase Order]
    B --> C[Add Line Items]
    C --> D[Upload PDF Document]
    D --> E[Submit Purchase Order]
    E --> F[Finance Review]
    F --> G{Approval Decision}
    G -->|Approve| H[APPROVED]
    G -->|Reject| I[REJECTED]
    I --> J[Creator Makes Corrections]
    J --> K[Resubmit Purchase Order]
    K --> F
```

### Purchase Order Statuses

| Status | Description |
|---|---|
| `DRAFT` | Purchase order has been created but not submitted |
| `SUBMITTED` | Purchase order is awaiting approval |
| `APPROVED` | Purchase order has been approved |
| `REJECTED` | Purchase order has been rejected with a recorded remark |

Every important workflow action is recorded in the action history.

---

## 5. Technology Stack

| Technology | Usage |
|---|---|
| Next.js 14 | Full-stack application framework |
| React | Component-based user interface |
| TypeScript | Static typing and maintainability |
| Tailwind CSS | UI styling |
| Node.js | Server-side runtime |
| PostgreSQL | Relational database |
| Supabase | Database hosting and file storage |
| `pg` | PostgreSQL connectivity |
| `bcryptjs` | Password hashing |
| `jose` | JWT creation and verification |
| `@supabase/supabase-js` | Supabase Storage integration |
| `pdf-parse` | PDF text extraction dependency |
| Lucide React | Icons |
| Vercel | Application hosting and deployment |

---

## 6. System Architecture

The application follows a full-stack architecture using the Next.js App Router.

```mermaid
flowchart TB
    U[User / Browser] --> F[Next.js Frontend]
    F --> API[Next.js API Routes]
    API --> AUTH[Authentication & RBAC]
    AUTH --> DB[(Supabase PostgreSQL)]
    API --> STORAGE[Supabase Storage]
    DB --> DATA[POs / Users / Line Items / Audit History]
    STORAGE --> PDF[Private PDF Documents]
```

### Frontend Layer
- Built using React and Next.js.
- Provides authentication and purchase order management interfaces.
- Communicates with backend API routes.

### Backend Layer
- Implemented using Next.js API routes.
- Handles authentication and authorization.
- Validates purchase order operations.
- Executes database queries and transactions.
- Manages PDF uploads and signed document URLs.

### Database Layer
- PostgreSQL hosted on Supabase.
- Stores users, purchase orders, line items, and action history.
- Uses relational constraints and indexes.
- Enforces append-only audit history through a database trigger.

### Storage Layer
- Uses a private Supabase Storage bucket.
- Stores uploaded purchase order PDFs.
- Provides temporary signed URLs for authorized document access.

---

## 7. Database Design

The application uses four primary PostgreSQL tables.

| Table | Description |
|---|---|
| `users` | Stores user accounts, password hashes, and role permissions |
| `purchase_orders` | Stores purchase order details, status, and document metadata |
| `po_line_items` | Stores individual items associated with each purchase order |
| `action_history` | Stores purchase order workflow actions and remarks |

### Important Database Design Decisions

**1. Monetary Precision**

Purchase order amounts are stored as integer paise rather than floating-point rupees.

For example:

`₹10,000.00 = 1,000,000 paise`

This avoids floating-point rounding issues in financial calculations.

**2. Referential Integrity**

Foreign key constraints maintain relationships between users, purchase orders, line items, and action history.

**3. Unique Purchase Order Numbers**

The database enforces uniqueness of PO numbers.

**4. Audit Protection**

An append-only database trigger prevents modification or deletion of existing audit history records.

**5. Row Level Security**

RLS is enabled on the database tables. Application data access is performed through the server using protected database credentials.

---

## 8. Project Structure

```text
mcaffeine-fde/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/
│   │   │   │   ├── logout/
│   │   │   │   └── me/
│   │   │   │
│   │   │   ├── health/
│   │   │   │
│   │   │   └── purchase-orders/
│   │   │       ├── [id]/
│   │   │       │   ├── items/
│   │   │       │   └── route.ts
│   │   │       ├── upload/
│   │   │       └── route.ts
│   │   │
│   │   ├── page.tsx
│   │   └── layout.tsx
│   │
│   └── lib/
│       ├── auth.ts
│       ├── db.ts
│       └── storage.ts
│
├── db/
│   └── seed.ts
│
├── public/
├── .gitignore
├── package.json
├── next.config.js
└── README.md
```

---

## 9. API Documentation

The application exposes REST API endpoints for authentication, purchase order management, line items, and document uploads.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate a user |
| `POST` | `/api/auth/logout` | End the current session |
| `GET` | `/api/auth/me` | Retrieve the authenticated user |
| `GET` | `/api/health` | Check application and database health |
| `GET` | `/api/purchase-orders` | Retrieve accessible purchase orders |
| `POST` | `/api/purchase-orders` | Create a purchase order |
| `GET` | `/api/purchase-orders/[id]` | Retrieve purchase order details |
| `POST` | `/api/purchase-orders/[id]` | Submit, approve, or reject a purchase order |
| `GET` | `/api/purchase-orders/[id]/items` | Retrieve purchase order line items |
| `PUT` | `/api/purchase-orders/[id]/items` | Save purchase order line items |
| `POST` | `/api/purchase-orders/upload` | Upload a purchase order PDF |

Protected endpoints require a valid authenticated session and the appropriate role.

---

## 10. Local Installation & Setup

Follow these steps to run the project locally.

### Prerequisites

- Node.js
- npm
- Git
- A Supabase project

### Step 1: Clone the repository

```bash
git clone https://github.com/Manish2006756/23JE0553_mCaffeine_FDE.git

cd 23JE0553_mCaffeine_FDE
```

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Configure environment variables

Create a `.env.local` file in the root directory.

```env
DATABASE_URL=your_postgresql_connection_string

SUPABASE_URL=your_supabase_project_url

SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key

SUPABASE_STORAGE_BUCKET=po-documents

JWT_SECRET=your_secure_random_secret
```

**Important:** Never commit `.env.local` or expose database passwords, Supabase secret keys, or JWT secrets in a public repository.

### Step 4: Configure Supabase

1. Create a Supabase project.
2. Configure the PostgreSQL database using the project's schema SQL.
3. Ensure all four required tables and their constraints are created.
4. Enable Row Level Security on the tables.
5. Create a private Storage bucket named `po-documents`.

### Step 5: Seed demo users

Run the seed script:

```bash
npx tsx db/seed.ts
```

This creates the predefined demo accounts with hashed passwords and role permissions.

### Step 6: Start the development server

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

---

## 11. Deployment

The application is deployed on **Vercel**, with Supabase providing the PostgreSQL database and private file storage.

| Service | Purpose |
|---|---|
| Vercel | Next.js application hosting |
| Supabase PostgreSQL | Database |
| Supabase Storage | PDF document storage |
| GitHub | Source code repository |

### Production Links

- **Live Application:** https://23je0553-m-caffeine-fde.vercel.app
- **GitHub Repository:** https://github.com/Manish2006756/23JE0553_mCaffeine_FDE

Production environment variables are configured through Vercel project settings.

---

## 12. Health Check

A health-check endpoint is available to verify application and database connectivity.

**Endpoint:**

```text
GET /health
```

**Live URL:**

https://23je0553-m-caffeine-fde.vercel.app/health

A successful response returns the application status, database connectivity, response latency, and timestamp.

---

## 13. Security Considerations

Security and data integrity are important parts of the application.

- Passwords are stored as bcrypt hashes.
- JWT sessions are stored in HTTP-only cookies.
- Authentication and role checks are performed on the server.
- Sensitive credentials are maintained through environment variables.
- SQL queries use parameterized inputs.
- Critical database operations use transactions.
- Purchase order access is restricted according to user permissions.
- PDF documents are stored in a private bucket.
- Temporary signed URLs are used for document access.
- Audit history is protected against updates and deletions.

---

## 14. Current Scope & Limitations

The current implementation focuses on the core purchase order management and approval workflow.

Implemented functionality includes:

- User authentication and role-based access.
- Purchase order creation and management.
- Line item management.
- Purchase order submission and approval workflow.
- PDF document upload and private storage.
- Action history and database-level audit protection.
- PostgreSQL integration and production deployment.

The following advanced capabilities are not implemented in the current version:

- Automatic extraction of purchase order fields from uploaded PDFs.
- OCR support for scanned documents.
- Automated duplicate PO detection.
- Advanced extraction-quality and financial mismatch detection.
- Automated email notifications.

These can be considered future improvements.

---

## 15. Future Enhancements

Potential improvements include:

1. **Intelligent PDF Processing:** Extract PO number, date, vendor, totals, and line items automatically.
2. **OCR Integration:** Support scanned purchase order documents.
3. **Duplicate Detection:** Identify duplicate purchase orders across the database.
4. **Advanced Validation:** Detect discrepancies between PO totals and line item calculations.
5. **Notifications:** Send notifications for submission, approval, and rejection.
6. **Analytics Dashboard:** Provide insights into approval times, pending orders, and purchase order volumes.

---

## 16. Acknowledgement

Developed as part of the **PEP Brands – mCaffeine FDE Technical Assignment**.

The project demonstrates full-stack development, relational database design, authentication, role-based authorization, file storage, and workflow management using modern web technologies.

**Developed by:** Manish Mundel  
**Roll Number:** 23JE0553  
**IIT (ISM) Dhanbad

---

<p align="center">

**mCaffeine Purchase Order Management System**

*Built with Next.js, TypeScript, PostgreSQL & Supabase.*

</p>
