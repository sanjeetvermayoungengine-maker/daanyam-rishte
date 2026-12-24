import { shrinkStoredPhotoDataUrl } from "../services/uploadService";
import { replacePhotoUrls } from "./bioDataSlice";
import { store } from "./index";

/** Shrinks photos saved by older versions of the app. Does nothing once they are small. */
export async function shrinkDraftPhotos(shrinkPhoto: (dataUrl: string) => Promise<string> = shrinkStoredPhotoDataUrl) {
  const smaller: Array<{ id: string; url: string }> = [];

  // One at a time, to keep memory low on older phones.
  for (const photo of store.getState().bioData.photos.items) {
    const url = await shrinkPhoto(photo.url);
    if (url !== photo.url) {
      smaller.push({ id: photo.id, url });
    }
  }

  if (smaller.length) {
    store.dispatch(replacePhotoUrls(smaller));
  }
}
