import * as LocalAuthentication from 'expo-local-authentication';

/**
 * The screen lock, kept deliberately separate from the backup file.
 *
 * This only guards what is shown in the app on this device: it never encrypts
 * anything and never touches the exported file, which has its own password.
 * Everything here fails closed: any error, cancellation or missing hardware
 * leaves the screen locked.
 */
export type BiometricKind = 'face' | 'fingerprint' | 'none';

export interface BiometricCapability {
  available: boolean;
  kind: BiometricKind;
}

export async function biometricCapability(): Promise<BiometricCapability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return { available: false, kind: 'none' };
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) return { available: false, kind: 'none' };
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return { available: true, kind: 'face' };
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return { available: true, kind: 'fingerprint' };
    }
    return { available: true, kind: 'none' };
  } catch {
    return { available: false, kind: 'none' };
  }
}

/** True only on an explicit success; a cancel or an error keeps the lock on. */
export async function confirmScreenUnlock(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'افتح الذكريات والرسائل',
      cancelLabel: 'إلغاء',
      disableDeviceFallback: false,
    });
    return result.success === true;
  } catch {
    return false;
  }
}
