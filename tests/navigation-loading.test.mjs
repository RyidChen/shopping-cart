import assert from "node:assert/strict";
import { test } from "node:test";
import { createMemoryHistory, createRouter } from "vue-router";
import { registerNavigationLoading } from "../src/router/navigationLoading.ts";

const deferred = () => {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

async function setup(t) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ["/", "/slow", "/other", "/redirect", "/abort", "/error"].map(
      (path) => ({ path, component: { render: () => null } }),
    ),
  });
  const loading = registerNavigationLoading(router);
  await router.push("/");
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  return { router, loading };
}

test("快速導覽不閃爍，慢速導覽顯示後於完成時結束", async (t) => {
  const { router, loading } = await setup(t);
  await router.push("/other");
  t.mock.timers.tick(1000);
  assert.equal(loading.value, false);

  const gate = deferred();
  const entered = deferred();
  router.beforeEach(() => {
    entered.resolve();
    return gate.promise;
  });
  const navigation = router.push("/slow");
  await entered.promise;
  t.mock.timers.tick(200);
  assert.equal(loading.value, true);
  gate.resolve();
  await navigation;
  assert.equal(loading.value, true, "已顯示的動畫保留片刻以免閃爍");
  t.mock.timers.tick(1000);
  assert.equal(loading.value, false);
});

test("舊導覽取消或重複點擊不會提早隱藏新的慢速導覽", async (t) => {
  const { router, loading } = await setup(t);
  const first = deferred();
  const second = deferred();
  const firstEntered = deferred();
  const secondEntered = deferred();
  router.beforeEach((to) => {
    if (to.path === "/slow") {
      firstEntered.resolve();
      return first.promise;
    }
    if (to.path === "/other") {
      secondEntered.resolve();
      return second.promise;
    }
  });
  const one = router.push("/slow");
  await firstEntered.promise;
  t.mock.timers.tick(200);
  const two = router.push("/other");
  await secondEntered.promise;
  first.resolve();
  await one;
  t.mock.timers.tick(1000);
  assert.equal(loading.value, true, "舊導覽結束後，新導覽仍需顯示 loading");
  await router.push("/"); // 目前頁面的重複導覽，也會取消 pending navigation。
  t.mock.timers.tick(1000);
  assert.equal(
    loading.value,
    false,
    "回到目前頁面必須立即清除被取消的導覽，不等待舊守衛",
  );
  second.resolve();
  await two;
  t.mock.timers.tick(1000);
  assert.equal(loading.value, false);

  // 再開始一次慢速導覽，前一次清理計時器不能關掉它。
  const third = deferred();
  const thirdEntered = deferred();
  router.beforeEach(() => {
    thirdEntered.resolve();
    return third.promise;
  });
  const duplicate = router.push("/");
  const three = router.push("/slow");
  await duplicate;
  await thirdEntered.promise;
  t.mock.timers.tick(1000);
  assert.equal(loading.value, true);
  third.resolve();
  await three;
  t.mock.timers.tick(1000);
  assert.equal(loading.value, false);
});

test("重新導向、拒絕導覽與例外不會留下 loading", async (t) => {
  const { router, loading } = await setup(t);
  router.onError(() => {});
  let gate = deferred();
  let entered = deferred();
  router.beforeEach(async (to) => {
    if (["/redirect", "/abort", "/error"].includes(to.path)) {
      entered.resolve();
      await gate.promise;
    }
    if (to.path === "/redirect") return "/other";
    if (to.path === "/abort") return false;
    if (to.path === "/error") throw new Error("導覽測試錯誤");
  });
  const navigation = router.push("/redirect");
  await entered.promise;
  t.mock.timers.tick(200);
  assert.equal(loading.value, true);
  gate.resolve();
  await navigation;
  t.mock.timers.tick(1000);
  assert.equal(router.currentRoute.value.path, "/other");
  assert.equal(loading.value, false);
  gate = deferred();
  entered = deferred();
  const abort = router.push("/abort");
  await entered.promise;
  t.mock.timers.tick(200);
  assert.equal(loading.value, true);
  gate.resolve();
  await abort;
  t.mock.timers.tick(1000);
  assert.equal(loading.value, false);
  gate = deferred();
  entered = deferred();
  const error = assert.rejects(router.push("/error"), /導覽測試錯誤/);
  await entered.promise;
  t.mock.timers.tick(200);
  assert.equal(loading.value, true);
  gate.resolve();
  await error;
  t.mock.timers.tick(1000);
  assert.equal(loading.value, false);
});
