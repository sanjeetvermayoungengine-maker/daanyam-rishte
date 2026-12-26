import { track } from "../analytics/analytics";
import { useAppSelector } from "../store/hooks";
import { buildShareMessage, getWhatsAppUrl } from "../utils/shareMessage";
import { useText } from "../i18n/useText";

/** A real link, not window.open, so phones hand it straight to WhatsApp. */
export function WhatsAppShareButton({ link }: { link: string }) {
  const t = useText();
  const language = useAppSelector((state) => state.onboarding.language);

  return (
    <a
      className="button button--whatsapp"
      href={getWhatsAppUrl(buildShareMessage(link, language))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("rishte_share_sent", { channel: "whatsapp" })}
    >
      {t("Share on WhatsApp")}
    </a>
  );
}
