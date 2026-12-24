// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateKundliApi = vi.hoisted(() => vi.fn());
vi.mock("../../services/kundliApi", () => ({ generateKundliApi }));
vi.mock("../../services/geocodingApi", () => ({ searchBirthPlacesApi: async () => [] }));

import { TemplateViewSplit } from "../../components/TemplateView_Split";
import { store } from "../../store";
import { resetBioData, setTemplate, updateHoroscope, updatePersonalDetails } from "../../store/bioDataSlice";
import { Step4Horoscope } from "./Step4_Horoscope";
import { Step6Review } from "./Step6_Review";

beforeEach(() => {
  store.dispatch(resetBioData());
  store.dispatch(updatePersonalDetails({ fullName: "Test Person", dob: "1996-02-03" }));
});
afterEach(cleanup);

function renderAt(path: string) {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/biodata/horoscope" element={<Step4Horoscope />} />
          <Route path="/biodata/template" element={<p>template step</p>} />
          <Route path="/biodata/review" element={<Step6Review />} />
          <Route path="/preview" element={<p>preview page</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
}

it("shows the Split design on the review step", () => {
  store.dispatch(setTemplate("split"));
  renderAt("/biodata/review");
  const split = render(<TemplateViewSplit bioData={store.getState().bioData} />).container.innerHTML;
  expect(document.querySelector(".review-preview")?.innerHTML).toBe(split);
});

describe("Skip for now", () => {
  it("moves on without a kundli, keeps what was typed and invents nothing", () => {
    renderAt("/biodata/horoscope");
    fireEvent.change(screen.getByLabelText(/Birth Place/), { target: { value: "Nashik" } });
    expect(screen.queryByLabelText(/Gotra/i)).toBeNull(); // Asked once, on the Family step.
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));

    expect(screen.getByText("template step")).toBeTruthy();
    const { horoscope, currentStep } = store.getState().bioData;
    expect(currentStep).toBe(5);
    expect(horoscope).toMatchObject({ dob: "1996-02-03", birthPlace: "Nashik", birthTime: "" });
    expect(horoscope.computedKundli.result).toBeNull();
    expect(generateKundliApi).not.toHaveBeenCalled();
  });

  it("still works after Next was refused, and Next says what to do", () => {
    renderAt("/biodata/horoscope");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.queryByText("template step")).toBeNull();
    expect(screen.getByText(/or tap Skip for now/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    expect(screen.getByText("template step")).toBeTruthy();
  });

  it("takes the family to what stopped Next, because the button is always on screen", async () => {
    renderAt("/biodata/horoscope");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Birth Time \*/)));
    expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("is not offered once there is a kundli", () => {
    store.dispatch(
      updateHoroscope({ computedKundli: { status: "ready", error: null, result: { rashi: "Kanya" } as never } })
    );
    renderAt("/biodata/horoscope");
    expect(screen.queryByRole("button", { name: "Skip for now" })).toBeNull();
  });

  it("shows a family no engine words or coordinates", () => {
    store.dispatch(updateHoroscope({ birthPlace: "Nashik", birthLatitude: "19.99", birthLongitude: "73.78" }));
    renderAt("/biodata/horoscope");
    expect(document.body.textContent).not.toMatch(/engine|schema|raw birth|sprint|backend|coordinates|19\.99/i);
  });

  it.each(["traditional", "modern", "premium", "split"] as const)(
    "lets the review step finish a %s biodata with no kundli",
    async (template) => {
      store.dispatch(setTemplate(template));
      renderAt("/biodata/review");
      expect(screen.getAllByText("Test Person").length).toBeGreaterThan(0);
      expect(screen.queryByRole("checkbox")).toBeNull(); // Pressing the button is the confirmation.
      fireEvent.click(screen.getByRole("button", { name: "Looks good, continue" }));
      await waitFor(() => expect(screen.getByText("preview page")).toBeTruthy());
    }
  );
});
