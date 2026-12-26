import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { listSharesApi, updateSharedBioDataApi } from "../services/shareApi";
import { isShareOutdated } from "../services/shareService";
import { MAX_PHOTOS, type ShareRecord } from "../store/bioDataSlice";
import { getDraftSync, saveDraft, setDraftSync } from "../store/draftStorage";
import { useDraftSync } from "../store/draftSync";
import { useAppSelector } from "../store/hooks";
import { getContentKey, hasContent } from "../utils/contentKey";
import { joinNames, type Translate } from "../i18n/text";
import { useText } from "../i18n/useText";

type LinksUpdatePromptProps = {
  /** On the Shares page the question stays after "Not now", so the family can still say yes. */
  keepAsking?: boolean;
  onUpdated?: () => void;
};

const namesOf = (shares: ShareRecord[], t: Translate) =>
  joinNames(shares.map((share) => share.label || share.recipient), t);

/** A shared link is a copy. This asks before putting a changed biodata behind the family's links. */
export function LinksUpdatePrompt({ keepAsking = false, onUpdated }: LinksUpdatePromptProps) {
  const t = useText();
  const { user } = useAuth();
  const { choice } = useDraftSync();
  const bioData = useAppSelector((state) => state.bioData);
  const [shares, setShares] = useState<ShareRecord[]>([]);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [step, setStep] = useState<"asking" | "updating" | "failed" | "done">("asking");
  const [updatedCount, setUpdatedCount] = useState(0);
  const [notNowKey, setNotNowKey] = useState(getDraftSync().notNowKey);

  useEffect(() => {
    let isCurrent = true;
    setShares([]);
    if (user) {
      listSharesApi()
        .then((loaded) => isCurrent && setShares(loaded))
        .catch(() => undefined); // The pages say so themselves where it matters.
    }
    return () => {
      isCurrent = false;
    };
  }, [user?.id]);

  if (step === "done") {
    return (
      <p className="links-update" role="status">
        {updatedCount === 1
          ? t("Your link now shows your latest biodata.")
          : t("Your {count} links now show your latest biodata.", { count: updatedCount })}
      </p>
    );
  }

  const contentKey = getContentKey(bioData);
  const outdated = shares.filter((share) => isShareOutdated(share, contentKey, getDraftSync().changedAt));
  // Until the family has chosen which biodata to keep, there is no "latest" one.
  if (!user || choice || !outdated.length || !hasContent(bioData)) return null;
  if (!keepAsking && notNowKey === contentKey) return null;

  const photoCount = bioData.photos.items.length;
  const onePhotoLinks = photoCount > 1 ? outdated.filter((share) => share.permissions.viewPhotos && !share.showsGallery) : [];

  const update = async () => {
    setStep("updating");
    try {
      const updated = await updateSharedBioDataApi({
        shareIds: outdated.map(({ id }) => id),
        allPhotosShareIds: showAllPhotos ? onePhotoLinks.map(({ id }) => id) : [],
        bioData,
      });
      if (updated.length < outdated.length) {
        setShares(await listSharesApi());
        setStep("failed");
      } else {
        setUpdatedCount(updated.length);
        setStep("done");
      }
      onUpdated?.();
    } catch {
      setStep("failed");
    }
  };

  const notNow = () => {
    setDraftSync({ notNowKey: contentKey });
    saveDraft(bioData);
    setNotNowKey(contentKey);
  };

  return (
    <section className="links-update" aria-labelledby="links-update-title">
      <h2 id="links-update-title">{outdated.length === 1
          ? t("Update the link you’ve shared?")
          : t("Update the {count} links you’ve shared?", { count: outdated.length })}</h2>
      <p>
        {t(
          outdated.length === 1
            ? "You have changed your biodata. The link for {names} still shows the old one. The link keeps showing only what you chose for it."
            : "You have changed your biodata. The links for {names} still show the old one. Each link keeps showing only what you chose for it.",
          { names: namesOf(outdated, t) }
        )}
      </p>
      {photoCount > MAX_PHOTOS ? (
        <p>
          {t("You have {count} photos.", { count: photoCount })}{" "}
          <Link to="/biodata/photos">{t("Choose the {count} to share first", { count: MAX_PHOTOS })}</Link>
        </p>
      ) : (
        <>
          {onePhotoLinks.length ? (
            <label className="links-update__photos">
              <input type="checkbox" checked={showAllPhotos} onChange={(event) => setShowAllPhotos(event.target.checked)} />
              <span>
                {t(
                  onePhotoLinks.length === 1
                    ? "Also show all {count} photos to {names}. This link shows only your main photo today."
                    : "Also show all {count} photos to {names}. These links show only your main photo today.",
                  { count: photoCount, names: namesOf(onePhotoLinks, t) }
                )}
              </span>
            </label>
          ) : null}
          {step === "failed" ? (
            <p className="field-error" role="alert">
              {t("Could not update every link. Please try again.")}
            </p>
          ) : null}
          <div className="modal-actions">
            <button className="button button--primary" type="button" disabled={step === "updating"} onClick={() => void update()}>
              {step === "updating" ? t("Updating...") : t("Yes, update")}
            </button>
            {keepAsking ? null : (
              <button className="button button--secondary" type="button" disabled={step === "updating"} onClick={notNow}>
                {t("Not now")}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
