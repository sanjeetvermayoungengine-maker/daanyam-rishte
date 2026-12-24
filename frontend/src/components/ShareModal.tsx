import { useEffect, useMemo, useState } from "react";
import type { SharePermissions, ShareRecord, ShareSource, ShareType } from "../store/bioDataSlice";
import { useAppSelector } from "../store/hooks";
import { track } from "../analytics/analytics";
import { useAuth } from "../auth/AuthContext";
import { createShareApi } from "../services/shareApi";
import {
  defaultSharePermissions,
  defaultShareType,
  getPresetExpiryDate,
  getSharePresetDefinition,
  getSharePresetPermissions,
  listSharePresetDefinitions,
  type ShareDraftPrefill,
} from "../services/shareService";
import { formatDisplayDate, getPublicShareUrl } from "../utils/formHelpers";
import { buildShareMessage, describeWhatReceiverSees } from "../utils/shareMessage";
import { getComputedKundli } from "../utils/horoscope";
import { Illustration } from "./Illustration";
import { WhatsAppShareButton } from "./WhatsAppShareButton";
import { Modal } from "./Modal";
import { FormField } from "./FormField";
import { SharePermissionToggle } from "./SharePermissionToggle";
import { describeHoroscopeSharing, normalizeSharePermissions } from "../utils/sharePermissions";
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

const permissionCopy = [
  {
    id: "viewBasic" as const,
    label: "Basic details",
    description: "Name, profession, education, family summary"
  },
  {
    id: "viewPhotos" as const,
    label: "Photos",
    description: "Profile and gallery photos"
  },
  {
    id: "viewContact" as const,
    label: "Contact",
    description: "Phone number and email"
  }
];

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
  const hasPhotos = bioData.photos.items.length > 0;
  const { isConfigured, user } = useAuth();
  const presetDefinitions = useMemo(() => listSharePresetDefinitions(), []);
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

  const updatePermission = (id: keyof SharePermissions, checked: boolean) => {
    setPermissions((current) => {
      const next = { ...current, [id]: checked };

      if (id === "viewHoroscopeSummary" && !checked) {
        next.viewHoroscopeBirthDetails = false;
        next.viewHoroscopeDasha = false;
        next.viewDetailedKundli = false;
      }

      if ((id === "viewHoroscopeBirthDetails" || id === "viewHoroscopeDasha") && checked) {
        next.viewHoroscopeSummary = true;
      }

      if (id === "viewDetailedKundli") {
        if (checked) {
          next.viewHoroscopeSummary = true;
          next.viewHoroscopeBirthDetails = true;
          next.viewHoroscopeDasha = true;
        }
      }

      return normalizeSharePermissions(next);
    });
  };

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
              <p className="share-visibility">{describeWhatReceiverSees(createdShare.permissions, hasPhotos, bioData.horoscope)}</p>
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

            <p className="share-visibility">{describeWhatReceiverSees(permissions, hasPhotos, bioData.horoscope)}</p>
            {error ? <p className="field-error" role="alert">{error}</p> : null}
            {matchCheck ? <p className="share-match-note">{matchCheck}</p> : null}

            <details className="share-more">
              <summary>More options</summary>
              <div className="share-more__body">
                <div className="share-preset-grid">
                  {presetDefinitions.map((preset) => (
                    <button
                      key={preset.shareType}
                      className={shareType === preset.shareType ? "share-preset-card share-preset-card--active" : "share-preset-card"}
                      type="button"
                      onClick={() => {
                        setShareType(preset.shareType);
                        setPermissions(preset.permissions);
                        setExpiryDate(getPresetExpiryDate(preset.shareType));
                      }}
                    >
                      <strong>{preset.label}</strong>
                      <span>{preset.description}</span>
                      <small>{preset.recommendedFor}</small>
                    </button>
                  ))}
                </div>
                <FormField
                  label="Label"
                  name="share-label"
                  value={label}
                  placeholder="Optional internal label"
                  helperText="Helpful for your own tracking. The recipient still sees the shared biodata."
                  onChange={setLabel}
                />
                <FormField
                  label="Expiry date"
                  name="share-expiry"
                  type="date"
                  value={expiryDate}
                  required
                  onChange={setExpiryDate}
                />
                <p className="field-helper">
                  Permissions start from the selected preset and can be adjusted below. Recommended duration:
                  {" "}{getSharePresetDefinition(shareType).defaultExpiryDays} days.
                </p>

                <div className="permission-list">
                  <div className="permission-toggle permission-toggle--stacked">
                    <span className="permission-toggle__copy">
                      <strong>Horoscope visibility</strong>
                      <small>
                        {getComputedKundli(bioData.horoscope)
                          ? describeHoroscopeSharing(permissions)
                          : "You have not made a kundli yet. Only the horoscope details you typed can be shared."}
                      </small>
                    </span>
                  </div>
                  <SharePermissionToggle
                    id="viewHoroscopeSummary"
                    label="Horoscope summary"
                    description="Show rashi, nakshatra, gotra, and Mars dosha."
                    checked={permissions.viewHoroscopeSummary}
                    onChange={updatePermission}
                  />
                  <SharePermissionToggle
                    id="viewHoroscopeBirthDetails"
                    label="Birth details"
                    description="Reveal kundli birth date, time, and birthplace."
                    checked={permissions.viewHoroscopeBirthDetails}
                    disabled={!permissions.viewHoroscopeSummary || permissions.viewDetailedKundli}
                    onChange={updatePermission}
                  />
                  <SharePermissionToggle
                    id="viewHoroscopeDasha"
                    label="Dasha summary"
                    description="Show the dasha without the full kundli."
                    checked={permissions.viewHoroscopeDasha}
                    disabled={!permissions.viewHoroscopeSummary || permissions.viewDetailedKundli}
                    onChange={updatePermission}
                  />
                  <SharePermissionToggle
                    id="viewDetailedKundli"
                    label="Full kundli"
                    description="Show the whole kundli, with lagna, pada and dasha."
                    checked={permissions.viewDetailedKundli}
                    onChange={updatePermission}
                  />
                  {permissionCopy.map((permission) => (
                    <SharePermissionToggle
                      key={permission.id}
                      {...permission}
                      checked={permissions[permission.id]}
                      onChange={updatePermission}
                    />
                  ))}
                </div>
              </div>
            </details>
          </div>
          <div className="modal-actions">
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
