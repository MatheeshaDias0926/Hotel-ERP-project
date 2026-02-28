# Hotel ERP - Room Management System

This repository contains both the Spring Boot Backend API and the Vanilla JavaScript Frontend for the Hotel ERP Room Management Module.

## Prerequisites

- **Java 17**
- **Maven** (optional, uses `./mvnw` wrapper)
- **Microsoft SQL Server** (running on port 1433)
- **Python 3** (used to serve the frontend web application)

---

## 🏗️ 1. Database Setup

The backend requires a local Microsoft SQL Server database to be running.

1. Ensure SQL Server is active on your machine (e.g., via Docker container or direct install).
2. The `application.properties` specifies the following default configuration:
   - **Database Name:** `hotelerp`
   - **Username:** `sa`
   - **Password:** `YourStrong!Passw0rd`
   - **Port:** `1433`
3. Connect to your SQL Server instance and create the database:
   ```sql
   CREATE DATABASE hotelerp;
   ```
   _(Note: Tables and schema will be initialized automatically via `schema.sql` upon application startup)._

---

## 🚀 2. Start the Backend (Spring Boot)

The REST API runs on port `8080`.

1. Open a new terminal.
2. Navigate to the root directory `project/`.
3. Run the application using the Maven wrapper:
   ```bash
   ./mvnw spring-boot:run
   ```
4. Wait for the `Started RoommanagementApplication` log to appear.

---

## 🌐 3. Start the Frontend (SPA)

The user interface requires a lightweight web server to run, bypassing standard file-system CORS restrictions.

1. Open a second new terminal.
2. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
3. Boot up the Python simple HTTP server on port `8000`:
   ```bash
   python3 -m http.server 8000
   ```

---

## 🔒 4. Accessing the Application

1. Open a web browser (Chrome, Firefox, Safari) and navigate to:
   **[http://localhost:8000](http://localhost:8000)**
2. **Registration and Login (Role-Based Access Control):**
   - Click **Create an Account**.
   - Pick either **Customer / User** (can only view and create bookings) OR **Administrator** (can Add, Edit, and Delete Rooms).
   - Log in using your created credentials and explore the UI!
