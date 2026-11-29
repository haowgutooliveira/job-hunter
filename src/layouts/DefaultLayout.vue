<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router';
import AppSidebar from '@/components/AppSidebar.vue';
import AppToolbar from '@/components/AppToolbar.vue';
const route = useRoute();
</script>

<template>
  <VApp class="app">
    <a class="skip-link" href="#conteudo-principal">Pular para o conteúdo</a>
    <!------Sidebar-------->
    <AppSidebar />
    <!------Header-------->
    <AppToolbar />
    <!------Page-------->
    <VMain id="conteudo-principal" tabindex="-1" class="app-main">
      <VContainer class="app-container">
        <div class="page-wrapper">
          <h3 class="page-title">{{ route.meta.title }}</h3>
          <RouterView />
        </div>
      </VContainer>
    </VMain>
  </VApp>
</template>

<style lang="scss">
.skip-link {
  position: absolute;
  inset-inline-start: 8px;
  inset-block-start: -48px;
  z-index: 2000;
  padding: 8px 16px;
  background: rgb(var(--v-theme-primary));
  color: #fff;
  &:focus {
    inset-block-start: 8px;
  }
}
.app-main {
  background-color: var(--v-theme-background, '#f6f6f6');
  .app-container {
    max-width: 1440px;
    .page-title {
      color: #3f434a;
      font-size: 28px;
      font-weight: 700;
      padding: 30px 0;
    }
  }
}
</style>
