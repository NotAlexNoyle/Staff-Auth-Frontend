import { createAsync, useSearchParams } from "@solidjs/router";
import { createEffect } from "solid-js";
import Loader from "../components/Loader";
import { logoutApi } from "../lib/logout";
import { useI18n } from "../providers/I18nProvider";
import { AppError } from "../types/api";

// Hydra's logout UI: accepts the challenge at once, without asking, then follows Hydra's redirect
export default function LogoutPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  // A missing, invalid or used challenge throws, which shows the error page.
  const redirectUrl = createAsync(async () => {
    const logoutChallenge = params.logout_challenge;
    if (!logoutChallenge)
      throw new AppError("fatal", "logout.error.noChallenge", null);
    if (typeof logoutChallenge !== "string")
      throw new AppError("fatal", "logout.error.invalidChallenge", null);
    return await logoutApi.logout(logoutChallenge);
  });
  createEffect(() => {
    const url = redirectUrl();
    if (url) window.location.href = url;
  });

  return <Loader text={t("logout.loading")} fillScreen={true} />;
}
