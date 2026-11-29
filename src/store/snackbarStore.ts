import { defineStore } from 'pinia';

export interface SnackbarAction {
  label: string;
  handler: () => void;
}

export const useSnackbarStore = defineStore('snackbar', {
  state: () => ({
    color: 'error',
    message: '',
    showSnackbar: false,
    action: null as SnackbarAction | null
  }),
  actions: {
    showMessage(message: string, color = 'error', action: SnackbarAction | null = null) {
      this.color = color;
      this.message = message;
      this.action = action;
      this.showSnackbar = true;
    },
    runAction() {
      const a = this.action;
      this.showSnackbar = false;
      this.action = null;
      a?.handler();
    }
  }
});
