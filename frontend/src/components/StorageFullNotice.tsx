import { Link, useLocation } from "react-router-dom";
import { useDraftStorageFull } from "../store/draftStorage";
import { useText } from "../i18n/useText";

const photosPath = "/biodata/photos";

/** Shown on every biodata screen, because the save can fail on any of them. */
export function StorageFullNotice() {
  const t = useText();
  const isFull = useDraftStorageFull();
  const { pathname } = useLocation();

  if (!isFull || !(pathname.startsWith("/biodata") || pathname === "/preview")) {
    return null;
  }

  return (
    <div className="storage-notice" role="alert">
      <p>{t("This phone’s storage is full. Remove a photo to save your changes.")}</p>
      {pathname === photosPath ? null : <Link to={photosPath}>{t("Go to photos")}</Link>}
    </div>
  );
}
