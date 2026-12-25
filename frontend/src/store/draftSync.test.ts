// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/** A stand-in for the account, with the API's own rule: a save must name the version it started from. */
const account = vi.hoisted(() => ({
  draft: null as null | { version: string; updatedAt: string; bioData: any },
  isOffline: false,
  loseNextAnswer: false,
  saves: [] as Array<{ withPhotos: boolean }>,
  gets: 0,
}));

vi.mock("../services/draftApi", () => ({
  async fetchDraftApi(known: string | null) {
    account.gets += 1;
    if (account.isOffline) throw new Error("offline");
    if (account.draft && account.draft.version === known) return { ...account.draft, bioData: undefined, unchanged: true };
    return account.draft;
  },
  async saveDraftApi({ version, baseVersion, bioData, withPhotos }: any) {
    if (account.isOffline) throw new Error("offline");
    if ((account.draft?.version ?? null) !== baseVersion) return { kind: "conflict", draft: account.draft };
    account.saves.push({ withPhotos });
    const photos = withPhotos ? bioData.photos : account.draft?.bioData.photos;
    account.draft = { version, updatedAt: "2026-12-25T10:00:00.000Z", bioData: { ...bioData, photos } };
    if (account.loseNextAnswer) {
      account.loseNextAnswer = false;
      throw new Error("timeout");
    }
    return { kind: "saved", draft: account.draft };
  },
  async deleteDraftApi() {
    if (account.isOffline) throw new Error("offline");
    account.draft = null;
  },
}));

const photo = { id: "p1", url: "data:image/jpeg;base64,AA", name: "", uploadedAt: "" };

/** The app as a page load makes it: new modules, the same browser storage. */
async function openApp() {
  vi.resetModules();
  const [index, slice, storage, sync] = await Promise.all([
    import("./index"),
    import("./bioDataSlice"),
    import("./draftStorage"),
    import("./draftSync"),
  ]);
  const { store } = index;
  return {
    ...sync,
    sync: storage.getDraftSync,
    type: (fullName: string) => store.dispatch(slice.updatePersonalDetails({ fullName })),
    addPhoto: () => store.dispatch(slice.addPhoto(photo)),
    name: () => store.getState().bioData.personalDetails.fullName,
    photos: () => store.getState().bioData.photos.items.length,
    status: () => sync.getDraftSyncState().status,
    async signIn(user = "family") {
      sync.startDraftSync(user);
      await settle();
    },
  };
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const waitForSave = () => vi.advanceTimersByTimeAsync(3000);
const savedName = () => account.draft?.bioData.personalDetails.fullName;
const newBrowser = () => window.localStorage.clear();

let open: Array<{ stopDraftSync: () => void }> = [];
async function app() {
  open.forEach((earlier) => earlier.stopDraftSync());
  const next = await openApp();
  open = [next];
  return next;
}

beforeEach(() => {
  vi.useFakeTimers();
  newBrowser();
  Object.assign(account, { draft: null, isOffline: false, loseNextAnswer: false, saves: [], gets: 0 });
});
afterEach(() => {
  open.forEach((earlier) => earlier.stopDraftSync());
  open = [];
  vi.useRealTimers();
});

it("saves a few seconds after a change, and opens it on another phone", async () => {
  const phone = await app();
  await phone.signIn();
  phone.type("Asha");
  phone.addPhoto();
  expect(phone.status()).toBe("unsaved");
  expect(savedName()).toBeUndefined();
  await waitForSave();
  expect(phone.status()).toBe("saved");

  newBrowser();
  const other = await app();
  await other.signIn();
  expect([other.name(), other.photos(), other.status()]).toEqual(["Asha", 1, "saved"]);
  expect(other.getDraftSyncState().cameFromAccount).toBe(true);
});

it("saves a biodata made before sign-in, or before this version of the site", async () => {
  window.localStorage.setItem("rishta:biodata-state", JSON.stringify({
    personalDetails: { fullName: "Old draft" }, photos: { items: [photo], primaryPhotoId: "p1" }, family: {}, horoscope: {},
  }));
  const phone = await app();
  await phone.signIn();
  expect(savedName()).toBe("Old draft");
  expect(phone.status()).toBe("saved");
});

it("sends the photos only when they changed", async () => {
  const phone = await app();
  await phone.signIn();
  phone.addPhoto();
  await waitForSave();
  phone.type("Asha");
  await waitForSave();
  expect(account.saves.map(({ withPhotos }) => withPhotos)).toEqual([true, false]);
  expect(account.draft?.bioData.photos.items).toHaveLength(1);
});

it("keeps work through bad internet and a closed page, then saves it", async () => {
  const phone = await app();
  await phone.signIn();
  account.isOffline = true;
  phone.type("Asha");
  await waitForSave();
  expect(phone.status()).toBe("offline");

  const later = await app();
  expect(later.name()).toBe("Asha");
  await later.signIn();
  expect(later.status()).toBe("offline");
  account.isOffline = false;
  await vi.advanceTimersByTimeAsync(60_000);
  expect([savedName(), later.status()]).toEqual(["Asha", "saved"]);
});

it("does not ask anything when only the answer to a save got lost", async () => {
  const phone = await app();
  await phone.signIn();
  account.loseNextAnswer = true;
  phone.type("Asha");
  await waitForSave();
  phone.type("Asha Fixed");
  await vi.advanceTimersByTimeAsync(60_000);
  expect([savedName(), phone.status()]).toEqual(["Asha Fixed", "saved"]);

  // The same, when the page was closed before the retry.
  account.loseNextAnswer = true;
  phone.type("Asha Again");
  await waitForSave();
  const later = await app();
  await later.signIn();
  expect([savedName(), later.status()]).toEqual(["Asha Again", "saved"]);
});

/** This browser is behind the account, and has its own unsaved change. */
async function twoDevices() {
  const phone = await app();
  await phone.signIn();
  phone.type("First");
  await waitForSave();
  account.draft = {
    version: "laptop", updatedAt: "2026-12-25T11:00:00.000Z",
    bioData: { ...account.draft!.bioData, personalDetails: { fullName: "From laptop" } },
  };
  phone.type("From phone");
  await waitForSave();
  return phone;
}

it("asks when both sides changed, and touches neither until the family answers", async () => {
  const phone = await twoDevices();
  expect(phone.status()).toBe("choose");
  expect(phone.getDraftSyncState().choice?.account?.updatedAt).toBe("2026-12-25T11:00:00.000Z");
  phone.type("From phone, still typing");
  await vi.advanceTimersByTimeAsync(120_000);
  expect([phone.name(), savedName()]).toEqual(["From phone, still typing", "From laptop"]);
  expect(await phone.saveDraftNow()).toBe(false);
});

it("keeps the one the family chose", async () => {
  let phone = await twoDevices();
  phone.keepDraftOnThisDevice();
  await settle();
  expect([phone.name(), savedName(), phone.status()]).toEqual(["From phone", "From phone", "saved"]);

  newBrowser();
  account.draft = null;
  phone = await twoDevices();
  phone.keepDraftInAccount();
  expect([phone.name(), savedName(), phone.status()]).toEqual(["From laptop", "From laptop", "saved"]);
});

it("takes the newer one from the account without asking when nothing here is unsaved", async () => {
  const phone = await app();
  await phone.signIn();
  phone.type("First");
  await waitForSave();
  account.draft = { ...account.draft!, version: "laptop", bioData: { ...account.draft!.bioData, personalDetails: { fullName: "Newer" } } };
  const later = await app();
  await later.signIn();
  expect([later.name(), later.status()]).toEqual(["Newer", "saved"]);
});

it("asks before bringing back a biodata deleted on another device", async () => {
  const phone = await app();
  await phone.signIn();
  phone.type("Asha");
  await waitForSave();
  account.draft = null;
  const later = await app();
  await later.signIn();
  expect(later.getDraftSyncState().choice).toEqual({ account: null, otherSignIn: false });
  expect(account.draft).toBeNull();
  later.keepDraftInAccount();
  expect([later.name(), later.status()]).toEqual(["", "saved"]);
});

it("never puts one family's biodata in another account without asking", async () => {
  const phone = await app();
  await phone.signIn("first family");
  phone.type("Asha");
  await waitForSave();
  account.draft = null;
  const later = await app();
  await later.signIn("second family");
  expect(later.getDraftSyncState().choice).toEqual({ account: null, otherSignIn: true });
  expect(account.draft).toBeNull();
});

it("knows before sign-out whether everything is saved, and never saves the emptied draft", async () => {
  const phone = await app();
  await phone.signIn();
  phone.type("Asha");
  expect(await phone.saveDraftNow()).toBe(true);
  expect(savedName()).toBe("Asha");

  phone.type("Asha 2");
  account.isOffline = true;
  expect(await phone.saveDraftNow()).toBe(false);
  phone.stopDraftSync();
  account.isOffline = false;
  await vi.advanceTimersByTimeAsync(120_000);
  expect(savedName()).toBe("Asha");
});

it("deletes on both sides, or on neither when the account cannot be reached", async () => {
  const phone = await app();
  await phone.signIn();
  phone.type("Asha");
  await waitForSave();
  account.isOffline = true;
  await expect(phone.deleteBioData()).rejects.toThrow();
  expect(phone.name()).toBe("Asha");
  account.isOffline = false;
  await phone.deleteBioData();
  await vi.advanceTimersByTimeAsync(120_000);
  expect([phone.name(), account.draft, phone.status()]).toEqual(["", null, "saved"]);

  phone.type("New start");
  await waitForSave();
  expect(savedName()).toBe("New start");
});
