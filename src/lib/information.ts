/**
 * Konfigurasi informasi aplikasi & build APK untuk layar "Tentang Aplikasi".
 * Kamu dapat mengubah nilai variabel di bawah atau menambah item pada EXTRA_APP_INFO_ROWS.
 */
export interface AppInfoConfig {
  appName: string;
  tagline: string;
  description: string;
  developer: string;
  version: string;
  buildNumber: string;
  buildType: string;
  releaseDate?: string;
  platform: string;
  contactEmail: string;
  websiteUrl?: string;
  license: string;
}

export interface AppInfoRow {
  label: string;
  value: string;
  mono?: boolean;
}

export const APP_INFO: AppInfoConfig = {
  appName: 'FX Intelligence',
  tagline: 'Asisten AI pribadi & pengelola tugas',
  description:
    'FX Intelligence membantu merencanakan tugas, menyusun prioritas harian, dan berdiskusi secara fokus dalam satu asisten terpadu.',
  developer: 'FX Developer',
  version: '3.0.0',
  buildNumber: 'build.fxdev.18.1226.0210',
  buildType: 'Production APK',
  // releaseDate: 'Desember 2026',
  platform: 'Android / iOS / Web (Expo)',
  contactEmail: 'fxdevelopers12@gmail.com',
  license: 'fx-developer.vercel.app/license',
};

/**
 * Tambah baris informasi kustom di sini bila ingin menampilkan detail tambahan di layar Tentang Aplikasi.
 */
export const EXTRA_APP_INFO_ROWS: AppInfoRow[] = [
  // Contoh:
  // { label: 'Target SDK', value: 'Android 15 (API 35)', mono: true },
];

export function getAppInformationRows(): AppInfoRow[] {
  const baseRows: AppInfoRow[] = [
    { label: 'Nama Aplikasi', value: APP_INFO.appName },
    { label: 'Pengembang', value: APP_INFO.developer },
    { label: 'Versi Aplikasi', value: APP_INFO.version, mono: true },
    { label: 'Build Number', value: APP_INFO.buildNumber, mono: true },
    { label: 'Tipe Build', value: APP_INFO.buildType, mono: true },
    // { label: 'Tanggal Rilis', value: APP_INFO.releaseDate },
    { label: 'Platform', value: APP_INFO.platform },
    { label: 'Kontak', value: APP_INFO.contactEmail, mono: true },
    { label: 'Lisensi', value: APP_INFO.license },
  ];

  return [...baseRows, ...EXTRA_APP_INFO_ROWS];
}
