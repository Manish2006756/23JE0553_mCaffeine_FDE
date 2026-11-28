# mCaffeine – Purchase Order Management System

**PEP Brands | FDE Technical Assignment**

A full-stack Purchase Order Management System designed to streamline purchase order creation, submission, review, and approval through role-based access control.

**Live Application:** [mCaffeine PO Management System](https://23je0553-m-caffeine-fde.vercel.app)

**GitHub Repository:** [23JE0553_mCaffeine_FDE](https://github.com/Manish2006756/23JE0553_mCaffeine_FDE)

---

## Developer Information

| Detail | Information |
|---|---|
| Name | Manish Mundel |
| Roll Number | 23JE0553 |
| Institute | IIT (ISM) Dhanbad |
| Assignment | PEP Brands – mCaffeine FDE |

---

## 1. Project Overview

The mCaffeine Purchase Order Management System is a web-based application that digitizes the purchase order lifecycle.

It provides a centralized platform for Operations teams to create and submit purchase orders, while Finance and Leadership teams can review, approve, or reject submitted orders.

The system emphasizes secure authentication, role-based authorization, data integrity, document management, and auditability.

## 2. Key Features

- **Authentication:** Secure login with bcrypt password hashing and JWT-based sessions.
- **Role-Based Access Control:** Separate permissions for Operations, Finance, and Leadership.
- **Purchase Order Creation:** Create and manage purchase orders with vendor details, dates, and financial information.
- **Line Item Management:** Add, edit, and manage individual purchase order items.
- **Approval Workflow:** Submit, approve, reject, and resubmit purchase orders.
- **PDF Management:** Upload and securely store purchase order PDF documents.
- **Rejection Remarks:** Require a reason when rejecting a purchase order.
- **Audit History:** Maintain a record of important actions, users, remarks, and timestamps.
- **Data Integrity:** Use database constraints, transactions, and integer-based monetary values.

## 3. User Roles & Permissions

| Role | Permissions |
|---|---|
| Operations Executive | Create, edit, submit, and manage own purchase orders |
| Finance Manager | Review submitted purchase orders and approve or reject them |
| Leadership | Both creator and approver permissions |

**Important access control rules:**
- Creators can manage only their own purchase orders.
- Approvers can review submitted purchase orders.
- Users cannot approve or reject their own purchase orders, even if they have both roles.
- Rejected purchase orders can be corrected and resubmitted by their creator.

## 4. Purchase Order Workflow

The application follows a structured approval lifecycle:

1. Operations user signs in.
2. Creates a purchase order.
3. Adds line items and uploads the PDF document.
4. Submits the purchase order.
5. Finance approver reviews the submission.
6. Approver approves or rejects the purchase order.
7. Rejected orders can be corrected and resubmitted.
8. Important actions are recorded in the audit history.

### Purchase Order Statuses

| Status | Description |
|---|---|
| `DRAFT` | Created but not submitted |
| `SUBMITTED` | Awaiting approval |
| `APPROVED` | Approved by an authorized user |
| `REJECTED` | Rejected with a recorded remark |

## 5. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 14 | Full-stack framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Node.js | Server-side runtime |
| PostgreSQL | Relational database |
| Supabase | Database hosting and file storage |
| `pg` | PostgreSQL connectivity |
| `bcryptjs` | Password hashing |
| `jose` | JWT authentication |
| Supabase JS | PDF storage integration |
| Lucide React | Icons |
| Vercel | Application deployment |

## 6. System Architecture

The application uses the Next.js App Router architecture.

- **Frontend:** React and Next.js components provide the user interface.
- **Backend:** Next.js API routes handle authentication, authorization, purchase order operations, and document uploads.
- **Database:** Supabase PostgreSQL stores users, purchase orders, line items, and action history.
- **Storage:** Supabase Storage maintains uploaded PDF documents in a private bucket.

### Database Design

The application uses four primary PostgreSQL tables:

| Table | Purpose |
|---|---|
| `users` | User accounts and role permissions |
| `purchase_orders` | Purchase order details and status |
| `po_line_items` | Individual purchase order items |
| `action_history` | Workflow actions and audit records |

### Important Design Decisions

- Unique constraints prevent duplicate PO numbers.
- Foreign keys maintain relational integrity.
- Transactions protect critical database operations.
- Monetary amounts are stored as integer paise to avoid floating-point precision issues.
- An append-only database trigger protects audit history against updates and deletions.
- Row Level Security is enabled on database tables.

## 7. Security

Security is implemented at both the application and database levels.

- Passwords are stored as bcrypt hashes.
- JWT-based sessions use HTTP-only cookies.
- Server-side authorization checks enforce user roles.
- Sensitive credentials are maintained through environment variables.
- Parameterized SQL queries help prevent SQL injection.
- Critical database operations use transactions.
- PDF documents are stored in private cloud storage.
- Temporary signed URLs provide controlled document access.
- Audit history is protected against modification and deletion.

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
│   │   │   ├── health/
│   │   │   └── purchase-orders/
│   │   │       ├── [id]/
│   │   │       │   ├── items/
│   │   │       │   └── route.ts
│   │   │       ├── upload/
│   │   │       └── route.ts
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
├── package.json
└── README.md
```

## 9. API Overview

| Method | Endpoint | Functionality |
|---|---|---|
| POST | `/api/auth/login` | User authentication |
| POST | `/api/auth/logout` | User logout |
| GET | `/api/auth/me` | Current user details |
| GET | `/api/health` | Application and database health |
| GET | `/api/purchase-orders` | Retrieve accessible purchase orders |
| POST | `/api/purchase-orders` | Create a purchase order |
| GET | `/api/purchase-orders/[id]` | Retrieve purchase order details |
| POST | `/api/purchase-orders/[id]` | Submit, approve, or reject a purchase order |
| GET | `/api/purchase-orders/[id]/items` | Retrieve line items |
| PUT | `/api/purchase-orders/[id]/items` | Save line items |
| POST | `/api/purchase-orders/upload` | Upload a PDF document |

## 10. Current Implementation Scope

The current application implements:

- User authentication and role-based authorization.
- Purchase order creation and management.
- Line item management.
- Submission, approval, rejection, and resubmission workflow.
- PDF upload and private cloud storage.
- Audit history.
- PostgreSQL database integration.
- Production deployment on Vercel.

**Current limitations:** Automatic PDF field extraction, OCR for scanned documents, automated duplicate PO detection, and advanced extraction validation are not implemented in the current version.

## 11. Deployment

The application is deployed on Vercel, with Supabase providing database hosting and private document storage.

| Service | Responsibility |
|---|---|
| Vercel | Application hosting |
| Supabase PostgreSQL | Database |
| Supabase Storage | PDF document storage |
| GitHub | Source code management |

**Live Application:** https://23je0553-m-caffeine-fde.vercel.app

---

## Acknowledgement

Developed as part of the **PEP Brands – mCaffeine FDE Technical Assignment**.

**Manish Mundel**  
**23JE0553 | IIT (ISM) Dhanbad**

