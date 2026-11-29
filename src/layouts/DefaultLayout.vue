<script setup lang="ts">
import { RouterView } from 'vue-router';
import AppSidebar from '@/components/AppSidebar.vue';
import AppToolbar from '@/components/AppToolbar.vue';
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
          <!-- Cada página define o próprio h1 -->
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
    .page-wrapper {
      padding-top: 24px;
    }
  }
}
</style>
