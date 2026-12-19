# Fernwick: MERN e-commerce store

A full stack plant shop. Shoppers browse, search, filter, build a cart, register, and place orders. Admins manage products and order status.

**Stack:** React (Vite, React Router, Context) · Node + Express · MongoDB + Mongoose · JWT auth · bcrypt

## Features
- Register and log in with JWT; passwords hashed with bcrypt
- Product catalog with debounced search and category filters
- Persistent cart (localStorage) and order history
- Admin dashboard: add and delete products, update order status (role-based access)
- Checkout computes prices and totals on the server, never trusting the client
- Stock decrements are atomic (`findOneAndUpdate` with `$gte`), with rollback if any line fails, so two shoppers can't buy the last item

## Run it locally
You need Node 18+ and MongoDB (local, or a free Atlas cluster).

```bash
npm run install:all
cp server/.env.example server/.env   # edit MONGO_URI and JWT_SECRET
npm run seed                          # sample products and users
npm run dev:server                    # terminal 1, API on :5000
npm run dev:client                    # terminal 2, app on :5173
```

Seeded logins: `admin@fernwick.dev / admin12345` and `demo@fernwick.dev / demo12345`.

## API
| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/auth/me` | user |
| GET | `/api/products?q=&category=`, `/api/products/:id` | public |
| POST, PUT, DELETE | `/api/products` | admin |
| POST | `/api/orders` | user |
| GET | `/api/orders/mine` | user |
| GET, PATCH | `/api/orders`, `/api/orders/:id` | admin |

## Deploy
API on Render or Railway, database on MongoDB Atlas, client on Vercel. Set `MONGO_URI` and `JWT_SECRET` on the API host, and point the client's `/api` calls at the deployed API URL.

## Next steps
Stripe payments (hook marked in `server/routes.js`), image uploads to S3 or Cloudinary, pagination, tests with Jest and Supertest.
