import { useLocation } from "react-router-dom";
import type { BioDataState } from "../store/bioDataSlice";
import { getDraftSync } from "../store/draftStorage";
import { keepDraftInAccount, keepDraftOnThisDevice, useDraftSync } from "../store/draftSync";
import { useAppSelector } from "../store/hooks";
import { formatMoment } from "../utils/formHelpers";
import { Modal } from "./Modal";

const appPaths = ["/dashboard", "/biodata", "/preview", "/shares", "/onboarding"];

function DraftSummary({ title, bioData, changedAt }: { title: string; bioData: BioDataState; changedAt: string | null }) {
  const photoCount = bioData.photos.items.length;
  return (
    <div className="draft-choice">
      <h3>{title}</h3>
      <p>
        {bioData.personalDetails.fullName || "No name yet"}, {photoCount} {photoCount === 1 ? "photo" : "photos"}
      </p>
      <p>Last changed: {formatMoment(changedAt)}</p>
    </div>
  );
}

/** Asks which biodata to keep when this browser and the account have different ones. */
export function ChooseDraftDialog() {
  const { pathname } = useLocation();
  const { choice } = useDraftSync();
  const here = useAppSelector((state) => state.bioData);

  if (!choice || !appPaths.some((path) => pathname.startsWith(path))) return null;
  const { account, otherSignIn } = choice;

  return (
    <Modal title={account ? "Which biodata do you want to keep?" : "Keep this biodata?"} isOpen>
      <div className="modal-body">
        <p>
          {otherSignIn
            ? "The biodata on this device was made with a different sign-in. "
            : account
              ? "The biodata on this device and the one in your account are different. "
              : "This biodata was deleted from your account on another device. "}
          {account ? "The one you do not keep will be removed." : null}
        </p>
        <DraftSummary title="On this device" bioData={here} changedAt={getDraftSync().changedAt} />
        {account ? (
          <DraftSummary title="In your account" bioData={account.bioData} changedAt={account.updatedAt} />
        ) : null}
      </div>
      <div className="modal-actions">
        <button className="button button--secondary" type="button" onClick={keepDraftOnThisDevice}>
          {account ? "Keep the one on this device" : "Keep it in my account"}
        </button>
        <button className="button button--secondary" type="button" onClick={keepDraftInAccount}>
          {account ? "Keep the one in my account" : "Remove it from this device"}
        </button>
      </div>
    </Modal>
  );
}
