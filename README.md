# Blog Management App

Next.js frontend, PHP REST API, MySQL database.

## 1. Database
Create a free online MySQL database (e.g. Aiven, TiDB Cloud, FreeSQLDatabase, Railway) and
put its credentials in `backend/.env`. The `posts` table is created automatically on first request
(see `backend/schema.sql`). If the provider requires SSL, set `DB_SSL=true`.

## 2. Backend (PHP 8+, with pdo_mysql, fileinfo)
    cd backend
    ./start.ps1          # serves http://localhost:8000

## 3. Frontend
    cd frontend
    npm install
    npm run dev          # http://localhost:3000

## API
| Method | Endpoint | Notes |
|---|---|---|
| GET | /api/posts | list |
| GET | /api/posts/{id} | detail |
| POST | /api/posts | multipart: title, description, publish_date, image |
| POST | /api/posts/{id} | multipart + `_method=PUT`; image optional |
| DELETE | /api/posts/{id} | also removes image file |

Validation: title 3-150 chars, description >= 10 chars, valid date, image JPG/PNG/WEBP/GIF <= 2MB.
