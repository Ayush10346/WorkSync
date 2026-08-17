# TaskFlow — Enterprise Task & Employee Management System

TaskFlow is a modern, enterprise-grade application built with **ASP.NET Core Web API** and **Angular Standalone Components**.

## System Architecture

```
   +-------------------------------------------------------+
   |            Angular Standalone Frontend                |
   | (RxJS, Bootstrap 5, Functional Guards & Interceptors)  |
   +---------------------------+---------------------------+
                               |
                   HTTP / REST (JWT Bearer Token)
                               |
   +---------------------------v---------------------------+
   |           ASP.NET Core Web API (Backend)              |
   |  Controllers -> Services -> EF Core -> DbContext       |
   +---------------------------+---------------------------+
                               |
                     LINQ Queries / SQL
                               |
   +---------------------------v---------------------------+
   |           SQL Server LocalDB / SQLite                 |
   +-------------------------------------------------------+
```

## Folder Structure

```
TaskFlow/
├── frontend/     # Angular 17 Standalone Application
├── backend/      # ASP.NET Core 8 Web API (TaskFlow.Api)
├── database/     # DB Scripts & Migrations documentation
└── README.md     # Project documentation
```

## Features

- **Role-Based Access Control (RBAC)**: Admin vs Employee capabilities.
- **Authentication**: JWT Token auth with claims & password hashing.
- **Audit Logging**: Full activity tracking (`TaskActivity`) on creation, assignment, and status updates.
- **Dashboard**: Real-time stats cards & visual CSS bar status distribution.
- **Employee & Task Management**: Complete CRUD with debounced search & multi-filter logic.
