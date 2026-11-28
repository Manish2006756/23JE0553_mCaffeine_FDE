
# mCaffeine | Purchase Order Management System

**A role-based platform for purchase order creation, submission, review, and approval.**

Built for the **PEP Brands – FDE Technical Assignment**.

- **Live Application:** https://23je0553-m-caffeine-fde.vercel.app
- **GitHub Repository:** https://github.com/Manish2006756/23JE0553_mCaffeine_FDE

## 1. Overview

The mCaffeine Purchase Order Management System digitizes the purchase order lifecycle through a centralized platform. Operations users can create and manage purchase orders, while Finance and Leadership users can review submissions and approve or reject them.

The system focuses on:
- **Workflow Management:** Drafting, submission, approval, rejection, and resubmission.
- **Role-Based Access Control:** Permissions for Operations, Finance, and Leadership.
- **Traceability:** A record of important purchase order actions.

## 2. Key Features

- **Authentication:** Username/password login, bcrypt password hashing, and JWT sessions stored in HTTP-only cookies.
- **Purchase Orders:** Create and manage purchase orders, including vendor details, dates, amounts, and line items.
- **Approval Workflow:** Finance and authorized approvers can approve or reject submitted orders. Rejection requires a remark.
- **PDF Management:** Upload PDF documents to private Supabase Storage and access them through temporary signed URLs.
- **Audit History:** Record actions, users, remarks, and timestamps. A database trigger protects existing audit records from updates and deletions.
- **Data Integrity:** PostgreSQL constraints, unique PO numbers, parameterized queries, and transactions for critical operations.
- **Financial Precision:** Store monetary values as integer paise to avoid floating-point rounding issues.

## 3. User Roles & Permissions

| Role | Permissions |
|---|---|
| Operations Executive | Create, edit, submit, and manage own purchase orders |
| Finance Manager | Review submitted purchase orders and approve or reject them |
| Leadership | Creator and approver permissions |

**Access Rules:** Creators can manage only their own orders. Approvers can review submitted orders, but users cannot approve or reject their own purchase orders, even if they have both permissions. Rejected orders can be corrected and resubmitted by their creator.

## 4. Purchase Order Lifecycle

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

| Status | Meaning |
|---|---|
| `DRAFT` | Created but not submitted |
| `SUBMITTED` | Awaiting approval |
| `APPROVED` | Approved by an authorized user |
| `REJECTED` | Rejected with a recorded remark |

Important workflow actions are recorded in the audit history.

## 5. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 14, React | Full-stack framework and user interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Node.js | Server-side runtime |
| PostgreSQL | Relational database |
| Supabase | Database hosting and file storage |
| `pg` | PostgreSQL connectivity |
| `bcryptjs`, `jose` | Password hashing and JWT handling |
| `@supabase/supabase-js` | Storage integration |
| Vercel | Deployment |

## 6. System Architecture

The application uses the Next.js App Router, with API routes handling authentication, authorization, business logic, database operations, and document management.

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

- **Frontend:** React and Next.js interfaces for login and purchase order management.
- **Backend:** Next.js API routes validate requests, enforce permissions, and handle workflow operations.
- **Database:** PostgreSQL stores users, purchase orders, line items, and action history.
- **File Storage:** A private Supabase Storage bucket holds PDFs; authorized access uses temporary signed URLs.

## 7. Database Design

The system uses four primary PostgreSQL tables:

| Table | Purpose |
|---|---|
| `users` | User accounts, password hashes, and role permissions |
| `purchase_orders` | PO details, status, and document metadata |
| `po_line_items` | Items associated with each purchase order |
| `action_history` | Workflow actions, remarks, users, and timestamps |

### Key Design Decisions

- **Monetary Precision:** Amounts are stored as integer paise (₹10,000.00 = 1,000,000 paise).
- **Referential Integrity:** Foreign keys maintain relationships between users, orders, line items, and audit records.
- **Uniqueness:** PO numbers are unique at the database level.
- **Audit Protection:** A database trigger prevents updates and deletions of existing audit records.
- **Row Level Security:** RLS is enabled on database tables; application data access is handled server-side using protected credentials.

## 8. API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate user |
| `POST` | `/api/auth/logout` | End session |
| `GET` | `/api/auth/me` | Get authenticated user |
| `GET` | `/api/health` | Check application and database health |
| `GET` / `POST` | `/api/purchase-orders` | List and create purchase orders |
| `GET` / `POST` | `/api/purchase-orders/[id]` | Get details and perform workflow actions |
| `GET` / `PUT` | `/api/purchase-orders/[id]/items` | Retrieve and save line items |
| `POST` | `/api/purchase-orders/upload` | Upload a PO PDF |

Protected endpoints require an authenticated session and the appropriate role.

## 9. Security & Data Integrity

- Passwords are stored as bcrypt hashes.
- JWT sessions use HTTP-only cookies.
- Authentication and role checks are performed on the server.
- Secrets are stored in environment variables.
- SQL queries use parameterized inputs.
- Critical database operations use transactions.
- Purchase order access is restricted by role and ownership.
- PDFs are stored in a private bucket and accessed through temporary signed URLs.
- Audit history is protected against updates and deletions.

## 10. Deployment

The application is deployed on **Vercel**, with **Supabase PostgreSQL** for the database and **Supabase Storage** for PDF documents. Source code is maintained on GitHub.

- **Live Application:** https://23je0553-m-caffeine-fde.vercel.app
- **GitHub Repository:** https://github.com/Manish2006756/23JE0553_mCaffeine_FDE

## 11. Scope & Future Enhancements

The current implementation includes authentication, role-based access, purchase order and line-item management, approval workflows, PDF upload, audit history, and production deployment.

The following are not currently implemented and may be considered future enhancements:

- Automatic extraction of PO details and line items from PDFs.
- OCR support for scanned documents.
- Duplicate purchase order detection.
- Validation of discrepancies between PO totals and line-item calculations.
- Email notifications and approval analytics.

---

**Developed by:** Manish Mundel  
**Institute:** IIT (ISM) Dhanbad  
**Assignment:** PEP Brands – mCaffeine FDE Technical Assignment
