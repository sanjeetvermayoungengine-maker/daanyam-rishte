import { useRef, useState, type DragEvent } from "react";
import { addPhoto, removePhoto, setPrimaryPhoto, type BioPhoto } from "../store/bioDataSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { createLocalPhoto, reencodePhotoFile } from "../services/uploadService";

const MAX_PHOTOS = 6;
const allowedTypes = ["image/jpeg", "image/png"];
const maxBytes = 15 * 1024 * 1024;

export function PhotoUploader() {
  const dispatch = useAppDispatch();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const photos = useAppSelector((state) => state.bioData.photos);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);

  const readFile = async (file: File) => {
    if (!allowedTypes.includes(file.type)) {
      setError("Upload JPG or PNG photos only.");
      return;
    }

    if (file.size > maxBytes) {
      setError("Each photo must be smaller than 15MB.");
      return;
    }

    setProgress(25);

    try {
      const dataUrl = await reencodePhotoFile(file);
      const photo = createLocalPhoto(file, dataUrl);
      dispatch(addPhoto(photo));
      setProgress(100);
      window.setTimeout(() => setProgress(0), 700);
    } catch {
      setError("Could not read this photo. Try a different file.");
      setProgress(0);
    }
  };

  const handleFiles = async (files: File[]) => {
    const remaining = MAX_PHOTOS - photos.items.length;
    if (remaining <= 0) {
      setError("You can upload up to 6 photos.");
      return;
    }

    setError("");

    // One at a time: six large camera photos decoded together can run a phone out of memory.
    for (const file of files.slice(0, remaining)) {
      await readFile(file);
    }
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
  };

  return (
    <div className="photo-uploader">
      <div className="drop-zone" onDrop={handleDrop} onDragOver={handleDragOver}>
        <div className="drop-zone__icon" aria-hidden="true">
          +
        </div>
        <h3>Add profile photos</h3>
        <p>Drag photos here or choose JPG/PNG files up to 15MB each.</p>
        <button className="button button--primary" type="button" onClick={() => inputRef.current?.click()}>
          Choose photos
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
        <div className="upload-progress" aria-label="Upload progress">
          <span style={{ width: `${progress}%` }} />
        </div>
      ) : null}

      {error ? <p className="field-error">{error}</p> : null}

      {photos.items.length ? (
        <div className="photo-grid">
          {photos.items.map((photo) => {
            const isPrimary = photo.id === photos.primaryPhotoId;

            return (
              <article className="photo-tile" key={photo.id}>
                <img src={photo.url} alt={photo.name} />
                <div className="photo-tile__actions">
                  <button
                    className={isPrimary ? "chip chip--active" : "chip"}
                    type="button"
                    onClick={() => dispatch(setPrimaryPhoto(photo.id))}
                  >
                    {isPrimary ? "Primary" : "Set primary"}
                  </button>
                  <button className="text-button" type="button" onClick={() => handleRemove(photo)}>
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
