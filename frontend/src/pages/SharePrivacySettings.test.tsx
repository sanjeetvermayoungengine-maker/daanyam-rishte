// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, expect, it, vi } from "vitest";
import { getSharePresetPermissions } from "../services/shareService";
import { store } from "../store";
import { SharePrivacySettings } from "./SharePrivacySettings";

const listSharesApi = vi.hoisted(() => vi.fn());
vi.mock("../services/shareApi", () => ({ listSharesApi, fetchShareAnalyticsSummaryApi: async () => null }));
const auth = vi.hoisted(() => ({ isConfigured: true, user: { id: "test-user" } }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => auth }));
afterEach(cleanup);

const share = {
  id: "s1", token: "t", recipient: "Example family", label: null, shareType: "family", source: "direct_flow",
  permissions: getSharePresetPermissions("family"), expiryDate: "2099-01-01", createdAt: "2026-12-01",
  status: "active", openCount: 0, lastOpenedAt: null,
};
const pictures = () => [...document.querySelectorAll("img.illustration")].map((img) => img.getAttribute("src"));
const show = () => render(<Provider store={store}><SharePrivacySettings /></Provider>);

it("shows the empty chairs when there are no links", async () => {
  listSharesApi.mockResolvedValue([]);
  show();
  await screen.findByText("No shares yet");
  expect(pictures()).toEqual(["/illustrations/chairs-480.webp"]);
  expect(screen.getByText(/Only people with the link/)).toBeTruthy();
});

it("shows the privacy picture with links, and no chairs when a filter hides them all", async () => {
  listSharesApi.mockResolvedValue([share]);
  show();
  fireEvent.change(await screen.findByLabelText("Status"), { target: { value: "revoked" } });
  expect(screen.getByText("No shares match these filters")).toBeTruthy();
  expect(pictures()).toEqual(["/illustrations/privacy-480.webp"]);
});
