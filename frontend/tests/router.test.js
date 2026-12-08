/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */

import { beforeEach, describe, expect, it } from "vitest";
import router from "../src/router.js";
import Utils from "../src/config/utils.js";

async function go(name) {
  await router.push({ name });
  await router.isReady();
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("Signed-in user visits login page", async () => {
      Utils.setStore("user", {
        userId: 1,
        username: "jdoe",
        fName: "Jane",
        token: "session-token",
        role: "worker",
      });

      await go("login");

      expect(router.currentRoute.value.name).toBe("home");
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      await go("login");
      await go("home");

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.5 — Private lists only", () => {
    it("Unauthenticated user accesses the dashboard", async () => {
      localStorage.clear();
      await go("register");
      await go("home");

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});
