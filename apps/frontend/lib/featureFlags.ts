import { isFeatureEnabled } from '@fairpath/shared/config/featureFlags';

const ROOM_UI_V2_OVERRIDE_KEY = 'fairpath.roomUiV2';
const envRoomUiV2 = process.env.NEXT_PUBLIC_ROOM_UI_V2;

const defaultRoomUiV2Enabled =
  envRoomUiV2 === '1' ||
  envRoomUiV2?.toLowerCase() === 'true' ||
  isFeatureEnabled('ui.roomUiV2');

export function isRoomUiV2Enabled(): boolean {
  if (typeof window === 'undefined') {
    return defaultRoomUiV2Enabled;
  }

  try {
    const override = window.localStorage.getItem(ROOM_UI_V2_OVERRIDE_KEY);
    if (override === '1') {
      return true;
    }
    if (override === '0') {
      return false;
    }
  } catch {
    // ignore localStorage access errors
  }

  return defaultRoomUiV2Enabled;
}

export function setRoomUiV2Override(enabled: boolean | null): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (enabled === null) {
      window.localStorage.removeItem(ROOM_UI_V2_OVERRIDE_KEY);
    } else {
      window.localStorage.setItem(ROOM_UI_V2_OVERRIDE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // ignore storage update failures
  }
}
