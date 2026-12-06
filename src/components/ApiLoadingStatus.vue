<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { wakeHintDelay } from "../services/apiTiming";

defineProps<{ label: string }>();
const slow = ref(false);
// 元件只在請求進行中顯示。結束或離開頁面時清除計時器。
const timer = setTimeout(() => (slow.value = true), wakeHintDelay);
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <div class="api-loading-status" role="status">
    <span>{{ label }}</span>
    <div v-if="slow" class="api-loading-status__hint">
      <strong>服務可能正在從休眠中喚醒</strong>
      <span>第一次連線可能需要約 1 分鐘，請稍候。</span>
    </div>
  </div>
</template>

<style scoped>
.api-loading-status__hint {
  margin-top: 0.5rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  background: var(--color-sand);
  color: var(--color-ink);
}
.api-loading-status__hint span {
  display: block;
}
</style>
