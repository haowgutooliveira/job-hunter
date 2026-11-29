<script setup lang="ts">
import Logo from '@/components/Logo.vue';
import { useDrawer } from '@/composables/useDrawer';
import { navigationGroups } from '@/config/navigation';

const { state: drawerState, toggle: toggleDrawer, isExpanded } = useDrawer();
</script>

<template>
  <VNavigationDrawer :rail-width="drawerState.railWidth" :rail="drawerState.rail" :border="true" :elevation="1">
    <VToolbar class="px-3" color="transparent">
      <Logo :height="26" />
      <VToolbarTitle>JobHunter</VToolbarTitle>
    </VToolbar>
    <nav class="app-drawer__inner" aria-label="Navegação principal">
      <VList color="primary" class="menu-list" nav :slim="true">
        <template v-for="group in navigationGroups" :key="group.title">
          <VListSubheader v-if="isExpanded">{{ group.title }}</VListSubheader>
          <VListItem
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            :prepend-icon="item.icon"
            :title="item.title"
            :aria-label="item.title"
            exact
          />
        </template>
      </VList>
    </nav>
    <VBtn
      class="btn-collapse"
      rounded="lg"
      color="white"
      size="x-small"
      :icon="drawerState.icon"
      :aria-label="isExpanded ? 'Recolher menu' : 'Expandir menu'"
      @click="toggleDrawer"
      :style="{ left: `${drawerState.railWidth - 12}px` }"
    />
  </VNavigationDrawer>
</template>

<style lang="scss">
.btn-collapse {
  position: absolute;
  inset-block-start: 50%;
  transform: translateY(-50%);
}
.menu-list {
  .v-list-subheader__text {
    text-transform: uppercase;
  }
  .v-list-item__prepend > .v-icon {
    margin-inline-end: 16px;
  }
  .v-list-item-title {
    text-transform: capitalize;
  }
}
</style>
