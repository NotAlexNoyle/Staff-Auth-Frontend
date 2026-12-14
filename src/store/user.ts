import { createResource } from "solid-js";
import { api, LOGIN_URL } from "../lib/api";
import { type MeData, NeedToLoginError } from "../types/api";

const [user, { refetch, mutate }] = createResource<MeData>(() => api.me());

let rechecking = false;

// Checks the account again without blanking the panel; a 401 sends the browser to sign in
async function recheck() {
  if (rechecking || document.visibilityState !== "visible") return;
  rechecking = true;
  try {
    const me = await api.me();
    // Only a real change, so the panel is not redrawn (and focus lost) on every check
    if (JSON.stringify(me) !== JSON.stringify(user())) mutate(me);
  } catch (err) {
    if (err instanceof NeedToLoginError) window.location.href = LOGIN_URL;
  } finally {
    rechecking = false;
  }
}

export function useUser() {
  return { user, refetch, recheck };
}
