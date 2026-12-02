# FoodBridge (MVP)
Django REST + JWT + MySQL backend, React + Vite + MUI frontend.

## Backend
    cd backend
    python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
    pip install -r requirements.txt
    # MySQL: CREATE DATABASE foodbridge CHARACTER SET utf8mb4;  then set DB_* env vars (.env.example)
    # No MySQL yet? export DB_ENGINE=sqlite
    python manage.py migrate
    python manage.py createsuperuser
    python manage.py test
    python manage.py runserver

## Frontend
    cd frontend
    npm install
    npm run dev      # http://localhost:5173

## First-run checklist
1. Open http://localhost:8000/admin, log in, add a few Food categories.
2. Register a donor and an NGO in the React app (plus a volunteer).
3. In admin > Organizations, select them and run "Mark selected organizations as VERIFIED".
