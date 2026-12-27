// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it } from "vitest";
import { store } from "../../store";
import { resetBioData } from "../../store/bioDataSlice";
import { PasteBiodata } from "../BioDataForm/PasteBiodata";
import { FormScreen } from "./FormScreen";

beforeEach(() => {
  window.scrollTo = () => undefined;
  store.dispatch(resetBioData());
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/onboarding"]}>
        <Routes>
          <Route path="/onboarding" element={<FormScreen />} />
          <Route path="/biodata/paste" element={<PasteBiodata />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
});
afterEach(cleanup);

const offer = () => screen.queryByRole("button", { name: "Paste your WhatsApp biodata" });

it("offers pasting beside filling in, and comes back here", () => {
  fireEvent.click(offer()!);
  expect(screen.getByRole("textbox", { name: /Your biodata/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Fill it in" }));
  expect(offer()).toBeTruthy();
});

it("takes the offer away once something is typed, so it cannot be lost", () => {
  fireEvent.change(screen.getByPlaceholderText("e.g. Priya Sharma"), { target: { value: "Asha" } });
  expect(offer()).toBeNull();
});
