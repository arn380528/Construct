import { Platform } from 'react-native';

/**
 * Returns the base URL for the backend API routes.
 * Automatically adapts 'localhost' to '10.0.2.2' when running inside Android emulators.
 */
export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_SITE_URL?.trim();

  if (envUrl) {
    if (Platform.OS === 'android' && envUrl.includes('localhost')) {
      return envUrl.replace('localhost', '10.0.2.2');
    }
    return envUrl;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}
