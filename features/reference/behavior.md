# Behavior & Rules Reference

**Living snapshot** of product rules currently in force.

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, sort, validation, UI rules |

## Auth

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Sign-in is username + password | `POST /todo/login`; username `trim().toLowerCase()` | Feature 1 |
| Registration collects first name, last name, email, username, password | Register controller + register form | Feature 1 |
| Email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; invalid format message is **Enter a valid email address.** | `emailRules` and register controller | Feature 1 |
| Empty email message is **Email is required.** | `emailRules` | Feature 1 |
| Username required message is **Username is required.** | Login and register forms; login API | Feature 1 |
| Password required message is **Password is required.** | Login form and login API | Feature 1 |
| Password minimum is 8 characters; message is **Password must be at least 8 characters.** | Register form and register API | Feature 1 |
| Confirm password must match; message is **Passwords do not match.** | Register form | Feature 1 |
| Passwords are bcrypt hashes with 10 salt rounds and are never returned | `auth.controller.js`; User `defaultScope` | Feature 1 |
| New users have role `worker` | `User.create` | Feature 1 |
| Sessions last 24 hours | JWT `expiresIn: 86400` and `sessions.expirationDate` | Feature 1 |
| Login reuses a non-expired session for that user | `issueOrReuseSession` | Feature 1 |
| Client stores the login/register payload in `localStorage` key `user` | `Utils.setStore` | Feature 1 |
| API calls send `Authorization: Bearer <token>` from that store | axios request interceptor | Feature 1 |
| `401` or an Unauthorized message clears `user` and routes to login | axios response interceptor | Feature 1 |
| Logout clears the server token, removes `user`, and routes to login | `POST /todo/logout` + profile **Log out** | Feature 1; menu location changed in Feature 4 |
| Signed-in users who open login are sent to home | `router.beforeEach` | Feature 1 |
| Users without `user` in storage who open a non-auth route are sent to login | `router.beforeEach` | Feature 1 |
| Login and register are full-screen and have no `MenuBar` | `App.vue` | Feature 1 |
| `MenuBar` shows a user icon that opens a profile dropdown with full name, username, email, **Edit Profile**, and **Log out** | `MenuBar.vue` | Feature 4 |
| The menu bar has no standalone **Sign out** button | `MenuBar.vue` | Feature 4 |
| A profile save updates `localStorage` key `user` and dispatches `user-logged-in` | `MenuBar.vue` | Feature 4 |
| Profile edits use the same email rules as registration | `emailRules` | Feature 4 |
| A user can read and update only their own profile; another id is `404` | `getAccessibleUserOrNull` | Feature 4 |
| Usernames are stored lowercase; an omitted password leaves the hash unchanged | `user.controller.js` | Feature 4 |

## Ownership

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Authenticated requests resolve one user as `req.user.id` | `authenticate` middleware | Feature 1 |
| `GET /todo/lists` returns only rows with `userId = req.user.id`, sorted by name | `list.controller.js` | Feature 1 |
| Create sets `userId` from `req.user.id` and ignores a body `userId` | `list.controller.js` | Feature 2 |
| Rename and delete use `getAccessibleListOrNull`; another user's list is `404`, never `403` | `authorization.js` | Feature 2 |
| List names are trimmed; empty names are `400` **List name is required.** | API and dashboard dialogs | Feature 2 |
| Names longer than 100 characters are `400` **List name must be 100 characters or fewer.** | API; dashboard shows the message in an error alert | Feature 2 |
| The home route is one lists view: **My Lists**, **+ New List**, row **View items**, **Edit list**, and **Delete list** actions | `Dashboard.vue` | Feature 2, items in Feature 3 |
| Zero lists shows **No lists yet. Create your first list.** | `Dashboard.vue` | Feature 2 |
| **Items** opens one dialog titled **{list name} — Items** for that row only | `Dashboard.vue` | Feature 3 |
| **+ Add Item** and the add-item form exist only inside the items dialog | `Dashboard.vue` | Feature 3 |
| New todos start incomplete; titles are trimmed; empty titles are **Todo title is required.** | API and add/edit dialogs | Feature 3 |
| Titles longer than 255 characters are `400` **Todo title must be 255 characters or fewer.** | API | Feature 3 |
| Todos are ordered incomplete first, then oldest `createdAt` | `todo.controller.js` | Feature 3 |
| `dueDate` is optional `YYYY-MM-DD` or `null`. Omit it on create to store `null`. Omit it on update to leave the stored date. `null` clears it. Invalid values are `400` **Due date must be a valid date in YYYY-MM-DD format.** | `todo.controller.js` | Feature 5 |
| A set due date is shown as `Mon D, YYYY` (for example Jul 15, 2026). An incomplete todo whose date is before today in the local calendar uses `.todo-due--overdue`. Completed todos do not. | `Dashboard.vue` | Feature 5 |
| Checking a todo sets `completed`; a completed title is struck through | `PUT /todo/todos/:id` and `.todo-title--complete` | Feature 3 |
| An empty items dialog shows **No todos in this list yet.** | `Dashboard.vue` | Feature 3 |
| Another user's list or todo is `404`, never `403` | `getAccessibleListOrNull`, `getAccessibleTodoOrNull` | Feature 3 |
| Deleting a list deletes its todos | list `onDelete: CASCADE` | Feature 3 |
| Missing or expired token on a protected route is `401` | `authenticate` | Feature 1 |

## Feature provenance

| Area | Introduced |
|------|------------|
| Registration, session, route guard, auth copy | Feature 1 |
| List read isolation | Feature 1 |
| List create, rename, delete, and the lists dashboard | Feature 2 |
| Todo items, completion, and list-delete cascade | Feature 3 |
| Optional due dates and overdue styling | Feature 5 |
| Profile dropdown, edit profile, and single logout entry | Feature 4 |
