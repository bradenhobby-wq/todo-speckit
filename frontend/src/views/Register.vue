<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");

const requiredName = (label) => [
  (value) => !!value?.trim() || `${label} is required.`,
];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) =>
    (value && value.length >= 8) || "Password must be at least 8 characters.",
];
const confirmRules = [
  (value) => value === password.value || "Passwords do not match.",
];

async function submit(event) {
  errorMessage.value = "";
  const { valid } = event?.then ? await event : await form.value.validate();
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    const response = await authServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", response.data);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "home" });
  } catch (error) {
    errorMessage.value =
      error.response?.data?.message || "Unable to create account.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="5">
        <v-card class="pa-6">
          <v-card-item>
            <v-card-title class="text-h4 px-0">Create account</v-card-title>
          </v-card-item>

          <v-alert v-if="errorMessage" type="error" class="mb-4">
            {{ errorMessage }}
          </v-alert>

          <v-form ref="form" @submit.prevent="submit">
            <v-text-field
              v-model="fName"
              label="First name"
              name="fName"
              :rules="requiredName('First name')"
            />
            <v-text-field
              v-model="lName"
              label="Last name"
              name="lName"
              :rules="requiredName('Last name')"
            />
            <v-text-field
              v-model="email"
              label="Email"
              name="email"
              type="email"
              :rules="emailRules"
            />
            <v-text-field
              v-model="username"
              label="Username"
              name="username"
              :rules="usernameRules"
            />
            <v-text-field
              v-model="password"
              label="Password"
              name="password"
              type="password"
              :rules="passwordRules"
            />
            <v-text-field
              v-model="confirmPassword"
              label="Confirm password"
              name="confirmPassword"
              type="password"
              :rules="confirmRules"
            />
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="loading"
              block
            >
              Create account
            </v-btn>
          </v-form>

          <v-btn
            class="mt-4"
            variant="text"
            color="secondary"
            :to="{ name: 'login' }"
          >
            Sign in
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
