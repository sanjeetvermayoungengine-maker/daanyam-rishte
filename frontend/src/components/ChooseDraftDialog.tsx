import { useLocation } from "react-router-dom";
import type { BioDataState } from "../store/bioDataSlice";
import { getDraftSync } from "../store/draftStorage";
import { keepDraftInAccount, keepDraftOnThisDevice, useDraftSync } from "../store/draftSync";
import { useAppSelector } from "../store/hooks";
import { formatMoment } from "../utils/formHelpers";
import { Modal } from "./Modal";
import { useText } from "../i18n/useText";

const appPaths = ["/dashboard", "/biodata", "/preview", "/shares", "/onboarding"];

function DraftSummary({ title, bioData, changedAt }: { title: string; bioData: BioDataState; changedAt: string | null }) {
  const t = useText();
  const photoCount = bioData.photos.items.length;
  return (
    <div className="draft-choice">
      <h3>{title}</h3>
      <p>
        {bioData.personalDetails.fullName || t("No name yet")},{" "}
        {photoCount === 1 ? t("1 photo") : t("{count} photos", { count: photoCount })}
      </p>
      <p>{t("Last changed: {date}", { date: formatMoment(changedAt, t) })}</p>
    </div>
  );
}

/** Asks which biodata to keep when this browser and the account have different ones. */
export function ChooseDraftDialog() {
  const t = useText();
  const { pathname } = useLocation();
  const { choice } = useDraftSync();
  const here = useAppSelector((state) => state.bioData);

  if (!choice || !appPaths.some((path) => pathname.startsWith(path))) return null;
  const { account, otherSignIn } = choice;

  return (
    <Modal title={account ? t("Which biodata do you want to keep?") : t("Keep this biodata?")} isOpen>
      <div className="modal-body">
        <p>
          {otherSignIn
            ? t("The biodata on this device was made with a different sign-in.")
            : account
              ? t("The biodata on this device and the one in your account are different.")
              : t("This biodata was deleted from your account on another device.")}
          {account ? ` ${t("The one you do not keep will be removed.")}` : null}
        </p>
        <DraftSummary title={t("On this device")} bioData={here} changedAt={getDraftSync().changedAt} />
        {account ? (
          <DraftSummary title={t("In your account")} bioData={account.bioData} changedAt={account.updatedAt} />
        ) : null}
      </div>
      <div className="modal-actions">
        <button className="button button--secondary" type="button" onClick={keepDraftOnThisDevice}>
          {account ? t("Keep the one on this device") : t("Keep it in my account")}
        </button>
        <button className="button button--secondary" type="button" onClick={keepDraftInAccount}>
          {account ? t("Keep the one in my account") : t("Remove it from this device")}
        </button>
      </div>
    </Modal>
  );
}
