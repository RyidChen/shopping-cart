const apiOrigin = "https://shopping-cart-api-w8yo.onrender.com";

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    if (pathname !== "/api" && !pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    // 保留原始方法、本文、Origin 和 Cookie。只轉送到固定的 API 網址。
    const upstream = new Request(apiOrigin + pathname + search, request);

    // 直接回傳後端回應，保留登入與登出的 Set-Cookie。
    return fetch(upstream, { redirect: "manual" });
  },
};
