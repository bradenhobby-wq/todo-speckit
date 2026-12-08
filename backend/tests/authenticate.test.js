/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */

import request from "supertest";
import {
  app,
  db,
  syncTestDatabase,
  registerUser,
  authHeader,
  createUserRecord,
  createListForUser,
} from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

describe("Feature 1 — User Authentication & Session Management", () => {
  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const { res: reg } = await registerUser();
      const token = reg.body.token;

      const res = await request(app)
        .get("/todo/lists")
        .set(authHeader(token));

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("Protected API request succeeds with a valid session", async () => {
      const { res: regA } = await registerUser();
      const userB = await createUserRecord({
        email: "bob@example.com",
        username: "bob",
      });

      await createListForUser(regA.body.userId, "Alice List");
      await createListForUser(userB.id, "Bob List");

      const res = await request(app)
        .get("/todo/lists")
        .set(authHeader(regA.body.token));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe("Alice List");
      expect(res.body[0].userId).toBe(regA.body.userId);
      expect(res.body.every((list) => list.userId === regA.body.userId)).toBe(
        true
      );
    });

    it("Expired or invalid session token", async () => {
      const { res: reg } = await registerUser();
      const token = reg.body.token;

      await db.session.update(
        { expirationDate: new Date(Date.now() - 1000) },
        { where: { token } }
      );

      const expired = await request(app)
        .get("/todo/lists")
        .set(authHeader(token));

      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/i);

      const invalid = await request(app)
        .get("/todo/lists")
        .set(authHeader("not-a-real-token"));

      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const res = await request(app).get("/todo/lists");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
