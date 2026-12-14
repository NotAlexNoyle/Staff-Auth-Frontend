import { createAsync, useSearchParams } from "@solidjs/router";
import {
  createEffect,
  createSignal,
  For,
  Show,
  Suspense,
  untrack,
} from "solid-js";
import Loader from "../components/Loader";
import type { TranslationKey } from "../contexts/I18nContext";
import { consentApi } from "../lib/consent";
import { useI18n } from "../providers/I18nProvider";
import { AppError } from "../types/api";
import { getConsentData } from "./consent.data";

const scopeMap = new Map<string, TranslationKey>([
  ["email", "consent.scopes.emailRead"],
  ["profile", "consent.scopes.profileRead"],
  ["roles", "consent.scopes.rolesRead"],
]);

export default function ConsentPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const consentData = createAsync(() =>
    getConsentData(params.consent_challenge),
  );
  const [sending, setSending] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [fatalError, setFatalError] = createSignal<Error | null>(null);
  // Fatal errors go to the error page
  createEffect(() => {
    const err = fatalError();
    if (err) throw err;
  });

  createEffect(() => {
    const data = consentData();
    if (!data) return;
    if (data.skip) {
      // Untracked, so a failed answer does not run this again and send another
      untrack(() => consent(true, params.consent_challenge as string));
    }
  });

  async function consent(consent: boolean, consentChallenge: string) {
    // One answer per challenge: a second one would find it used and fail the sign-in
    if (sending()) return;
    setSending(true);
    setError(null);
    let redirectUrl: string;
    try {
      redirectUrl = await consentApi.consent(consent, consentChallenge);
    } catch (err) {
      setSending(false);
      // Retryable errors are shown with the buttons; without buttons (skip), on the error page
      if (
        err instanceof AppError &&
        err.kind === "local" &&
        !consentData()?.skip
      )
        setError(t(err.message));
      else setFatalError(err as Error);
      return;
    }
    window.location.href = redirectUrl;
  }

  return (
    <Suspense
      fallback={<Loader text={t("consent.loading")} fillScreen={true} />}
    >
      <Show when={!consentData()?.skip}>
        <div class="flex min-h-screen items-center justify-center">
          <div class="card bg-base-200 border-2 border-base-300 w-full max-w-md shrink-0 shadow-2xl">
            <div class="card-body">
              <img src="/logo.webp" alt="TrueOG"></img>
              <div class="flex flex-col items-center gap-4">
                <h1 class="text-2xl font-bold">{t("consent.title")}</h1>

                <h2 class="text-lg">
                  {t("consent.clientWouldLikeTo", {
                    client: consentData()?.clientName ?? "",
                  })}
                </h2>
                <ul class="list-disc">
                  <For each={consentData()?.scopes}>
                    {(scope) => (
                      <li>
                        {t(scopeMap.get("") ?? "consent.scopes.default", {
                          scope,
                        })}
                      </li>
                    )}
                  </For>
                </ul>
                <div class="w-full py-2 flex flex-col gap-2">
                  <Show when={error()}>
                    <p class="text-error">{error()}</p>
                  </Show>
                  <button
                    type="button"
                    disabled={sending()}
                    onClick={() =>
                      consent(true, params.consent_challenge as string)
                    }
                    class="btn btn-success"
                  >
                    {t("consent.allow")}
                  </button>
                  <button
                    type="button"
                    disabled={sending()}
                    onClick={() =>
                      consent(false, params.consent_challenge as string)
                    }
                    class="btn btn-error"
                  >
                    {t("consent.deny")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Show>
    </Suspense>
  );
}
