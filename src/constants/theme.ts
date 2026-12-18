import { TextStyle } from 'react-native';
import { ThemeMode } from '@/types';

/**
 * Design tokens monokrom TaskMate AI (gaya Vercel Geist).
 * Sumber: design-reference/DESIGN.md, tailwind.config.js, dan layar HTML Stitch.
 * DILARANG menggunakan warna aksen, gradient, shadow, atau glow.
 */
export interface ColorPalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  onSecondary: string;
  textPrimary: string;
  textPure: string;
  textSecondary: string;
  textTertiary: string;
  overlay: string;
  priorityHighBorder: string;
  priorityMediumBorder: string;
  priorityLowBorder: string;
}

export const Palettes: Record<ThemeMode, ColorPalette> = {
  dark: {
    background: '#000000',
    surface: '#0A0A0A',
    surfaceElevated: '#111111',
    border: '#1F1F1F',
    borderStrong: '#333333',
    primary: '#FFFFFF',
    onPrimary: '#000000',
    secondary: '#000000',
    onSecondary: '#EDEDED',
    textPrimary: '#EDEDED',
    textPure: '#FFFFFF',
    textSecondary: '#A1A1A1',
    textTertiary: '#666666',
    overlay: 'rgba(0, 0, 0, 0.7)',
    priorityHighBorder: '#FFFFFF',
    priorityMediumBorder: '#888888',
    priorityLowBorder: '#333333',
  },
  light: {
    background: '#FFFFFF',
    surface: '#FAFAFA',
    surfaceElevated: '#F0F0F0',
    border: '#E5E5E5',
    borderStrong: '#D4D4D4',
    primary: '#000000',
    onPrimary: '#FFFFFF',
    secondary: '#FFFFFF',
    onSecondary: '#171717',
    textPrimary: '#171717',
    textPure: '#000000',
    textSecondary: '#525252',
    textTertiary: '#8A8A8A',
    overlay: 'rgba(0, 0, 0, 0.45)',
    priorityHighBorder: '#000000',
    priorityMediumBorder: '#737373',
    priorityLowBorder: '#D4D4D4',
  },
};

export const FontFamilies = {
  sansRegular: 'Geist_400Regular',
  sansMedium: 'Geist_500Medium',
  sansSemiBold: 'Geist_600SemiBold',
  monoRegular: 'GeistMono_400Regular',
  monoMedium: 'GeistMono_500Medium',
} as const;

export const Typography: Record<
  'headlineMd' | 'titleSm' | 'bodyMd' | 'bodyMdRelaxed' | 'bodySm' | 'labelMd' | 'monoSm' | 'monoXs',
  TextStyle
> = {
  headlineMd: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  titleSm: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  bodyMd: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 15,
    lineHeight: 23,
    letterSpacing: -0.075,
  },
  // Khusus mode Curhat dengan spasi baris lebih longgar (leading-7 = 28px)
  bodyMdRelaxed: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 15,
    lineHeight: 28,
    letterSpacing: -0.075,
  },
  bodySm: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  labelMd: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  monoSm: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.24,
  },
  monoXs: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.48,
  },
};

export const Spacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  gutterXl: 20,
  section: 24,
  pageMargin: 16,
} as const;

export const Radius = {
  none: 0,
  sm: 8,
  default: 10,
  md: 12,
  full: 9999,
} as const;

export const BorderWidth = {
  hairline: 1,
  tabIndicator: 2,
  priorityAccent: 3,
} as const;

export const Layout = {
  headerHeight: 56,
  minTouchTarget: 44,
  fabSize: 56,
  drawerMaxWidth: 320,
} as const;

export function getTheme(mode: ThemeMode): ColorPalette {
  return Palettes[mode];
}
