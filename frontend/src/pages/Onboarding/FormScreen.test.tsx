// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { store } from "../../store";
import { resetBioData, updateHoroscope } from "../../store/bioDataSlice";
import { Step1PersonalDetails } from "../BioDataForm/Step1_PersonalDetails";
import { Step3Family } from "../BioDataForm/Step3_Family";
import { Step4Horoscope } from "../BioDataForm/Step4_Horoscope";
import { FormScreen } from "./FormScreen";

beforeEach(() => {
  window.scrollTo = () => {};
  store.dispatch(resetBioData());
});
afterEach(cleanup);

function show(screenElement: React.ReactElement) {
  cleanup();
  return render(
    <Provider store={store}>
      <MemoryRouter>{screenElement}</MemoryRouter>
    </Provider>
  ).container;
}

function type(placeholder: string, value: string) {
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
}

const openTab = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const valueOf = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLInputElement>(`[name="${name}"]`)?.value;

describe("sign-up form", () => {
  it("fills the full biodata with every answer, whichever tab it was typed in", () => {
    const form = show(<FormScreen />);
    type("e.g. Priya Sharma", "Asha Testwala");
    fireEvent.change(form.querySelector('input[type="date"]')!, { target: { value: "1996-02-03" } });
    type("e.g. Mumbai, Maharashtra", "Nashik");
    openTab(/Family/);
    type("e.g. Rakesh Sharma", "Ravi Testwala");
    type("e.g. Sunita Sharma", "Meena Testwala");
    openTab(/Lineage/);
    type("e.g. Brahmin (Saraswat)", "Test community");
    type("e.g. Kashyap", "Kashyap");
    openTab(/Personal/);
    expect((screen.getByPlaceholderText("e.g. Mumbai, Maharashtra") as HTMLInputElement).value).toBe("Nashik");
    fireEvent.click(screen.getByRole("button", { name: /Save Biodata/ }));

    const personal = show(<Step1PersonalDetails />);
    expect(valueOf(personal, "fullName")).toBe("Asha Testwala");
    expect(valueOf(personal, "dob")).toBe("1996-02-03");
    expect(valueOf(personal, "caste")).toBe("Test community");

    const family = show(<Step3Family />);
    expect(valueOf(family, "location")).toBe("Nashik");
    expect(valueOf(family, "fatherName")).toBe("Ravi Testwala");
    expect(valueOf(family, "motherName")).toBe("Meena Testwala");

    expect(valueOf(show(<Step4Horoscope />), "gotra")).toBe("Kashyap");
  });

  it("keeps answers already in the biodata when they are not changed", () => {
    store.dispatch(updateHoroscope({ gotra: "Kashyap" }));
    const form = show(<FormScreen />);
    type("e.g. Priya Sharma", "Asha Testwala");
    fireEvent.change(form.querySelector('input[type="date"]')!, { target: { value: "1996-02-03" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Biodata/ }));
    expect(store.getState().bioData.horoscope.gotra).toBe("Kashyap");
  });
});
