import { useEffect, useRef, useState } from "react";
import { track } from "../analytics/analytics";
import { getPdfContent, getPdfFileName, findUnprintableLetters, isPdfEmpty } from "../pdf/pdfContent";
import { getContactName, getSharePresetPermissions } from "../services/shareService";
import { useAppSelector } from "../store/hooks";
import { canShareFile, downloadUrl, getOpenInBrowserUrl, getSaveWay } from "../utils/saveFile";
import { getIncome } from "../utils/formHelpers";
import { describeWhatReceiverSees } from "../utils/shareMessage";
import { changeSharePermission } from "../utils/sharePermissions";
import { Modal } from "./Modal";
import { ShareAmountField } from "./ShareAmountField";
import { ContactSwitch } from "./ShareSwitches";
import { useText } from "../i18n/useText";

const PDF_TYPE = "application/pdf";
const APP_PATH = "/preview";

type PdfModalProps = { onClose: () => void };

/** Mounted only while it is open, so every PDF starts with phone and email off. */
export function PdfModal({ onClose }: PdfModalProps) {
  const t = useText();
  const bioData = useAppSelector((state) => state.bioData);
  const [permissions, setPermissions] = useState(() => getSharePresetPermissions("family"));
  const [saveWay] = useState(() => getSaveWay(PDF_TYPE));
  const [isMaking, setIsMaking] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState<{ file: File; url: string } | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const isOpen = useRef(true);
  const isCounted = useRef(false);
  const contactName = getContactName(bioData.personalDetails.email);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  useEffect(() => (ready ? () => URL.revokeObjectURL(ready.url) : undefined), [ready]);

  const countOnce = () => {
    if (isCounted.current) return;
    isCounted.current = true;
    track("rishte_pdf_downloaded", { template: bioData.template });
  };

  const save = (pdf: { file: File; url: string }) => {
    downloadUrl(pdf.url, pdf.file.name);
    countOnce();
  };

  const make = async () => {
    const content = getPdfContent(bioData, permissions);
    if (isPdfEmpty(content)) {
      setError(t("There is nothing to put in this PDF yet. Add your details first, or choose to show more."));
      return;
    }
    const unprintable = findUnprintableLetters(content);
    if (unprintable.length) {
      setError(
        t(
          "The PDF cannot print these letters: {letters} Write that part in English, Hindi, Marathi or Tamil, or share a link instead.",
          { letters: unprintable.slice(0, 8).join(" ") }
        )
      );
      return;
    }

    setIsMaking(true);
    setError("");
    try {
      const { makePdf } = await import("../pdf/makePdf");
      const blob = await makePdf(content);
      if (!isOpen.current) return;
      if (!blob) {
        setError(t("Your biodata is too long for one page. Shorten the longest answers, or share a link instead."));
        return;
      }
      const file = new File([blob], getPdfFileName(content), { type: PDF_TYPE });
      const pdf = { file, url: URL.createObjectURL(file) };
      isCounted.current = false;
      setReady(pdf);
      if (saveWay === "download") save(pdf);
    } catch {
      if (isOpen.current) setError(t("Could not make the PDF. Check your internet and try again."));
    } finally {
      if (isOpen.current) setIsMaking(false);
    }
  };

  const send = async (file: File) => {
    try {
      await navigator.share({ files: [file] });
      countOnce();
    } catch {
      // The person closed the share sheet.
    }
  };

  if (saveWay === "open_browser") {
    const address = new URL(APP_PATH, window.location.origin).href;
    return (
      <Modal title={t("Open in your browser")} isOpen onClose={onClose}>
        <div className="modal-body">
          <p>
            {t(
              "A PDF cannot be saved from inside this app. Open Rishte in your phone’s own browser and sign in there. Your saved biodata will be waiting."
            )}
          </p>
          <p className="field-helper">{t("If the button does nothing, copy the address and paste it in Chrome or Safari.")}</p>
          <input readOnly value={address} aria-label={t("Address of this page")} onFocus={(event) => event.target.select()} />
        </div>
        <div className="modal-actions">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(address).then(() => setIsCopied(true), () => undefined);
            }}
          >
            {isCopied ? t("Copied") : t("Copy address")}
          </button>
          <a className="button button--primary" href={getOpenInBrowserUrl(APP_PATH)}>
            {t("Open in browser")}
          </a>
        </div>
      </Modal>
    );
  }

  if (ready) {
    const canSend = canShareFile(ready.file);
    return (
      <Modal title={t("Your PDF is ready")} isOpen onClose={onClose}>
        <div className="modal-body">
          <p role="status">
            {saveWay === "download" ? (
              <>
                <strong>{ready.file.name}</strong> {t("is in your downloads. If you do not see it, tap Save again.")}
              </>
            ) : (
              t("Send it to a family, or save it to your phone.")
            )}
          </p>
        </div>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={() => setReady(null)}>
            {t("Change what it shows")}
          </button>
          {saveWay === "download" ? (
            <button className={canSend ? "button button--secondary" : "button button--primary"} type="button" onClick={() => save(ready)}>
              {t("Save again")}
            </button>
          ) : null}
          {canSend ? (
            <button className="button button--primary" type="button" onClick={() => void send(ready.file)}>
              {saveWay === "download" ? t("Send the PDF") : t("Send or save the PDF")}
            </button>
          ) : null}
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={t("Download PDF")} isOpen onClose={onClose}>
      <div className="modal-body">
        <p>
          <strong>{t("A PDF can be forwarded and can’t be taken back. A link can.")}</strong>
        </p>
        <ShareAmountField
          permissions={permissions}
          horoscope={bioData.horoscope}
          contactName={contactName}
          onChange={(next) => {
            setPermissions(next);
            setError("");
          }}
        />
        <ContactSwitch
          permissions={permissions}
          contactName={contactName}
          onChange={(id, checked) => setPermissions((current) => changeSharePermission(current, id, checked))}
        />
        <p className="share-visibility">
          {describeWhatReceiverSees(permissions, Math.min(bioData.photos.items.length, 1), bioData.horoscope, contactName, "your main photo", t, Boolean(getIncome(bioData.personalDetails)))}
        </p>
        {error ? <p className="field-error" role="alert">{error}</p> : null}
      </div>
      <div className="modal-actions modal-actions--sticky">
        <button className="button button--secondary" type="button" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button className="button button--primary" type="button" disabled={isMaking} onClick={() => void make()}>
          {isMaking ? t("Making your PDF...") : t("Download PDF")}
        </button>
      </div>
    </Modal>
  );
}
