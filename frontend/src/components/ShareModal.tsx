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
  describeShareAmount,
  getContactName,
  getShareAmount,
  getSharePresetPermissions,
  shareAmountOptions,
  type ShareDraftPrefill,
} from "../services/shareService";
import { formatDisplayDate, getPublicShareUrl } from "../utils/formHelpers";
import { buildShareMessage, describeWhatReceiverSees } from "../utils/shareMessage";
import { getComputedKundli } from "../utils/horoscope";
import { Illustration } from "./Illustration";
import { WhatsAppShareButton } from "./WhatsAppShareButton";
import { Modal } from "./Modal";
import { FormField } from "./FormField";
import { ContactSwitch, ExactSwitches } from "./ShareSwitches";
import { changeSharePermission } from "../utils/sharePermissions";
import { describeMatchCheck } from "../utils/matchCheck";

type ShareModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onShareCreated?: (share: ShareRecord) => void;
  source?: ShareSource;
  prefill?: ShareDraftPrefill | null;
  initialShareType?: ShareType;
};

/** One tap instead of typing. A typed name takes over. */
const quickRecipients = ["A family", "A relative", "A matchmaker"];

export function ShareModal({
  isOpen,
  onClose,
  onShareCreated,
  source = "direct_flow",
  prefill = null,
  initialShareType,
}: ShareModalProps) {
  const bioData = useAppSelector((state) => state.bioData);
  const language = useAppSelector((state) => state.onboarding.language);
  const photoCount = bioData.photos.items.length;
  const { isConfigured, user } = useAuth();
  const defaultExpiry = useMemo(() => getPresetExpiryDate(defaultShareType), []);
  const [recipient, setRecipient] = useState("");
  const [quickRecipient, setQuickRecipient] = useState(quickRecipients[0]);
  const [shareType, setShareType] = useState<ShareType>(defaultShareType);
  const [label, setLabel] = useState("");
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);
  const [permissions, setPermissions] = useState<SharePermissions>(() => ({ ...defaultSharePermissions }));
  const [error, setError] = useState("");
  const [createdShare, setCreatedShare] = useState<ShareRecord | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const contactName = getContactName(bioData.personalDetails.email);
  const amount = getShareAmount(permissions);
  const isOwnMix = !shareAmountOptions.some((option) => option.shareType === amount);
  const matchCheck = describeMatchCheck(permissions, bioData.horoscope, bioData.personalDetails.dob);

  const resolveCreateShareError = (error: unknown) => {
    if (!isConfigured) {
      return "Share links are unavailable until Supabase is configured.";
    }
    if (!user) {
      return "Sign in with your phone number to create share links.";
    }
    if (typeof error === "object" && error && "response" in error) {
      const response = (error as { response?: { data?: unknown } }).response;
      const data = response?.data;
      if (typeof data === "object" && data && "error" in data && typeof data.error === "string") {
        return data.error;
      }
      if (typeof data === "object" && data && "message" in data && typeof data.message === "string") {
        return data.message;
      }
    }
    return "Could not create share link right now. Please try again.";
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
      setCopyStatus("Copied");
      window.setTimeout(() => setCopyStatus(""), 1600);
      return;
    }

    setCopyStatus("Copy manually");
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
      setError("Share links are unavailable until Supabase is configured.");
      return;
    }
    if (!user) {
      setError("Sign in with your phone number to create share links.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const share = await createShareApi({
        recipient: recipient.trim() || quickRecipient,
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

  return (
    <Modal title={createdShare ? "Your link is ready" : "Share biodata"} isOpen={isOpen} onClose={handleClose}>
      {createdShare ? (
        <>
          <div className="modal-body">
            <Illustration
              className="share-created__picture"
              name="finished"
              alt="A mother hugs her daughter while the father dances with a plate of jalebis"
              sizes="210px"
            />
            <div className="share-created">
              <h3>Link for: {createdShare.label || createdShare.recipient}</h3>
              <p className="share-visibility">{describeWhatReceiverSees(createdShare.permissions, photoCount, bioData.horoscope, contactName)}</p>
              <WhatsAppShareButton link={getPublicShareUrl(createdShare.token)} />
              <div className="share-secondary-actions">
                {typeof navigator.share === "function" ? (
                  <button className="button button--secondary" type="button" onClick={shareAnotherWay}>
                    Share another way
                  </button>
                ) : null}
                <button className="button button--secondary" type="button" onClick={copyCreatedLink}>
                  {copyStatus || "Copy link"}
                </button>
              </div>
              <input readOnly value={getPublicShareUrl(createdShare.token)} aria-label="Created share link" />
              <p className="muted-text">The link works until {formatDisplayDate(createdShare.expiryDate)}.</p>
            </div>
          </div>
          <div className="modal-actions">
            <button className="button button--secondary" type="button" onClick={createAnotherShare}>
              Create another
            </button>
            <a className="button button--secondary" href={getPublicShareUrl(createdShare.token)}>
              Open link
            </a>
            <button className="button button--secondary" type="button" onClick={handleClose}>
              Done
            </button>
          </div>
        </>
      ) : photoCount > MAX_PHOTOS ? (
        <>
          <div className="modal-body">
            <p>
              You have {photoCount} photos, and families can now see all of them. Choose the {MAX_PHOTOS} to share before
              you create a link.
            </p>
          </div>
          <div className="modal-actions">
            <button className="button button--secondary" type="button" onClick={handleClose}>
              Cancel
            </button>
            <Link className="button button--primary" to="/biodata/photos">
              Choose photos
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="modal-body">
            <fieldset className="share-recipient">
              <legend>Who is it for?</legend>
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
                      {option}
                    </button>
                  );
                })}
              </div>
              <input
                name="share-recipient"
                aria-label="Or type a name"
                value={recipient}
                placeholder="Or type a name, e.g. Sharma family"
                onChange={(event) => setRecipient(event.target.value)}
              />
              <small>Only you see this. It helps you tell your links apart.</small>
            </fieldset>

            <p className="share-visibility">{describeWhatReceiverSees(permissions, photoCount, bioData.horoscope, contactName)}</p>
            {error ? <p className="field-error" role="alert">{error}</p> : null}
            {matchCheck ? <p className="share-match-note">{matchCheck}</p> : null}

            <details className="share-more">
              <summary>More options</summary>
              <div className="share-more__body">
                <fieldset className="share-amount">
                  <legend>How much should they see?</legend>
                  {shareAmountOptions.map((option) => (
                    <label
                      key={option.shareType}
                      className={amount === option.shareType ? "share-amount__option share-amount__option--active" : "share-amount__option"}
                    >
                      <input
                        type="radio"
                        name="share-amount"
                        checked={amount === option.shareType}
                        onChange={() => {
                          setShareType(option.shareType);
                          setPermissions((current) => ({
                            ...getSharePresetPermissions(option.shareType),
                            viewContact: current.viewContact
                          }));
                          setExpiryDate(getPresetExpiryDate(option.shareType));
                        }}
                      />
                      {describeShareAmount(option.shareType, permissions.viewContact, contactName)}
                    </label>
                  ))}
                  {isOwnMix ? <p className="field-helper">Now: {describeShareAmount(amount, false, contactName).toLowerCase()}, set below.</p> : null}
                  {getComputedKundli(bioData.horoscope) ? null : (
                    <p className="field-helper">
                      You have not made a kundli yet. Only the horoscope details you typed can be shared.
                    </p>
                  )}
                </fieldset>
                <ContactSwitch permissions={permissions} contactName={contactName} onChange={updatePermission} />
                <FormField
                  label="Link works until"
                  name="share-expiry"
                  type="date"
                  value={expiryDate}
                  required
                  onChange={setExpiryDate}
                />
                <ExactSwitches permissions={permissions} onChange={updatePermission} />
              </div>
            </details>
          </div>
          <div className="modal-actions modal-actions--sticky">
            <button className="button button--secondary" type="button" onClick={handleClose}>
              Cancel
            </button>
            <button className="button button--primary" type="button" disabled={isSubmitting} onClick={handleSubmit}>
              {isSubmitting ? "Creating..." : "Create link"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
