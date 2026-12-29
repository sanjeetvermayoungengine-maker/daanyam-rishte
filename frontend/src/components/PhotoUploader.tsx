import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type DragEvent } from "react";
import { MAX_PHOTOS, addPhoto, removePhoto, setPrimaryPhoto, type BioPhoto } from "../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { createLocalPhoto, encodePhotoFile } from "../services/uploadService";
import type { PhotoCropperProps } from "./PhotoCropper";
import { useText } from "../i18n/useText";

/** If the crop screen cannot load, the photo keeps the frame it already has. */
function CropperUnavailable({ onClose }: PhotoCropperProps) {
  useEffect(onClose, [onClose]);
  return null;
}

const PhotoCropper = lazy<ComponentType<PhotoCropperProps>>(() =>
  import("./PhotoCropper").catch(() => ({ default: CropperUnavailable }))
);

const allowedTypes = ["image/jpeg", "image/png"];
const maxBytes = 15 * 1024 * 1024;

export function PhotoUploader() {
  const t = useText();
  const dispatch = useAppDispatch();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const photos = useAppSelector((state) => state.bioData.photos);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  /** Photos waiting for the crop screen, by id. The first one is open. */
  const [cropQueue, setCropQueue] = useState<string[]>([]);
  const [cropTotal, setCropTotal] = useState(0);
  const originals = useRef(new Map<string, File>());
  const photoToCrop = photos.items.find((photo) => photo.id === cropQueue[0]);

  const openCropper = (ids: string[]) => {
    setCropQueue(ids);
    setCropTotal(ids.length);
  };

  const readFile = async (file: File) => {
    if (!allowedTypes.includes(file.type)) {
      setError(t("Upload JPG or PNG photos only."));
      return null;
    }

    if (file.size > maxBytes) {
      setError(t("Each photo must be smaller than 15MB."));
      return null;
    }

    setProgress(25);

    try {
      const photo = createLocalPhoto(file, await encodePhotoFile(file));
      originals.current.set(photo.id, file);
      dispatch(addPhoto(photo));
      setProgress(100);
      window.setTimeout(() => setProgress(0), 700);
      return photo.id;
    } catch {
      setError(t("Could not read this photo. Try a different file."));
      setProgress(0);
      return null;
    }
  };

  const handleFiles = async (files: File[]) => {
    const remaining = MAX_PHOTOS - photos.items.length;
    if (remaining <= 0) {
      setError(t("You can add up to {count} photos.", { count: MAX_PHOTOS }));
      return;
    }

    setError("");

    // One at a time: six large camera photos decoded together can run a phone out of memory.
    const added: string[] = [];
    for (const file of files.slice(0, remaining)) {
      const id = await readFile(file);
      if (id) added.push(id);
    }
    if (added.length) openCropper(added);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    void handleFiles(Array.from(event.dataTransfer.files));
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleRemove = (photo: BioPhoto) => {
    dispatch(removePhoto(photo.id));
    originals.current.delete(photo.id);
  };

  return (
    <div className="photo-uploader">
      <div className="drop-zone" onDrop={handleDrop} onDragOver={handleDragOver}>
        <div className="drop-zone__icon" aria-hidden="true">
          +
        </div>
        <h3>{t("Add profile photos")}</h3>
        <p>{t("Drag photos here or choose JPG/PNG files up to 15MB each.")}</p>
        <button className="button button--primary" type="button" onClick={() => inputRef.current?.click()}>
          {t("Choose photos")}
        </button>
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept="image/png,image/jpeg"
          multiple
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            // Clear the input, or choosing a photo again after deleting it does nothing.
            event.target.value = "";
            void handleFiles(files);
          }}
        />
      </div>

      {progress > 0 ? (
        <div className="upload-progress" aria-label={t("Upload progress")}>
          <span style={{ width: `${progress}%` }} />
        </div>
      ) : null}

      {error ? <p className="field-error">{error}</p> : null}

      {photos.items.length > MAX_PHOTOS ? (
        <p className="photo-limit" role="status">
          {t("You have {count} photos. Choose the {max} to share and delete the rest.", {
            count: photos.items.length,
            max: MAX_PHOTOS
          })}
        </p>
      ) : null}

      {photos.items.length ? (
        <div className="photo-grid">
          {photos.items.map((photo) => {
            const isPrimary = photo.id === photos.primaryPhotoId;

            return (
              <article className="photo-tile" key={photo.id}>
                <img src={photo.croppedUrl ?? photo.url} alt={photo.name} />
                <div className="photo-tile__actions">
                  <button
                    className={isPrimary ? "chip chip--active" : "chip"}
                    type="button"
                    onClick={() => dispatch(setPrimaryPhoto(photo.id))}
                  >
                    {isPrimary ? t("Primary") : t("Set primary")}
                  </button>
                  <button className="text-button" type="button" onClick={() => openCropper([photo.id])}>
                    {t("Crop photo")}
                  </button>
                  <button className="text-button" type="button" onClick={() => handleRemove(photo)}>
                    {t("Delete")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {photoToCrop ? (
        <Suspense fallback={null}>
          <PhotoCropper
            key={photoToCrop.id}
            photo={photoToCrop}
            original={originals.current.get(photoToCrop.id)}
            title={cropTotal > 1 ? t("Photo {number} of {total}", { number: cropTotal - cropQueue.length + 1, total: cropTotal }) : t("Crop photo")}
            onDone={() => setCropQueue((queue) => queue.slice(1))}
            onClose={() => setCropQueue([])}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
