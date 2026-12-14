// The message /api/auth/google/callback stores while it hands the browser off to /home.
// Keep in sync with the 'msg' value in that route.
const SIGN_IN_HANDOFF_MESSAGE = 'Almost there! Preparing your dashboard...';
const MAX_AGE_MS = 30000;

export function isSignInHandoffActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem('auth_loading_state');
    if (!raw) return false;
    const { visible, msg, timestamp } = JSON.parse(raw);
    return Boolean(visible) && msg === SIGN_IN_HANDOFF_MESSAGE && Date.now() - timestamp < MAX_AGE_MS;
  } catch {
    return false;
  }
}