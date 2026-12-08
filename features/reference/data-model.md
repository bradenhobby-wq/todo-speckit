# Data Model Reference

**Status:** Feature 1 identity tables, Feature 2 `lists`, Feature 3 `todos`, Feature 4 profile updates on `users`, and Feature 5 optional `todos.dueDate`.

## Tables

### `users`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique; stored lowercase |
| `password` | STRING(255) | Required; bcrypt hash only; omitted by the default scope |
| `role` | STRING(20) | Required; default `worker`; not editable through the profile API |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

Profile updates change `fName`, `lName`, `email`, and `username` on this table. `password` changes only when a new password is sent, and the stored value stays a bcrypt hash. No new tables.

### `sessions`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING | Required; cleared on logout |
| `email` | STRING | Required |
| `expirationDate` | DATE | Required; 24 hours from creation |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

### `lists`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

`name` is trimmed before save and rejected when empty or longer than 100 characters. `userId` is set from the authenticated user on create and is never reassigned. Deleting a list deletes its todos.

### `todos`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required; references `lists.id`; cascade on list delete |
| `title` | STRING(255) | Required; trimmed; max 255 |
| `completed` | BOOLEAN | Required; default `false` |
| `dueDate` | DATEONLY | Nullable; optional calendar date `YYYY-MM-DD`; `null` when unset |
| `userId` | INTEGER FK | Required; references `users.id`; set from `req.user.id` on create |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

## Associations

- `User hasMany Session` (`as: "sessions"`); `Session belongsTo User` (`as: "user"`)
- `User hasMany List` (`as: "lists"`); `List belongsTo User` (`as: "user"`)
- `List hasMany Todo` (`as: "todos"`, `onDelete: CASCADE`); `Todo belongsTo List` (`as: "list"`)
- `User hasMany Todo` (`as: "todos"`); `Todo belongsTo User` (`as: "user"`)

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` schema and owner read | Feature 1 |
| List create, rename, and delete | Feature 2 |
| `todos` | Feature 3 |
| Todo `dueDate` | Feature 5 |
| Profile updates on `users` | Feature 4 |
