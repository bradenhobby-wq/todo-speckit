# API Reference

**Status:** Features 1–5 are implemented: auth, lists, todos, self-only profile updates, and optional todo due dates.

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
| `GET` | `/todo/lists` | Yes | Lists owned by `req.user.id`, ordered by name |
| `POST` | `/todo/lists` | Yes | Create a list owned by `req.user.id` |
| `PUT` | `/todo/lists/:listId` | Yes | Rename a list owned by the caller |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the caller and its todos |
| `GET` | `/todo/lists/:listId/todos` | Yes | Todos in an owned list |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to an owned list |
| `PUT` | `/todo/todos/:id` | Yes | Update an owned todo title, `completed`, and/or `dueDate` |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo |
| `GET` | `/todo/users/:id` | Yes | Authenticated user's own profile |
| `PUT` | `/todo/users/:id` | Yes | Update the authenticated user's own profile |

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

### `POST /todo/lists`

Body: `{ "name": "Groceries" }`. Any `userId` in the body is ignored. `name` is trimmed.

`201` with the created list object. `userId` is the authenticated user.

### `PUT /todo/lists/:listId`

Body: `{ "name": "Shopping" }`. `name` is trimmed. Ownership does not change.

`200` with the updated list object.

### `DELETE /todo/lists/:listId`

`200` with `{ "message": "List deleted." }`.

### List errors

| Case | Status | Message |
|------|--------|---------|
| Empty or whitespace list name | 400 | `List name is required.` |
| List name longer than 100 characters | 400 | `List name must be 100 characters or fewer.` |
| Non-numeric `listId` | 400 | `Invalid list id.` |
| Missing or unowned list | 404 | `List with id=<id> not found.` |

Deleting a list also deletes its todos.

### `GET /todo/lists/:listId/todos`

`200` with todos for that owned list: `{ id, listId, title, completed, dueDate, userId, createdAt, updatedAt }`. `dueDate` is `YYYY-MM-DD` or `null`. Order is incomplete first, then `createdAt` ascending. An unowned or missing list is `404` with `{ "message": "List with id=<id> not found." }`.

### `POST /todo/lists/:listId/todos`

Body: `{ "title": "Buy milk", "dueDate": "2026-07-15" }`. `dueDate` is optional; omit it or send `null` to store no due date. `title` is trimmed. `userId`, `listId`, and `completed` in the body are ignored. The saved row uses the URL list, `req.user.id`, and `completed: false`.

`201` with the created todo. An unowned or missing parent list is `404`.

### `PUT /todo/todos/:id`

Body may include `title`, `completed` (`true` or `false`), and/or `dueDate` (`YYYY-MM-DD` or `null`). `title` is trimmed. Omitting `dueDate` leaves the stored date unchanged. `dueDate: null` clears it. `listId` and `userId` do not change.

`200` with the updated todo.

### `DELETE /todo/todos/:id`

`200` with `{ "message": "Todo deleted." }`.

### Todo errors

| Case | Status | Message |
|------|--------|---------|
| Empty or whitespace todo title | 400 | `Todo title is required.` |
| Title longer than 255 characters | 400 | `Todo title must be 255 characters or fewer.` |
| `completed` is not a boolean | 400 | `Completed must be true or false.` |
| `dueDate` is not `null` or `YYYY-MM-DD` | 400 | `Due date must be a valid date in YYYY-MM-DD format.` |
| Non-numeric todo id | 400 | `Invalid todo id.` |
| Missing or unowned todo | 404 | `Todo with id=<id> not found.` |
| Missing or unowned parent list | 404 | `List with id=<id> not found.` |

### `GET /todo/users/:id`

`200` with `{ id, fName, lName, email, username, role, createdAt, updatedAt }` only when `:id` is the authenticated user. The password hash is never included. Any other id is `404` with `{ "message": "User with id=<id> not found." }`.

### `PUT /todo/users/:id`

Body: `fName`, `lName`, `email`, `username`, and optional `password`. Names and email are trimmed. Username is stored lowercase. `password` is omitted to leave the current hash unchanged; when present it must be at least 8 characters and is stored as a bcrypt hash. `role` in the body is ignored.

`200` with the same profile shape as GET. Another user's id is `404`.

### Profile errors

| Case | Status | Message |
|------|--------|---------|
| Missing first name | 400 | `First name is required.` |
| Missing last name | 400 | `Last name is required.` |
| Missing email | 400 | `Email is required.` |
| Invalid email format | 400 | `Enter a valid email address.` |
| Missing username | 400 | `Username is required.` |
| Password shorter than 8 characters | 400 | `Password must be at least 8 characters.` |
| Duplicate username | 400 | `Username is already taken.` |
| Duplicate email | 400 | `Email is already registered.` |
| Non-numeric user id | 400 | `Invalid user id.` |
| Another user's id | 404 | `User with id=<id> not found.` |

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session bearer auth | Feature 1 |
| Scoped `GET /todo/lists` (ownership proof for auth) | Feature 1 |
| List create, rename, and delete | Feature 2 |
| Todo items on an owned list | Feature 3 |
| Optional todo `dueDate` | Feature 5 |
| Self-only profile read and update | Feature 4 |
| Health check | Starter shell |
