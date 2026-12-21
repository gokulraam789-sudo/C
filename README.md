# CivicLoop – Civic Issue Reporting and Accountability Platform

**A centralized civic reporting and accountability platform connecting citizens, administrators, and government departments to improve the reporting, tracking, and resolution of civic issues.**

---

## 1. Project Overview

CivicLoop is a centralized civic issue reporting and accountability platform designed to simplify how citizens report public infrastructure and community-related problems.

Traditionally, reporting civic issues involves navigating different government departments, identifying the appropriate authorities, and following up through disconnected channels. This can make the complaint process difficult and reduce transparency.

CivicLoop provides a unified platform where citizens can report civic issues with geographical information and supporting photographs, directly select the responsible government department, and monitor the progress of their complaints.

The platform enables government departments to manage assigned complaints, administrators to oversee the entire complaint lifecycle, and the public to view civic issues and their resolution progress.

## 2. Proposed Solution

CivicLoop addresses the challenges of fragmented complaint reporting and limited public accountability through a centralized digital platform.

The platform provides:

- **Centralized Complaint Reporting:** Citizens can report different civic issues through a single platform.
- **Direct Department Selection:** Citizens select the responsible government department while submitting a complaint, eliminating the need for predefined category-to-department mapping rules.
- **Location-Based Reporting:** Complaints include geographical coordinates to identify the location of an issue.
- **Photographic Evidence:** Citizens can capture or upload photographs as supporting evidence.
- **Nearby Complaints:** Departments can identify geographically nearby complaints belonging to their own department.
- **Community Participation:** Citizens can indicate that they are affected by an already reported issue.
- **Evidence-Based Resolution:** Departments submit resolution evidence, which citizens can verify or reject.
- **Centralized Administration:** Administrators can monitor complaints, manage departments, and oversee complaint resolution.
- **Role-Specific Notifications:** Citizens, departments, and administrators receive notifications about relevant complaint activities.

## 3. Key Features

### 3.1 Location-Based Issue Reporting

Citizens can report civic issues using their current geographical location. The platform captures GPS coordinates and displays complaint locations on an interactive map.

### 3.2 Photographic Evidence

Citizens can capture photographs using their device camera or upload existing images to provide visual evidence of reported issues.

### 3.3 Direct Department Selection

Citizens directly select the responsible department while submitting a complaint instead of relying on predefined category-based automatic assignment rules.

Only active departments are displayed. Newly added active departments automatically become available for selection.

### 3.4 Nearby Complaints

The platform groups geographically nearby complaints belonging to the same department within a 100-metre radius.

This helps departments identify multiple nearby issues and potentially address them together.

### 3.5 Community-Supported Complaints

Citizens can indicate that they are affected by an existing complaint instead of submitting another complaint for the same issue.

The platform suggests relevant complaints from the same department within a 100-metre distance.

### 3.6 Evidence-Based Resolution Verification

After resolving an issue, the responsible department submits photographic evidence.

The citizen can either confirm the resolution or reject it if the issue has not been properly addressed. Rejected resolutions can reopen the complaint for further action.

### 3.7 Role-Based Dashboards

Separate dashboards provide role-specific functionalities for citizens, departments, administrators, and the public.

### 3.8 Notification System

A centralized notification system informs users about relevant complaint activities. Notifications are role-specific and provide access to the relevant complaint or application page.

### 3.9 Public Accountability Dashboard

The public dashboard provides an overview of civic complaints, their statuses, departmental distribution, and resolution statistics without exposing private citizen information.

### 3.10 Interactive Civic Issue Map

An interactive map displays reported civic issues geographically, helping users understand the distribution of civic problems across different locations.

## 4. System Workflow &#x20;

```mermaid
flowchart TD
    A[Citizen logs in] --> B[Reports issue with location and photo]
    B --> C[Selects responsible department]
    C --> D{Same department complaint within 100 m?}
    D -- Yes --> E[Citizen marks I am affected too]
    D -- No --> F[New complaint submitted - Submitted]
    F --> G[Assigned to department - Under Review]
    G --> H[Department and admin notified]
    H --> I{Department decision}
    I -- Rejects with reason --> J[Admin notified]
    J --> K[Admin reassigns to correct department]
    K --> G
    I -- Accepts --> L[In Progress]
    L --> M[Department submits photo evidence - Resolution Submitted]
    M --> N{Citizen verifies resolution}
    N -- Confirms --> O[Resolved]
    N -- Rejects --> P[Reopened]
    P --> L
```

## 5. Complaint Tracking Statuses

CivicLoop provides a structured complaint lifecycle to help citizens monitor the progress of reported issues.

| Status                   | Description                                                              |
| ------------------------ | ------------------------------------------------------------------------ |
| **Submitted**            | Citizen has successfully submitted a new complaint.                      |
| **Under Review**         | Complaint has been assigned to a responsible department.                 |
| **In Progress**          | Department has accepted the assignment and started working on the issue. |
| **Resolution Submitted** | Department has submitted evidence of the completed work.                 |
| **Resolved**             | Citizen has confirmed that the issue has been resolved.                  |
| **Reopened**             | Citizen has rejected the submitted resolution, requiring further action. |

## 6. Users and Their Responsibilities

### Citizen

- Register and log in to the platform.
- Report civic issues with descriptions, photographs, and geographical locations.
- Select the responsible government department.
- Track complaint progress.
- Support existing complaints by indicating that they are affected too.
- Verify or reject submitted resolutions.

### Department

- View complaints assigned to their department.
- Accept or reject complaint assignments with a reason.
- Update complaint progress.
- Submit photographic evidence after resolving issues.
- View nearby complaints belonging to their department.

### Administrator

- Monitor complaints across the platform.
- Assign and reassign complaints to departments.
- Manage government departments and their active status.
- Manage registered users.
- Monitor complaint resolution and departmental performance.
- Review complaint-related activities.

### Public

- View publicly available complaint information.
- Explore civic issues through interactive maps.
- View complaint statistics and departmental distribution.
- Monitor public complaint resolution progress.

## 7. System Architecture

CivicLoop follows a client-server architecture with separate frontend, backend, database, and supporting services.

### Architecture Components

**Frontend**

- Provides the user interface and role-specific dashboards.
- Handles complaint reporting, maps, filters, and notifications.
- Communicates with the backend through API requests.

**Backend**

- Handles application business logic and API requests.
- Manages authentication and role-based authorization.
- Processes complaint assignments, status updates, and notifications.
- Validates incoming data.

**Database**

- Stores user information, departments, complaints, complaint history, and notifications.
- Uses PostgreSQL with PostGIS for geographical data management.

**File Storage**

- Stores complaint photographs and resolution evidence.

**Mapping Services**

- Uses mapping and geolocation services to display complaint locations.

### Architecture Diagram

```mermaid
flowchart TD
    subgraph Users
        U1[Citizen]
        U2[Department]
        U3[Administrator]
        U4[Public]
    end
    Users --> FE[Frontend: React PWA on Vercel]
    FE -->|API requests| BE[Backend: Node.js and Express on Render]
    FE --> MAP[Mapping services: Leaflet, OpenStreetMap, MapTiler, Nominatim]
    BE --> AUTH[Supabase Authentication]
    BE --> DB[(PostgreSQL with PostGIS on Supabase)]
    BE --> FS[Supabase Storage: photos and resolution evidence]
    DB --> RT[Supabase Realtime]
    RT -->|Live notifications| FE
```

## 8. Tech Stack

### Frontend

- React.js
- Vite
- JavaScript
- Tailwind CSS
- React Router DOM
- Lucide React
- React Leaflet
- Leaflet
- Axios
- React Hook Form
- Recharts
- vite-plugin-pwa
- exifr

### Backend

- Node.js
- Express.js
- Supabase JavaScript Client
- Zod
- Helmet
- CORS
- express-rate-limit
- Multer
- file-type

### Database and Services

- Supabase
- PostgreSQL
- PostGIS
- Supabase Authentication
- Supabase Storage
- Supabase Realtime

### Maps and Geolocation

- OpenStreetMap
- MapTiler
- Nominatim
- Leaflet

### Development and Deployment

- Git
- GitHub Codespaces
- Vercel
- Render
- Supabase

## 9. Security

CivicLoop incorporates security measures to protect user information and maintain controlled access to platform functionalities.

- **Authentication:** Registered users must authenticate to access protected functionalities.
- **Role-Based Access Control:** Citizens, departments, and administrators have different access permissions.
- **Protected Routes:** Restricted pages are accessible only to authorized roles.
- **Input Validation:** Incoming data is validated to reduce invalid or malicious requests.
- **API Security:** Backend security middleware helps protect API endpoints.
- **Data Protection:** Private citizen information is restricted from public-facing views.
- **Secure Configuration:** Sensitive credentials and environment variables are kept outside the public source code.

## 10. Project Impact

CivicLoop aims to improve civic issue reporting, complaint management, and public accountability.

**For Citizens**

- Simplifies civic issue reporting.
- Improves complaint visibility and tracking.
- Encourages community participation.
- Provides transparency through resolution verification.

**For Government Departments**

- Organizes complaints based on responsible departments.
- Helps identify nearby issues.
- Supports more efficient complaint management.
- Maintains evidence of completed work.

**For Administrators**

- Provides centralized monitoring.
- Simplifies department and user management.
- Improves visibility into complaint resolution.
- Supports departmental performance evaluation.

**For the Public**

- Improves transparency.
- Provides visibility into civic issues.
- Encourages accountability in public service delivery.

## 11. Installation and Setup

### Prerequisites

- Node.js and npm
- Git
- Supabase account
- GitHub account

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd CivicLoop
```

### Step 2: Install Frontend Dependencies

```bash
cd frontend
npm install
```

### Step 3: Install Backend Dependencies

Open another terminal and navigate to the backend directory:

```bash
cd backend
npm install
```

### Step 4: Configure Environment Variables

Create the required `.env` files using the provided `.env.example` files.

Configure the required Supabase credentials, API URLs, and other environment variables.

**Important:** Never commit actual credentials, secret keys, or private configuration values to GitHub.

### Step 5: Start the Backend

From the backend directory:

```bash
npm run dev
```

### Step 6: Start the Frontend

From the frontend directory:

```bash
npm run dev
```

Open the local development URL displayed in the terminal to access CivicLoop.

## 12. Team and Project Links

**Project Name:** CivicLoop

**Project:** Civic Issue Reporting and Accountability Platform

**Team Name:** Team AutoBots

### Project Links

- **GitHub Repository:** [https://github.com/gokulraam789-sudo/C](https://github.com/gokulraam789-sudo/C)\
- **Project:** [https://c-flame-nine.vercel.app](https://c-flame-nine.vercel.app)
- **Prototype:** [https://civicloop-smoky.vercel.app](https://civicloop-smoky.vercel.app)

---

**CivicLoop – Making Civic Reporting Simpler, Resolution More Transparent, and Public Services More Accountable.**
