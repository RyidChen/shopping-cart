import { nextTick, readonly, ref } from "vue";
import {
  isNavigationFailure,
  NavigationFailureType,
  type RouteLocationNormalized,
  type Router,
} from "vue-router";

export function registerNavigationLoading(router: Router) {
  const loading = ref(false);
  let pending: RouteLocationNormalized | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shownAt = 0;

  // 在權限守衛與非同步頁面下載之前開始；快速切頁不顯示遮罩。
  router.beforeEach((to) => {
    pending = to;
    clearTimeout(timer);
    if (!loading.value) {
      timer = setTimeout(() => {
        shownAt = Date.now();
        loading.value = true;
      }, 150);
    }
  });

  async function finish(to: RouteLocationNormalized) {
    // 舊導覽取消時，不能結束較新的導覽。
    if (pending !== to) return;
    clearTimeout(timer);
    await nextTick();
    if (pending !== to) return;
    if (!loading.value) {
      pending = undefined;
      return;
    }
    // 只保留已顯示的動畫片刻，不延遲路由或資料請求。
    timer = setTimeout(
      () => {
        loading.value = false;
        pending = undefined;
      },
      Math.max(0, 300 - (Date.now() - shownAt)),
    );
  }

  router.afterEach((to, _from, failure) => {
    // 返回目前頁面會取消等待中的導覽，但不會再執行 beforeEach。
    const target = isNavigationFailure(
      failure,
      NavigationFailureType.duplicated,
    )
      ? pending
      : to;
    if (target) return finish(target);
  });
  router.onError((_error, to) => {
    void finish(to);
  });
  return readonly(loading);
}
