import { useRef, useState, type KeyboardEvent } from "react";
import type { BioPhoto } from "../store/bioDataSlice";

/** A row of photos under the biodata. Tapping one opens it whole, full screen, to swipe through. */
export function PhotoGallery({ photos }: { photos: BioPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  if (!photos.length) {
    return null;
  }

  const goTo = (index: number, behavior: ScrollBehavior = "smooth") => {
    const next = Math.min(Math.max(index, 0), photos.length - 1);
    setCurrent(next);
    strip.current?.scrollTo?.({ left: next * strip.current.clientWidth, behavior });
  };

  const open = (index: number) => {
    // showModal keeps the keyboard inside, closes on Escape and gives focus back.
    if (dialog.current?.showModal) dialog.current.showModal();
    else dialog.current?.setAttribute("open", "");
    goTo(index, "instant");
  };

  const close = () => {
    if (dialog.current?.close) dialog.current.close();
    else dialog.current?.removeAttribute("open");
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    goTo(current + (event.key === "ArrowRight" ? 1 : -1));
  };

  return (
    <section className="photo-gallery" aria-labelledby="photo-gallery-title">
      <h2 id="photo-gallery-title">Photos</h2>
      <div className="photo-gallery__row">
        {photos.map((photo, index) => (
          <button key={photo.id} type="button" aria-label={`Open photo ${index + 1} of ${photos.length}`} onClick={() => open(index)}>
            <img src={photo.url} alt="" />
          </button>
        ))}
      </div>

      <dialog className="photo-viewer" ref={dialog} aria-label="Photos" onKeyDown={handleKeyDown}>
        <div className="photo-viewer__bar">
          <span aria-live="polite">{current + 1} of {photos.length}</span>
          <button type="button" onClick={close}>Close</button>
        </div>
        <div
          className="photo-viewer__strip"
          ref={strip}
          onScroll={({ currentTarget }) => {
            if (currentTarget.clientWidth) setCurrent(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth));
          }}
        >
          {photos.map((photo, index) => (
            <img key={photo.id} src={photo.url} alt={`Photo ${index + 1} of ${photos.length}`} />
          ))}
        </div>
        <div className="photo-viewer__bar">
          <button type="button" disabled={current === 0} onClick={() => goTo(current - 1)}>Previous</button>
          <button type="button" disabled={current === photos.length - 1} onClick={() => goTo(current + 1)}>Next</button>
        </div>
      </dialog>
    </section>
  );
}
