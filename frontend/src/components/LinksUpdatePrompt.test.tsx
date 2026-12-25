// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getSharePresetPermissions } from "../services/shareService";
import { store } from "../store";
import { addPhoto, resetBioData, updatePersonalDetails } from "../store/bioDataSlice";
import { setDraftSync } from "../store/draftStorage";
import { getContentKey } from "../utils/contentKey";
import { LinksUpdatePrompt } from "./LinksUpdatePrompt";

const listSharesApi = vi.hoisted(() => vi.fn());
const updateSharedBioDataApi = vi.hoisted(() => vi.fn());
vi.mock("../services/shareApi", () => ({ listSharesApi, updateSharedBioDataApi }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ user: { id: "test-user" } }) }));

const share = (id: string, extra: object = {}) => ({
  id, token: id, recipient: `Family ${id}`, label: null, permissions: getSharePresetPermissions("family"),
  expiryDate: "2099-01-01", createdAt: "2026-12-01T00:00:00Z", status: "active", contentKey: "old", showsGallery: true, ...extra,
});
const show = (props = {}) =>
  render(<Provider store={store}><MemoryRouter><LinksUpdatePrompt {...props} /></MemoryRouter></Provider>);
const key = () => getContentKey(store.getState().bioData);

beforeEach(() => {
  setDraftSync({ notNowKey: null });
  store.dispatch(resetBioData());
  store.dispatch(updatePersonalDetails({ fullName: "Asha Example" }));
  updateSharedBioDataApi.mockReset().mockImplementation(async ({ shareIds }) => shareIds);
});
afterEach(cleanup);

it("asks about active links with an older biodata only", async () => {
  listSharesApi.mockResolvedValue([
    share("a"), share("b", { contentKey: null }), share("same", { contentKey: key() }),
    share("ended", { status: "revoked" }), share("expired", { expiryDate: "2020-01-01" }),
  ]);
  show();
  await screen.findByRole("heading", { name: "Update the 2 links you’ve shared?" });
  fireEvent.click(screen.getByRole("button", { name: "Yes, update" }));
  await screen.findByText("Your 2 links now show your latest biodata.");
  expect(updateSharedBioDataApi).toHaveBeenCalledWith(expect.objectContaining({ shareIds: ["a", "b"], allPhotosShareIds: [] }));
});

it("does not ask about an older link when nothing changed after it was made", async () => {
  listSharesApi.mockResolvedValue([share("a", { contentKey: null, createdAt: "2099-01-01T00:00:00Z" })]);
  show();
  await waitFor(() => expect(listSharesApi).toHaveBeenCalled());
  await Promise.resolve();
  expect(screen.queryByRole("heading")).toBeNull();
});

it("shows more photos on a one-photo link only when the family ticks it", async () => {
  for (const id of ["p", "q"]) store.dispatch(addPhoto({ id, url: "", name: "", uploadedAt: "" }));
  listSharesApi.mockResolvedValue([share("one", { showsGallery: false }), share("all")]);
  show();
  const tick = (await screen.findByRole("checkbox")) as HTMLInputElement;
  expect(tick.checked).toBe(false);
  expect(screen.getByText(/Also show all 2 photos to Family one\. This link shows only your main photo today/)).toBeTruthy();
  fireEvent.click(tick);
  fireEvent.click(screen.getByRole("button", { name: "Yes, update" }));
  await waitFor(() => expect(updateSharedBioDataApi).toHaveBeenCalledWith(expect.objectContaining({ allPhotosShareIds: ["one"] })));
});

it("stops asking after Not now, until the next change, but stays on the Shares page", async () => {
  listSharesApi.mockResolvedValue([share("a")]);
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Not now" }));
  expect(screen.queryByRole("heading")).toBeNull();
  cleanup();
  show({ keepAsking: true });
  await screen.findByRole("heading");
  cleanup();
  store.dispatch(updatePersonalDetails({ fullName: "Asha Changed" }));
  show();
  await screen.findByRole("heading");
});

it("says so when a link could not be updated", async () => {
  listSharesApi.mockResolvedValue([share("a")]);
  updateSharedBioDataApi.mockRejectedValue(new Error("offline"));
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Yes, update" }));
  await screen.findByRole("alert");
});
