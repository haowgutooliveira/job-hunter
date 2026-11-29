import type { ThemeTypes } from '@/types/themeTypes/ThemeType';

// Cores ajustadas para contraste WCAG AA (≥ 4.5:1 sobre branco); ver tests/unit/contrast.spec.ts.
const PurpleTheme: ThemeTypes = {
  name: 'PurpleTheme',
  dark: false,
  variables: {
    'border-color': '75, 70, 92',
    'carousel-control-size': 10
  },
  colors: {
    primary: '#213594',
    secondary: '#4D7A0A',
    info: '#1A5FB4',
    success: '#0B7A63',
    accent: '#FFAB91',
    warning: '#8A5A00',
    error: '#C4381B',
    muted: '#5a6a85',
    lightprimary: '#ECF2FF',
    lightsecondary: '#E8F7FF',
    lightsuccess: '#E6FFFA',
    lighterror: '#FDEDE8',
    lightwarning: '#FEF5E5',
    textPrimary: '#2A3547',
    textSecondary: '#2A3547',
    borderColor: '#e5eaef',
    inputBorder: '#000',
    containerBg: '#ffffff',
    hoverColor: '#f6f9fc',
    surface: '#fff',
    'on-surface-variant': '#5A6A85',
    grey100: '#F2F6FA',
    grey200: '#EAEFF4'
  }
};
export { PurpleTheme };
