# API Reference

**Status:** Feature 1 auth is implemented. List CRUD beyond a scoped read is Feature 2.

Base path: `/todo` (see `backend/server.js`).

## Auth

Authenticated routes require `Authorization: Bearer <token>`. The token is a JWT that must also exist on a non-expired `sessions` row.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and session |
| `POST` | `/todo/login` | No | Authenticate and return or reuse a session |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/lists` | Yes | Lists owned by `req.user.id` (read only; create/update/delete are Feature 2) |

### Register / login success

`201` on register, `200` on login. Flat JSON:

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

Password hashes are never included.

### Register body

`fName`, `lName`, `email`, `username`, `password`. Username is stored lowercase. Password minimum length is 8.

### Login body

`username`, `password`.

### Errors

`{ "message": "Human-readable explanation." }`

| Case | Status | Message |
|------|--------|---------|
| Missing register fields | 400 | `All fields are required.` |
| Invalid email format | 400 | `Enter a valid email address.` |
| Password shorter than 8 characters | 400 | `Password must be at least 8 characters.` |
| Duplicate username | 400 | `Username is already taken.` |
| Duplicate email | 400 | `Email is already registered.` |
| Missing login username | 400 | `Username is required.` |
| Missing login password | 400 | `Password is required.` |
| Unknown username or wrong password | 401 | `Invalid username or password.` |
| Missing bearer token | 401 | `Unauthorized! No token provided.` |
| Expired, revoked, or unknown token | 401 | `Unauthorized! Invalid or expired token.` |

### `GET /todo/lists`

`200` with an array of `{ id, name, userId, createdAt, updatedAt }` for the caller only, ordered by `name` ascending. An empty list is `[]`.

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session bearer auth | Feature 1 |
| Scoped `GET /todo/lists` (ownership proof for auth) | Feature 1 |
| Health check | Starter shell |
