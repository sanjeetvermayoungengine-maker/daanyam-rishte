import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MAX_PHOTOS, type SharePermissions, type ShareRecord, type ShareSource, type ShareType } from "../store/bioDataSlice";
import { useAppSelector } from "../store/hooks";
import { track } from "../analytics/analytics";
import { useAuth } from "../auth/AuthContext";
import { createShareApi } from "../services/shareApi";
import {
  defaultSharePermissions,
  defaultShareType,
  getPresetExpiryDate,
  getContactName,
  getSharePresetPermissions,
  type ShareDraftPrefill,
} from "../services/shareService";
import { formatDisplayDate, getIncome, getPublicShareUrl } from "../utils/formHelpers";
import { buildShareMessage, describeWhatReceiverSees } from "../utils/shareMessage";
import { Illustration } from "./Illustration";
import { WhatsAppShareButton } from "./WhatsAppShareButton";
import { Modal } from "./Modal";
import { FormField } from "./FormField";
import { MessageModal } from "./MessageModal";
import { PdfModal } from "./PdfModal";
import { ShareAmountField } from "./ShareAmountField";
import { ContactSwitch, ExactSwitches } from "./ShareSwitches";
import { changeSharePermission } from "../utils/sharePermissions";
import { describeMatchCheck } from "../utils/matchCheck";
import type { TextKey } from "../i18n/text";
import { useText } from "../i18n/useText";

type ShareModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onShareCreated?: (share: ShareRecord) => void;
  source?: ShareSource;
  prefill?: ShareDraftPrefill | null;
  initialShareType?: ShareType;
};

/** One tap instead of typing. A typed name takes over. */
const quickRecipients = ["A family", "A relative", "A matchmaker"] satisfies TextKey[];

export function ShareModal({
  isOpen,
  onClose,
  onShareCreated,
  source = "direct_flow",
  prefill = null,
  initialShareType,
}: ShareModalProps) {
  const t = useText();
  const bioData = useAppSelector((state) => state.bioData);
  const language = useAppSelector((state) => state.onboarding.language);
  const photoCount = bioData.photos.items.length;
  const { isConfigured, user } = useAuth();
  const defaultExpiry = useMemo(() => getPresetExpiryDate(defaultShareType), []);
  const [recipient, setRecipient] = useState("");
  const [quickRecipient, setQuickRecipient] = useState<TextKey>(quickRecipients[0]);
  const [shareType, setShareType] = useState<ShareType>(defaultShareType);
  const [label, setLabel] = useState("");
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);
  const [permissions, setPermissions] = useState<SharePermissions>(() => ({ ...defaultSharePermissions }));
  const [error, setError] = useState("");
  const [createdShare, setCreatedShare] = useState<ShareRecord | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [isMessageOpen, setIsMessageOpen] = useState(false);
  const contactName = getContactName(bioData.personalDetails.email);
  const showsIncome = Boolean(getIncome(bioData.personalDetails));
  const matchCheck = describeMatchCheck(permissions, bioData.horoscope, bioData.personalDetails.dob, t);

  const resolveCreateShareError = (error: unknown) => {
    if (!isConfigured) {
      return t("Share links are not working right now. Please try again later.");
    }
    if (!user) {
      return t("Sign in with your phone number to create share links.");
    }
    // The server answers in English.
    if (t.language === "english" && typeof error === "object" && error && "response" in error) {
      const response = (error as { response?: { data?: unknown } }).response;
      const data = response?.data;
      if (typeof data === "object" && data && "error" in data && typeof data.error === "string") {
        return data.error;
      }
      if (typeof data === "object" && data && "message" in data && typeof data.message === "string") {
        return data.message;
      }
    }
    return t("Could not create share link right now. Please try again.");
  };

  const updatePermission = (id: keyof SharePermissions, checked: boolean) =>
    setPermissions((current) => changeSharePermission(current, id, checked));

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (prefill) {
      setRecipient(prefill.recipient);
      setShareType(prefill.shareType);
      setLabel(prefill.label);
      setExpiryDate(prefill.expiryDate);
      setPermissions({ ...prefill.permissions });
    } else if (initialShareType) {
      setShareType(initialShareType);
      setExpiryDate(getPresetExpiryDate(initialShareType));
      setPermissions(getSharePresetPermissions(initialShareType));
    }
    setError("");
    setCopyStatus("");
    setCreatedShare(null);
  }, [initialShareType, isOpen, prefill]);

  const resetForm = () => {
    setRecipient("");
    setQuickRecipient(quickRecipients[0]);
    setShareType(defaultShareType);
    setLabel("");
    setExpiryDate(getPresetExpiryDate(defaultShareType));
    setPermissions(getSharePresetPermissions(defaultShareType));
    setError("");
    setCopyStatus("");
  };

  const handleClose = () => {
    resetForm();
    setCreatedShare(null);
    onClose();
  };

  const copyCreatedLink = async () => {
    if (!createdShare) {
      return;
    }

    track("rishte_share_sent", { channel: "copy" });
    const link = getPublicShareUrl(createdShare.token);

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(link);
      setCopyStatus(t("Copied"));
      window.setTimeout(() => setCopyStatus(""), 1600);
      return;
    }

    setCopyStatus(t("Copy manually"));
  };

  const shareAnotherWay = async () => {
    if (!createdShare) {
      return;
    }
    try {
      await navigator.share({ text: buildShareMessage(getPublicShareUrl(createdShare.token), language) });
      track("rishte_share_sent", { channel: "native" });
    } catch {
      // The person closed the share sheet.
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }
    if (!isConfigured) {
      setError(t("Share links are not working right now. Please try again later."));
      return;
    }
    if (!user) {
      setError(t("Sign in with your phone number to create share links."));
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const share = await createShareApi({
        recipient: recipient.trim() || t(quickRecipient),
        shareType,
        label,
        source,
        expiryDate,
        permissions,
        bioData,
      });
      track("rishte_share_created", { share_type: share.shareType });
      setCreatedShare(share);
      onShareCreated?.(share);
      resetForm();
    } catch (error) {
      setError(resolveCreateShareError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const createAnotherShare = () => {
    resetForm();
    setCreatedShare(null);
  };

  // Closing it comes back to the new link.
  if (isOpen && isPdfOpen) {
    return <PdfModal onClose={() => setIsPdfOpen(false)} />;
  }
  if (isOpen && isMessageOpen && createdShare) {
    return (
      <MessageModal
        onClose={() => setIsMessageOpen(false)}
        share={{ url: getPublicShareUrl(createdShare.token), permissions: createdShare.permissions }}
      />
    );
  }

  return (
    <Modal title={createdShare ? t("Your link is ready") : t("Share biodata")} isOpen={isOpen} onClose={handleClose}>
      {createdShare ? (
        <>
          <div className="modal-body">
            <Illustration
              className="share-created__picture"
              name="finished"
              alt={t("A mother hugs her daughter while the father dances with a plate of jalebis")}
              sizes="210px"
            />
            <div className="share-created">
              <h3>{t("Link for: {name}", { name: createdShare.label || createdShare.recipient })}</h3>
              <p className="share-visibility">{describeWhatReceiverSees(createdShare.permissions, photoCount, bioData.horoscope, contactName, undefined, t, showsIncome)}</p>
              <WhatsAppShareButton link={getPublicShareUrl(createdShare.token)} />
              <button className="button button--secondary" type="button" onClick={() => setIsMessageOpen(true)}>
                {t("Send as a WhatsApp message")}
              </button>
              <div className="share-secondary-actions">
                {typeof navigator.share === "function" ? (
                  <button className="button button--secondary" type="button" onClick={shareAnotherWay}>
                    {t("Share another way")}
                  </button>
                ) : null}
                <button className="button button--secondary" type="button" onClick={copyCreatedLink}>
                  {copyStatus || t("Copy link")}
                </button>
                <button className="button button--secondary" type="button" onClick={() => setIsPdfOpen(true)}>
                  {t("Download PDF")}
                </button>
              </div>
              <input readOnly value={getPublicShareUrl(createdShare.token)} aria-label={t("Created share link")} />
              <p className="muted-text">{t("The link works until {date}.", { date: formatDisplayDate(createdShare.expiryDate, t) })}</p>
            </div>
          </div>
          <div className="modal-actions">
            <button className="button button--secondary" type="button" onClick={createAnotherShare}>
              {t("Create another")}
            </button>
            <a className="button button--secondary" href={getPublicShareUrl(createdShare.token)}>
              {t("Open link")}
            </a>
            <button className="button button--secondary" type="button" onClick={handleClose}>
              {t("Done")}
            </button>
          </div>
        </>
      ) : photoCount > MAX_PHOTOS ? (
        <>
          <div className="modal-body">
            <p>
              {t(
                "You have {count} photos, and families can now see all of them. Choose the {max} to share before you create a link.",
                { count: photoCount, max: MAX_PHOTOS }
              )}
            </p>
          </div>
          <div className="modal-actions">
            <button className="button button--secondary" type="button" onClick={handleClose}>
              {t("Cancel")}
            </button>
            <Link className="button button--primary" to="/biodata/photos">
              {t("Choose photos")}
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="modal-body">
            <fieldset className="share-recipient">
              <legend>{t("Who is it for?")}</legend>
              <div className="share-recipient__chips">
                {quickRecipients.map((option) => {
                  const isSelected = !recipient.trim() && quickRecipient === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isSelected}
                      className={isSelected ? "share-chip share-chip--active" : "share-chip"}
                      onClick={() => {
                        setQuickRecipient(option);
                        setRecipient("");
                      }}
                    >
                      {t(option)}
                    </button>
                  );
                })}
              </div>
              <input
                name="share-recipient"
                aria-label={t("Or type a name")}
                value={recipient}
                placeholder={t("Or type a name, e.g. Sharma family")}
                onChange={(event) => setRecipient(event.target.value)}
              />
              <small>{t("Only you see this. It helps you tell your links apart.")}</small>
            </fieldset>

            <p className="share-visibility">{describeWhatReceiverSees(permissions, photoCount, bioData.horoscope, contactName, undefined, t, showsIncome)}</p>
            {error ? <p className="field-error" role="alert">{error}</p> : null}
            {matchCheck ? <p className="share-match-note">{matchCheck}</p> : null}

            <details className="share-more">
              <summary>{t("More options")}</summary>
              <div className="share-more__body">
                <ShareAmountField
                  permissions={permissions}
                  horoscope={bioData.horoscope}
                  contactName={contactName}
                  onChange={(next, nextType) => {
                    setShareType(nextType);
                    setPermissions(next);
                    setExpiryDate(getPresetExpiryDate(nextType));
                  }}
                />
                <ContactSwitch permissions={permissions} contactName={contactName} onChange={updatePermission} />
                <FormField
                  label={t("Link works until")}
                  name="share-expiry"
                  type="date"
                  value={expiryDate}
                  required
                  onChange={setExpiryDate}
                />
                <ExactSwitches permissions={permissions} showsIncome={showsIncome} onChange={updatePermission} />
              </div>
            </details>
          </div>
          <div className="modal-actions modal-actions--sticky">
            <button className="button button--secondary" type="button" onClick={handleClose}>
              {t("Cancel")}
            </button>
            <button className="button button--primary" type="button" disabled={isSubmitting} onClick={handleSubmit}>
              {isSubmitting ? t("Creating...") : t("Create link")}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
