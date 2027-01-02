import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { PHOTO_ASPECT, cropPhoto, getStartingCrop, toPortraitCrop } from "../services/uploadService";
import { setPhotoCrop, type BioPhoto, type PhotoCrop } from "../store/bioDataSlice";
import { useAppDispatch } from "../store/hooks";
import { Modal } from "./Modal";
import { useText } from "../i18n/useText";

const MAX_ZOOM = 4;

export type PhotoCropperProps = {
  photo: BioPhoto;
  /** The file it was uploaded from, while this page is open. Sharper than the saved photo. */
  original?: File;
  title: string;
  onDone: () => void;
  onClose: () => void;
};

/** Move the photo behind a fixed frame. Loaded only when needed, because it brings the crop library. */
export default function PhotoCropper({ photo, original, title, onDone, onClose }: PhotoCropperProps) {
  const t = useText();
  const dispatch = useAppDispatch();
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [start, setStart] = useState<PhotoCrop>();
  const [crop, setCrop] = useState<PhotoCrop>();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const hint = useRef<HTMLParagraphElement>(null);

  // Start keyboard and screen reader users inside the dialog.
  useEffect(() => hint.current?.focus(), []);

  const usePhoto = async () => {
    if (!crop) return;
    setError("");
    setIsSaving(true);
    const croppedUrl = await cropPhoto(photo, crop, original);
    setIsSaving(false);

    if (!croppedUrl) {
      setError(t("Could not crop this photo. Try again, or close this to use it as it is."));
      return;
    }
    dispatch(setPhotoCrop({ id: photo.id, crop, croppedUrl }));
    onDone();
  };

  return (
    <Modal title={title} isOpen onClose={onClose}>
      <p className="muted-text photo-cropper-hint" ref={hint} tabIndex={-1}>{t("Zoom in and move the photo until the face fills the oval.")}</p>
      <div className="photo-cropper">
        {start ? (
          <Cropper
            image={photo.url}
            crop={position}
            zoom={zoom}
            maxZoom={MAX_ZOOM}
            aspect={PHOTO_ASPECT}
            objectFit="cover"
            showGrid={false}
            classes={{ cropAreaClassName: "photo-cropper__frame" }}
            cropperProps={{ "aria-label": t("Photo. Use the arrow keys to move it.") }}
            initialCroppedAreaPercentages={start}
            onCropChange={setPosition}
            onZoomChange={setZoom}
            onCropAreaChange={setCrop}
          />
        ) : (
          // Measured first, to place the frame.
          <img
            src={photo.url}
            alt=""
            onLoad={({ currentTarget: image }) => {
              const { naturalWidth: width, naturalHeight: height } = image;
              const first = photo.crop ? toPortraitCrop(photo.crop, width, height) : getStartingCrop(width, height);
              setStart(first);
              setCrop(first);
            }}
          />
        )}
      </div>
      <label className="photo-cropper__zoom">
        <span>{t("Zoom")}</span>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.05}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
        />
      </label>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <div className="modal-actions modal-actions--sticky">
        <button className="button button--primary" type="button" disabled={isSaving || !crop} onClick={() => void usePhoto()}>
          {isSaving ? t("Saving...") : t("Use this photo")}
        </button>
      </div>
    </Modal>
  );
}
