# Restaurant Management System
Django REST Framework + React (Vite, Bootstrap) + SQLite. JWT authentication.

## Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate      # Linux/Mac: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser   # this is the restaurant admin
python manage.py runserver
```
## Frontend
```bash
cd frontend
npm install
npm run dev     # http://localhost:5173
```
Customers register from the app. Optional env: `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `CORS_ORIGINS`, `VITE_API_URL`.
Without `SECRET_KEY`, a restart logs everyone out.

## API
`/api/register/`, `/api/login/`, `/api/me/`, `/api/categories/`, `/api/foods/`, `/api/tables/`, `/api/customers/`,
`/api/cart/`, `/api/orders/`, `/api/orders/:id/status/`, `/api/orders/:id/payment/`, `/api/dashboard/`

## Screenshots
Add images here.
