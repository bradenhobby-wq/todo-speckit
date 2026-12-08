/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import authServices from "../src/services/authServices.js";
import { createTestRouter, mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
    registerUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

async function mountLogin() {
  const router = await createTestRouter("/login");
  const { wrapper } = await mountWithPlugins(Login, { router });
  return { wrapper, router };
}

async function clickSignIn(wrapper) {
  await wrapper.find("form").trigger("submit");
  await flushPromises();
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({
        response: {
          status: 401,
          data: { message: "Invalid username or password." },
        },
      });

      const { wrapper, router } = await mountLogin();
      await wrapper.find('input[name="username"]').setValue("jdoe");
      await wrapper.find('input[name="password"]').setValue("wrong-password");
      await clickSignIn(wrapper);

      expect(authServices.loginUser).toHaveBeenCalledOnce();
      expect(wrapper.text()).toContain("Invalid username or password.");
      expect(wrapper.find(".v-alert").exists()).toBe(true);
      expect(router.currentRoute.value.name).toBe("login");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountLogin();
      await wrapper.find('input[name="password"]').setValue("password123");
      await clickSignIn(wrapper);

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountLogin();
      await wrapper.find('input[name="username"]').setValue("jdoe");
      await clickSignIn(wrapper);

      expect(wrapper.text()).toContain("Password is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });
  });
});
