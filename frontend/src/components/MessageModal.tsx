import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "../analytics/analytics";
import type { TextKey } from "../i18n/text";
import { useText } from "../i18n/useText";
import { getPdfContent } from "../pdf/pdfContent";
import { getContactName, getSharePresetPermissions } from "../services/shareService";
import type { SharePermissions, ShareType } from "../store/bioDataSlice";
import { useAppSelector } from "../store/hooks";
import { buildBiodataMessage } from "../utils/biodataMessage";
import { makePhotoFile } from "../utils/photoFile";
import { canSendTogether, canShareFile, downloadUrl, isInAppBrowser, isIos } from "../utils/saveFile";
import { getIncome } from "../utils/formHelpers";
import { describeWhatReceiverSees } from "../utils/shareMessage";
import { Modal } from "./Modal";
import { ShareAmountField } from "./ShareAmountField";
import { SwitchRow } from "./SharePermissionToggle";

type MessageModalProps = {
  onClose: () => void;
  /** The link this family just made, if any. */
  share?: { url: string; permissions: SharePermissions };
};

/** A message has no short horoscope: its text would be almost the same as the biodata's. */
const messageAmounts: Array<{ shareType: ShareType; label: TextKey }> = [
  { shareType: "family", label: "Biodata" },
  { shareType: "horoscope_only", label: "Only the kundli" }
];

type Photo = { file: File; url: string };

/**
 * Mounted only while it is open, so every message starts without phone numbers
 * and without the link. The text goes from here to the phone's share sheet or
 * clipboard, never into a web address such as wa.me/?text=.
 */
export function MessageModal({ onClose, share }: MessageModalProps) {
  const t = useText();
  const bioData = useAppSelector((state) => state.bioData);
  const [permissions, setPermissions] = useState(() => getSharePresetPermissions("family"));
  const [hasAddress, setHasAddress] = useState(false);
  const [hasLink, setHasLink] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoState, setPhotoState] = useState<"none" | "loading" | "ready" | "failed">("none");
  const [status, setStatus] = useState("");
  const textBox = useRef<HTMLDivElement>(null);

  // A message is passed on freely, so the phone and the home address are two choices here.
  const content = useMemo(() => {
    const { personalDetails: person } = bioData;
    const contact = {
      ...(permissions.viewContact ? {} : { phone: "", secondPhone: "", email: "" }),
      ...(hasAddress ? {} : { address: "" })
    };
    return getPdfContent(
      { ...bioData, personalDetails: { ...person, ...contact } },
      { ...permissions, viewContact: permissions.viewContact || hasAddress }
    );
  }, [bioData, permissions, hasAddress]);
  const text = buildBiodataMessage(content, hasLink ? share?.url : undefined);
  const { photoUrl } = content;

  // Made before the tap: a phone opens its share sheet only straight after one.
  useEffect(() => {
    setPhoto(null);
    setPhotoState(photoUrl ? "loading" : "none");
    if (!photoUrl) return;
    let isCurrent = true;
    let url = "";
    makePhotoFile(photoUrl).then(
      (file) => {
        if (!isCurrent) return;
        url = URL.createObjectURL(file);
        setPhoto({ file, url });
        setPhotoState("ready");
      },
      () => {
        if (isCurrent) setPhotoState("failed");
      }
    );
    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoUrl]);

  const canSendText = typeof navigator.share === "function";
  const canSendPhoto = photo !== null && canShareFile(photo.file);
  const isTogether = photo !== null && text !== null && canSendTogether(photo.file, text);

  const send = async (data: ShareData, method?: "photo_and_text" | "text") => {
    try {
      await navigator.share(data);
      if (method) track("rishte_text_shared", { method });
    } catch {
      // The person closed the share sheet.
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(t("Text copied. Paste it in WhatsApp."));
      track("rishte_text_shared", { method: "copy" });
    } catch {
      if (textBox.current) window.getSelection()?.selectAllChildren(textBox.current);
      setStatus(t("The text is selected. Press and hold it to copy."));
    }
  };

  const savePhoto = ({ file, url }: Photo) => {
    // Apps ignore downloads, and on iPhone a download goes to Files. The share sheet can save it to Photos.
    if ((isIos() || isInAppBrowser()) && canShareFile(file)) void send({ files: [file] });
    else if (isInAppBrowser()) setStatus(t("Press and hold the photo to save it."));
    else downloadUrl(url, file.name);
  };

  return (
    <Modal title={t("Send as a WhatsApp message")} isOpen onClose={onClose}>
      <div className="modal-body">
        <p>
          <strong>{t("A message can be forwarded and can’t be taken back. A link can.")}</strong>
        </p>
        <ShareAmountField
          permissions={permissions}
          horoscope={bioData.horoscope}
          contactName="phone number"
          choices={messageAmounts}
          onChange={(next) => {
            setPermissions(next);
            setStatus("");
          }}
        />

        {photo ? <img className="message-photo" src={photo.url} alt={t("The photo that goes with the message")} /> : null}
        {photoState === "loading" ? <p className="field-helper">{t("Getting the photo ready...")}</p> : null}
        {photoState === "failed" ? (
          <p className="field-error" role="alert">{t("The photo could not be made ready. You can still send the text.")}</p>
        ) : null}

        <SwitchRow
          label={t("Add phone number")}
          description={t("Off each time. Anyone it is forwarded to can call you.")}
          checked={permissions.viewContact}
          onChange={(viewContact) => {
            setPermissions((current) => ({ ...current, viewContact }));
            setStatus("");
          }}
        />
        {bioData.personalDetails.address?.trim() ? (
          <SwitchRow
            label={t("Add residential address")}
            description={t("Off each time. Anyone it is forwarded to can see where you live.")}
            checked={hasAddress}
            onChange={(checked) => {
              setHasAddress(checked);
              setStatus("");
            }}
          />
        ) : null}

        {text ? (
          <>
            <div className="message-text" lang={content.language === "hindi" ? "hi" : "en"} ref={textBox}>{text}</div>
            <div className="share-secondary-actions">
              <button className="button button--secondary" type="button" onClick={() => void copy(text)}>
                {t("Copy text")}
              </button>
              {photo ? (
                <button className="button button--secondary" type="button" onClick={() => savePhoto(photo)}>
                  {t("Save photo")}
                </button>
              ) : null}
            </div>
            {status ? <p className="message-status" role="status">{status}</p> : null}
          </>
        ) : (
          <p className="field-error" role="alert">
            {t("There is nothing to send yet. Add your details first, or choose to show more.")}
          </p>
        )}
        {share ? (
          <>
            <SwitchRow
              label={t("Add my private link")}
              description={t("Anyone it is forwarded to can open the link, until you end it.")}
              checked={hasLink}
              onChange={(checked) => {
                setHasLink(checked);
                setStatus("");
              }}
            />
            {hasLink ? (
              <p className="share-visibility">
                {t("On the link:")}{" "}
                {describeWhatReceiverSees(
                  share.permissions,
                  bioData.photos.items.length,
                  bioData.horoscope,
                  getContactName(bioData.personalDetails),
                  undefined,
                  t,
                  Boolean(getIncome(bioData.personalDetails))
                )}
              </p>
            ) : null}
          </>
        ) : (
          <p className="field-helper">{t("To add your private link, tap Share and create one first.")}</p>
        )}
      </div>

      {text && canSendText && photoState !== "loading" ? (
        <div className="modal-actions modal-actions--sticky">
          {isTogether && photo ? (
            <button className="button button--primary" type="button" onClick={() => void send({ files: [photo.file], text }, "photo_and_text")}>
              {t("Send photo and text")}
            </button>
          ) : (
            <>
              {canSendPhoto && photo ? (
                <button className="button button--primary" type="button" onClick={() => void send({ files: [photo.file] })}>
                  {t("1. Send the photo")}
                </button>
              ) : null}
              <button className="button button--primary" type="button" onClick={() => void send({ text }, "text")}>
                {canSendPhoto ? t("2. Send the text") : t("Send the text")}
              </button>
            </>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
