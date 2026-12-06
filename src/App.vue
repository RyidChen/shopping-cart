<template>
  <div class="app-shell" :inert="showAuthOverlay || navigationLoading">
    <a class="skip-link" href="#main-content">跳至主要內容</a>
    <AppHeader />
    <div
      id="main-content"
      class="app-shell__main"
      tabindex="-1"
      :aria-busy="navigationLoading"
    >
      <section
        v-if="route.meta.requiresAuth && !auth.user"
        class="container session-status"
      >
        <h1>{{ protectedPageTitle }}</h1>
        <ApiLoadingStatus v-if="auth.restoring" label="正在確認登入狀態…" />
        <template v-else-if="auth.sessionError">
          <p role="status">{{ auth.sessionError }}</p>
          <BaseButton @click="auth.restoreSession()"
            >重新確認登入狀態</BaseButton
          >
        </template>
        <template v-else>
          <p role="status">請重新登入以繼續。</p>
          <RouterLink
            :to="{ path: '/login', query: { redirect: route.fullPath } }"
          >
            前往登入
          </RouterLink>
        </template>
      </section>
      <RouterView v-else />
    </div>
    <AppFooter />
  </div>
  <!-- 會員操作與切頁共用遮罩；切頁僅顯示動畫，狀態名稱提供給輔助閱讀工具。 -->
  <Transition name="auth-loading">
    <div
      v-if="showAuthOverlay || navigationLoading"
      class="auth-loading"
      role="status"
      aria-live="polite"
      :aria-label="showAuthOverlay ? undefined : '頁面載入中'"
    >
      <span class="auth-loading__spinner" aria-hidden="true" />
      <ApiLoadingStatus v-if="showAuthOverlay" label="處理中，請稍候…" />
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import ApiLoadingStatus from "./components/ApiLoadingStatus.vue";
import BaseButton from "./components/BaseButton.vue";
import AppFooter from "./components/AppFooter.vue";
import AppHeader from "./components/AppHeader.vue";
import { useAuthStore } from "./stores/auth";
import { navigationLoading } from "./router";

const auth = useAuthStore();
const route = useRoute();
const showAuthOverlay = computed(() => auth.busy && !route.meta.guestOnly);
const protectedPageTitle = computed(() => {
  if (route.name === "order-history") return "訂單紀錄";
  if (route.name === "order-success") return "訂單明細";
  return "會員中心";
});
</script>

<style scoped>
.app-shell {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
.app-shell__main {
  width: 100%;
  flex: 1;
}
.session-status {
  padding-block: 2rem 4rem;
}
.skip-link {
  position: fixed;
  z-index: 20;
  top: 0.75rem;
  left: 0.75rem;
  transform: translateY(-200%);
  border-radius: var(--radius-sm);
  padding: 0.7rem 1rem;
  color: var(--color-surface);
  background: var(--color-ink);
  font-weight: 700;
}
.skip-link:focus {
  transform: translateY(0);
}
.auth-loading {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  background: rgb(247 245 240 / 88%);
  backdrop-filter: blur(4px);
}
.auth-loading p {
  margin: 0;
  font-weight: 600;
}
.auth-loading__spinner {
  width: 2.25rem;
  height: 2.25rem;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-ink);
  border-radius: 50%;
  animation: auth-spin 0.7s linear infinite;
}
.auth-loading-enter-active,
.auth-loading-leave-active {
  transition: opacity var(--transition);
}
.auth-loading-enter-from,
.auth-loading-leave-to {
  opacity: 0;
}
@keyframes auth-spin {
  to {
    transform: rotate(1turn);
  }
}
</style>
