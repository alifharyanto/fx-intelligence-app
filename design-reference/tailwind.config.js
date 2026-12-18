/** @type {import('tailwindcss').Config} */
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'background': '#000000',
        'surface': '#0A0A0A',
        'surface-elevated': '#111111',
        'border': '#1F1F1F',
        'border-strong': '#333333',
        'primary': '#FFFFFF',
        'on-primary': '#000000',
        'secondary': '#000000',
        'on-secondary': '#EDEDED',
        'on-surface': '#EDEDED',
        'on-surface-pure': '#FFFFFF',
        'text-secondary': '#A1A1A1',
        'text-tertiary': '#666666',
      },
      borderRadius: {
        'sm': '8px',
        'DEFAULT': '10px',
        'md': '12px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '20px',
        'section': '24px',
        'page-margin': '16px',
      },
      fontFamily: {
        'headline': ['"Geist"', 'sans-serif'],
        'title': ['"Geist"', 'sans-serif'],
        'body': ['"Geist"', 'sans-serif'],
        'label': ['"Geist"', 'sans-serif'],
        'mono': ['"Geist Mono"', 'monospace'],
      },
      fontSize: {
        'headline-md': ['20px', { lineHeight: '28px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'title-sm': ['15px', { lineHeight: '20px', letterSpacing: '-0.01em', fontWeight: '500' }],
        'body-md': ['15px', { lineHeight: '23px', letterSpacing: '-0.005em', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '21px', letterSpacing: '0px', fontWeight: '400' }],
        'label-md': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' }],
        'mono-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '400' }],
        'mono-xs': ['12px', { lineHeight: '16px', letterSpacing: '0.04em', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '100ms',
        'surface-enter': '150ms',
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
};
if (typeof module !== 'undefined') module.exports = globalThis.tailwind.config;
