import type { Pinia } from "pinia";
import type { Router } from "vue-router";
import { useAuthStore } from "../stores/auth.ts";
import { getAuthRedirect } from "../utils/auth.ts";

export function registerAuthGuard(router: Router, pinia: Pinia) {
  router.beforeEach((to) => {
    const auth = useAuthStore(pinia);
    // 頁面先開啟，會員區塊自行顯示確認中或重試。
    if (
      !auth.initialized ||
      (to.name === "account" && auth.isAuthenticated) ||
      (to.meta.requiresAuth && !auth.user && auth.sessionError)
    ) {
      void auth.restoreSession();
    }
    if (to.meta.guestOnly && auth.isAuthenticated) {
      return getAuthRedirect(to.query.redirect);
    }
    // 前端守衛僅管理導覽；正式 API 必須自行驗證會員身分與資料存取權限。
  });
}
