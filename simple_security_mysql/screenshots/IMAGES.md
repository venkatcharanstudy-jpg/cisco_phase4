# 📸 Live Application Screenshots

## Swagger UI Screenshot
![Swagger UI with all 7 endpoints](swagger_ui.png)

**Visible in screenshot:**
- API title: "Employee CRUD API 0.1.0 OAS 3.1"
- Authorize button for HTTP Basic Auth
- All 7 endpoints listed:
  - POST /register (Register, public)
  - POST /login (Login)
  - GET /employees (List Employees)
  - POST /employees (Create Employee)
  - GET /employees/{employee_id} (Get Employee)
  - PUT /employees/{employee_id} (Update Employee)
  - DELETE /employees/{employee_id} (Delete Employee)

---

## ReDoc Screenshot
![ReDoc API Documentation](redoc.png)

**Visible in screenshot:**
- API title: "Employee CRUD API (0.1.0)"
- Download OpenAPI specification button
- List Employees endpoint documentation
- Authorization: BasicAuth requirement
- Request/Response schemas

---

## 🔐 Authentication Demo

`POST /register` is public. All other endpoints require HTTP Basic
Authentication with a registered user, for example the seeded admin:
```
Username: admin
Password: Admin123
```

Each endpoint shows the lock icon 🔒 indicating authentication is required.

---

## 📡 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| **POST** | `/register` | Register a new user (public) |
| **POST** | `/login` | Verify credentials |
| **GET** | `/employees` | List all employees |
| **POST** | `/employees` | Create new employee (manual ID) |
| **GET** | `/employees/{id}` | Get specific employee |
| **PUT** | `/employees/{id}` | Update employee |
| **DELETE** | `/employees/{id}` | Delete employee |

---

## ✅ All Endpoints Working

- ✅ Swagger UI: http://127.0.0.1:8000/docs
- ✅ ReDoc: http://127.0.0.1:8000/redoc
- ✅ OpenAPI JSON: http://127.0.0.1:8000/openapi.json
- ✅ API Server: http://127.0.0.1:8000

---

## ⚛️ React Frontend Screenshots

Captured with headless Chrome (1280×800) against the running API and MySQL.
All 12 UI checks passed.

| # | Screenshot | What it verifies |
|---|------------|------------------|
| 1 | ![](01_login_page.png) | Sign-in page |
| 2 | ![](02_unregistered_login_rejected.png) | Unregistered user cannot log in |
| 3 | ![](03_register_form.png) | Registration form |
| 4 | ![](04_register_password_mismatch.png) | Mismatched passwords rejected |
| 5 | ![](05_registration_success.png) | Registration succeeds |
| 6 | ![](06_register_duplicate_username.png) | Duplicate username rejected |
| 7 | ![](07_wrong_password_rejected.png) | Wrong password rejected |
| 8 | ![](08_login_success_dashboard.png) | Registered user logs in |
| 9 | ![](09_add_employee_form_manual_id.png) | Add employee with manual ID |
| 10 | ![](10_employees_added.png) | Employees 101 and 102 added |
| 11 | ![](11_duplicate_employee_id_rejected.png) | Duplicate employee ID rejected |
| 12 | ![](12_edit_employee.png) | Edit employee (ID locked) |
| 13 | ![](13_employee_updated.png) | Employee updated |
| 14 | ![](14_employee_deleted.png) | Employee deleted |
| 15 | ![](15_logged_out.png) | Logout returns to sign-in |
