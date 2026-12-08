/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent } from "vue";
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    logoutUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

const menuStub = {
  props: ["modelValue"],
  emits: ["update:modelValue"],
  template: `
    <div>
      <slot name="activator" :props="{ onClick: () => $emit('update:modelValue', true) }" />
      <div v-if="modelValue" class="v-menu"><slot /></div>
    </div>
  `,
};

const dialogStub = {
  props: ["modelValue"],
  template: `<div v-if="modelValue" class="v-dialog"><slot /></div>`,
};

const sessionUser = {
  userId: 1,
  fName: "Jane",
  lName: "Doe",
  username: "jdoe",
  email: "jane@example.com",
  role: "worker",
  token: "session-token",
};

const Host = defineComponent({
  components: { MenuBar },
  template: "<v-app><MenuBar /></v-app>",
});

async function mountMenu() {
  const { wrapper, router } = await mountWithPlugins(Host, {
    global: {
      stubs: {
        VMenu: menuStub,
        VDialog: dialogStub,
      },
    },
  });
  return { wrapper, router };
}

function exactButton(wrapper, text) {
  return wrapper
    .findAll("button")
    .find((button) => button.text().trim() === text);
}

async function openMenu(wrapper) {
  await wrapper.find('[aria-label="User account"]').trigger("click");
  await flushPromises();
}

async function openEdit(wrapper) {
  await openMenu(wrapper);
  await exactButton(wrapper, "Edit Profile").trigger("click");
  await flushPromises();
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Utils.setStore("user", sessionUser);
    userServices.getUser.mockResolvedValue({
      data: {
        id: 1,
        fName: "Jane",
        lName: "Doe",
        username: "jdoe",
        email: "jane@example.com",
        role: "worker",
      },
    });
    authServices.logoutUser.mockResolvedValue({ data: { message: "Logged out successfully." } });
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenu();
      await openMenu(wrapper);

      expect(wrapper.find(".v-menu").exists()).toBe(true);
      expect(wrapper.text()).toContain("Jane Doe");
      expect(wrapper.text()).toContain("jdoe");
      expect(wrapper.text()).toContain("jane@example.com");
      expect(exactButton(wrapper, "Edit Profile")).toBeTruthy();
      expect(exactButton(wrapper, "Log out")).toBeTruthy();
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);

      expect(wrapper.find(".v-dialog").exists()).toBe(true);
      expect(wrapper.find('input[name="fName"]').element.value).toBe("Jane");
      expect(wrapper.find('input[name="lName"]').element.value).toBe("Doe");
      expect(wrapper.find('input[name="email"]').element.value).toBe("jane@example.com");
      expect(wrapper.find('input[name="username"]').element.value).toBe("jdoe");
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.find('input[name="fName"]').setValue("Janet");
      await exactButton(wrapper, "Cancel").trigger("click");
      await flushPromises();

      expect(wrapper.find(".v-dialog").exists()).toBe(false);
      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
    });

    it("User saves profile changes", async () => {
      userServices.updateUser.mockResolvedValue({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Doe",
          email: "janet@example.com",
          username: "janet",
          role: "worker",
        },
      });

      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.find('input[name="fName"]').setValue("Janet");
      await wrapper.find('input[name="email"]').setValue("janet@example.com");
      await wrapper.find('input[name="username"]').setValue("janet");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(userServices.updateUser).toHaveBeenCalledWith(1, {
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "janet",
      });
      expect(wrapper.find(".v-dialog").exists()).toBe(false);
      expect(Utils.getStore("user")).toMatchObject({
        userId: 1,
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "janet",
        token: "session-token",
      });

      await openMenu(wrapper);
      expect(wrapper.text()).toContain("Janet Doe");
      expect(wrapper.text()).toContain("janet");
      expect(wrapper.text()).toContain("janet@example.com");
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.find('input[name="email"]').setValue("notanemail");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.find('input[name="password"]').setValue("newpassword123");
      await wrapper.find('input[name="confirmPassword"]').setValue("different123");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await wrapper.find('input[name="password"]').setValue("short");
      await wrapper.find('input[name="confirmPassword"]').setValue("short");
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: {
          status: 400,
          data: { message: "Username is already taken." },
        },
      });

      const { wrapper } = await mountMenu();
      await openEdit(wrapper);
      await exactButton(wrapper, "Save").trigger("click");
      await flushPromises();

      expect(wrapper.find(".v-alert").exists()).toBe(true);
      expect(wrapper.text()).toContain("Username is already taken.");
      expect(wrapper.find(".v-dialog").exists()).toBe(true);
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      const { wrapper, router } = await mountMenu();
      await openMenu(wrapper);
      await exactButton(wrapper, "Log out").trigger("click");
      await flushPromises();

      expect(authServices.logoutUser).toHaveBeenCalledOnce();
      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenu();

      expect(exactButton(wrapper, "Sign out")).toBeUndefined();
      expect(wrapper.text()).not.toContain("Sign out");
    });
  });
});
