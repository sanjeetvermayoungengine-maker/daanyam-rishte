import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { deleteBioData } from "../store/draftSync";
import { useAppSelector } from "../store/hooks";
import { hasContent } from "../utils/contentKey";
import { Modal } from "./Modal";

/** Removes the biodata, its photos and its links. The account itself stays. */
export function DeleteBioData({ onDeleted }: { onDeleted: () => void }) {
  const { user } = useAuth();
  const hasDraft = useAppSelector((state) => hasContent(state.bioData));
  const [step, setStep] = useState<"closed" | "asking" | "deleting" | "failed" | "deleted">("closed");

  const remove = async () => {
    setStep("deleting");
    try {
      await deleteBioData();
      setStep("deleted");
      onDeleted();
    } catch {
      setStep("failed");
    }
  };

  if (step === "deleted" && !hasDraft) {
    return (
      <p className="delete-biodata" role="status">
        Your biodata, its photos and its links are deleted.
      </p>
    );
  }
  // Signed in without a biodata here, there may still be links to remove.
  if (!hasDraft && !user) return null;

  return (
    <div className="delete-biodata">
      <button className="text-button text-button--danger" type="button" onClick={() => setStep("asking")}>
        Delete my biodata
      </button>
      <Modal
        title="Delete your biodata?"
        isOpen={step === "asking" || step === "deleting" || step === "failed"}
        onClose={step === "deleting" ? undefined : () => setStep("closed")}
      >
        <div className="modal-body">
          <p>
            {user
              ? "This deletes your biodata, all its photos and every link you have shared. The links stop working straight away, and we cannot bring anything back."
              : "This deletes the biodata and its photos from this device. We cannot bring them back. To delete one saved in your account, with its links, sign in first."}
          </p>
          {step === "failed" ? (
            <p className="field-error" role="alert">
              We could not delete everything. Check your internet and try again.
            </p>
          ) : null}
        </div>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" disabled={step === "deleting"} onClick={() => setStep("closed")}>
            Keep it
          </button>
          <button className="button button--primary" type="button" disabled={step === "deleting"} onClick={() => void remove()}>
            {step === "deleting" ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
