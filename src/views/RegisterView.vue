<!-- 註冊頁只處理表單；API、欄位錯誤與 loading 統一由 auth store／service 管理。 -->
<script setup lang="ts">
import { CheckCircle2, Eye, EyeOff } from "@lucide/vue";
import { computed, nextTick, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import BaseButton from "../components/BaseButton.vue";
import ApiLoadingStatus from "../components/ApiLoadingStatus.vue";
import { useAuthStore } from "../stores/auth";
import {
  getAuthRedirect,
  validateRegistration,
  type RegistrationErrors,
} from "../utils/auth";

const auth = useAuthStore();
const route = useRoute();
const values = reactive({
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
});
const errors = ref<RegistrationErrors>({});
const showPassword = ref(false);
const submitting = ref(false);
const registered = ref(false);
const loginTarget = computed(() => ({
  name: "login",
  query: { redirect: getAuthRedirect(route.query.redirect) },
}));

async function focusFirstError() {
  const firstInvalid = Object.keys(errors.value)[0];
  if (!firstInvalid) return;
  await nextTick();
  document.getElementById(`register-${firstInvalid}`)?.focus();
}

async function submit() {
  if (submitting.value || auth.busy) return;
  auth.error = "";
  auth.registrationErrors = {};
  errors.value = validateRegistration(values);
  if (Object.keys(errors.value).length) {
    await focusFirstError();
    return;
  }
  submitting.value = true;
  try {
    if (await auth.register(values)) {
      // API 不會自動登入。成功後顯示登入入口，密碼只從表單記憶體清除。
      registered.value = true;
      values.password = "";
      values.confirmPassword = "";
      await nextTick();
      document.getElementById("registration-success")?.focus();
    } else {
      // 將後端的重複 Email／驗證錯誤放回對應欄位；失敗時保留密碼方便修改。
      errors.value = { ...auth.registrationErrors };
    }
  } finally {
    submitting.value = false;
  }
  // 先解除 fieldset 的 disabled，nextTick 後才能成功聚焦後端回報的錯誤欄位。
  if (!registered.value) await focusFirstError();
}
</script>

<template>
  <main
    class="auth-view container"
    :class="{ 'register-view--complete': registered }"
  >
    <section
      v-if="!registered"
      class="auth-intro"
      aria-labelledby="register-title"
    >
      <h1 id="register-title">建立帳號</h1>
      <p class="auth-intro__description">
        建立帳號後，即可登入結帳及查詢訂單。
      </p>
      <RouterLink class="auth-intro__link" to="/products">
        瀏覽商品
      </RouterLink>
    </section>

    <section
      class="auth-card"
      :aria-labelledby="
        registered ? 'register-success-title' : 'register-form-title'
      "
    >
      <header v-if="!registered">
        <h2 id="register-form-title">註冊資料</h2>
        <p>填寫以下資料，加入 Curio。</p>
      </header>

      <div
        v-if="registered"
        id="registration-success"
        class="auth-success register-success"
        tabindex="-1"
        role="status"
      >
        <div class="register-success__symbol" aria-hidden="true">
          <CheckCircle2 :size="32" :stroke-width="1.8" />
        </div>
        <h1 id="register-success-title">註冊完成</h1>
        <p class="register-success__description">
          使用下方電子郵件與密碼登入。
        </p>
        <dl class="register-success__account">
          <dt>登入電子郵件</dt>
          <dd>{{ values.email.trim().toLowerCase() }}</dd>
        </dl>
        <RouterLink class="register-success__login" :to="loginTarget">
          前往登入
        </RouterLink>
        <RouterLink class="register-success__browse" to="/products">
          繼續瀏覽商品
        </RouterLink>
      </div>

      <template v-else>
        <form novalidate :aria-busy="submitting" @submit.prevent="submit">
          <fieldset :disabled="submitting || auth.busy">
            <legend class="sr-only">註冊資料</legend>
            <div class="auth-field">
              <label for="register-name">會員名稱</label>
              <input
                id="register-name"
                v-model="values.name"
                name="name"
                type="text"
                autocomplete="name"
                maxlength="20"
                required
                :aria-invalid="Boolean(errors.name)"
                :aria-describedby="
                  errors.name ? 'register-name-error' : undefined
                "
              />
              <p
                v-if="errors.name"
                id="register-name-error"
                class="auth-field__error"
              >
                {{ errors.name }}
              </p>
            </div>
            <div class="auth-field">
              <label for="register-email">電子郵件</label>
              <input
                id="register-email"
                v-model="values.email"
                name="email"
                type="email"
                autocomplete="email"
                inputmode="email"
                autocapitalize="none"
                :spellcheck="false"
                maxlength="254"
                placeholder="you@example.com"
                required
                :aria-invalid="Boolean(errors.email)"
                :aria-describedby="
                  errors.email ? 'register-email-error' : undefined
                "
              />
              <p
                v-if="errors.email"
                id="register-email-error"
                class="auth-field__error"
              >
                {{ errors.email }}
              </p>
            </div>
            <div class="auth-field">
              <label for="register-password">密碼</label>
              <div class="auth-field__password">
                <input
                  id="register-password"
                  v-model="values.password"
                  name="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  minlength="8"
                  maxlength="20"
                  required
                  :aria-invalid="Boolean(errors.password)"
                  :aria-describedby="
                    errors.password
                      ? 'register-password-help register-password-error'
                      : 'register-password-help'
                  "
                />
                <button
                  type="button"
                  :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'"
                  :aria-pressed="showPassword"
                  aria-controls="register-password register-confirmPassword"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" :size="19" aria-hidden="true" />
                  <Eye v-else :size="19" aria-hidden="true" />
                </button>
              </div>
              <p id="register-password-help" class="auth-field__help">
                8～20 個字元，包含大小寫英文字母與數字。
              </p>
              <p
                v-if="errors.password"
                id="register-password-error"
                class="auth-field__error"
              >
                {{ errors.password }}
              </p>
            </div>
            <div class="auth-field">
              <label for="register-confirmPassword">確認密碼</label>
              <input
                id="register-confirmPassword"
                v-model="values.confirmPassword"
                name="confirmPassword"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                maxlength="20"
                required
                :aria-invalid="Boolean(errors.confirmPassword)"
                :aria-describedby="
                  errors.confirmPassword
                    ? 'register-confirmPassword-error'
                    : undefined
                "
              />
              <p
                v-if="errors.confirmPassword"
                id="register-confirmPassword-error"
                class="auth-field__error"
              >
                {{ errors.confirmPassword }}
              </p>
            </div>
            <p v-if="auth.error" class="auth-alert" role="alert">
              {{ auth.error }}
            </p>
            <BaseButton type="submit" :loading="submitting">
              {{ submitting ? "建立帳號中…" : "建立帳號" }}
            </BaseButton>
            <ApiLoadingStatus v-if="submitting" label="註冊中…" />
          </fieldset>
        </form>
        <p class="auth-links">
          已經有帳號？ <RouterLink :to="loginTarget">前往登入</RouterLink>
        </p>
      </template>
    </section>
  </main>
</template>

<style scoped src="../styles/auth.css"></style>

<style scoped>
.auth-view.register-view--complete {
  max-width: 34rem;
  grid-template-columns: minmax(0, 1fr);
  padding-block: clamp(2rem, 6vw, 4.5rem);
}
.register-view--complete .auth-card {
  padding: clamp(1.5rem, 5vw, 3rem);
}
.register-success {
  justify-items: center;
  gap: 0;
  text-align: center;
}
.register-success__symbol {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4rem;
  margin-bottom: 1.5rem;
  border-radius: 50%;
  color: var(--color-success);
  background: color-mix(in srgb, var(--color-success) 8%, var(--color-surface));
}
.register-success h1 {
  font-size: clamp(1.75rem, 4vw, 2.25rem);
}
.register-success .register-success__description {
  margin: 0.75rem 0 1.75rem;
  color: var(--color-muted);
  font-size: 0.95rem;
  line-height: 1.8;
  text-wrap: pretty;
}
.register-success__account {
  width: 100%;
  margin: 0;
  border-block: 1px solid var(--color-border);
  padding-block: 1rem;
}
.register-success__account dt {
  color: var(--color-muted);
  font-size: 0.8rem;
}
.register-success__account dd {
  margin: 0.35rem 0 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.register-success__login {
  display: inline-flex;
  width: 100%;
  min-height: 3rem;
  align-items: center;
  justify-content: center;
  margin-top: 1.75rem;
  border-radius: var(--radius-sm);
  padding: 0.75rem 1rem;
  color: var(--color-surface);
  background: var(--color-ink);
  font-weight: 600;
  transition: background-color var(--transition);
}
.register-success__login:hover {
  background: var(--color-muted);
}
.register-success__login:active {
  background: var(--color-ink);
}
.register-success__browse {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  margin-top: 0.75rem;
  color: var(--color-muted);
  font-size: 0.9rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.register-success__browse:hover {
  color: var(--color-ink);
}
</style>
