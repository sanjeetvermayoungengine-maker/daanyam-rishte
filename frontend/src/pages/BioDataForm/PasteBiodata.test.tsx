// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { store } from "../../store";
import { addSibling, replaceBioData, resetBioData, updateHoroscope, updatePersonalDetails, updateSibling } from "../../store/bioDataSlice";
import { PasteBiodata } from "./PasteBiodata";
import { Step1PersonalDetails } from "./Step1_PersonalDetails";

const fetchSpy = vi.fn();

beforeEach(() => {
  window.scrollTo = () => undefined;
  vi.stubGlobal("fetch", fetchSpy);
  window.localStorage.clear();
  store.dispatch(resetBioData());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const paste = (text: string) => {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/biodata/paste"]}>
        <Routes>
          <Route path="/biodata/paste" element={<PasteBiodata />} />
          <Route path="/biodata/personal" element={<Step1PersonalDetails />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Read it" }));
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Use these details" }));
const pick = (question: string | RegExp, answer: string) => fireEvent.click(within(screen.getByRole("group", { name: question })).getByRole("radio", { name: answer }));
const person = () => store.getState().bioData.personalDetails;

it("saves nothing until the family says so, and then only what is ticked", () => {
  paste("Name: Asha Sharma\nCaste: Example\nGotra: Garg\nBrother: 1, married");
  expect(person().fullName).toBe("");
  fireEvent.click(screen.getByRole("checkbox", { name: /Caste/ }));
  save();
  expect(person()).toMatchObject({ fullName: "Asha Sharma", caste: "" });
  expect(store.getState().bioData.horoscope.gotra).toBe("Garg");
  expect(store.getState().bioData.family.siblings).toMatchObject([{ relation: "brother", maritalStatus: "married" }]);
  expect(screen.getByRole("status").textContent).toContain("Your details are filled in.");
});

it("leaves an unanswered question empty, and saves the answer when there is one", () => {
  paste("Name: Asha\nDOB: 04-05-1999");
  expect(screen.getByRole("status").textContent).toContain("Questions without an answer: 1");
  save();
  expect(person().dob).toBe("");
  cleanup();
  paste("DOB: 04-05-1999");
  pick("Date of Birth", "4 May 1999");
  save();
  expect(person().dob).toBe("1999-05-04");
  expect(store.getState().bioData.horoscope.dob).toBe("1999-05-04");
});

it("keeps what is already filled in unless the family picks the new one", () => {
  store.dispatch(updatePersonalDetails({ fullName: "Asha S", income: "5-10 LPA", caste: "Example" }));
  store.dispatch(addSibling());
  store.dispatch(updateSibling({ id: store.getState().bioData.family.siblings[0].id, updates: { name: "Aman" } }));
  const text = "Name: Asha Sharma\nIncome: 12 lakh\nCaste: example\nSister: Riya";
  paste(text);
  expect(screen.queryByText("Caste")).toBeNull();
  save();
  expect(person()).toMatchObject({ fullName: "Asha S", income: "5-10 LPA", incomeDetails: "" });
  expect(store.getState().bioData.family.siblings[0].name).toBe("Aman");
  cleanup();
  paste(text);
  pick("Full Name", "Use: Asha Sharma");
  pick("Income", "Use: 12 lakh");
  pick("Siblings", "Use: Riya, sister");
  save();
  expect(person()).toMatchObject({ fullName: "Asha Sharma", income: "Other", incomeDetails: "12 lakh" });
  expect(store.getState().bioData.family.siblings).toMatchObject([{ name: "Riya", relation: "sister" }]);
});

it("says so when an answer would replace something", () => {
  store.dispatch(updatePersonalDetails({ profession: "Teacher" }));
  paste("Father: Ramesh Sharma\nOccupation: Business");
  pick(/What is “Business”/, "Father's Occupation");
  expect(screen.getByRole("radio", { name: "Profession, instead of Teacher" })).toBeTruthy();
  save();
  expect(person().profession).toBe("Teacher");
  expect(store.getState().bioData.family.fatherOccupation).toBe("Business");
});

it("adds lines to Other details after the ones already there, but never a long number", () => {
  store.dispatch(updatePersonalDetails({ otherDetails: "Likes music" }));
  paste("Weight: 55 kg\nBlood group: B+\nAadhaar: 1234 5678 9012");
  expect(screen.getAllByRole("button", { name: "Add to “Other details”" })).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Add all to “Other details”" }));
  save();
  expect(person().otherDetails).toBe("Likes music\nWeight: 55 kg\nBlood group: B+");
});

it("forgets the old place on the map when the birth place changes", () => {
  store.dispatch(updateHoroscope({ birthPlace: "Agra", selectedBirthPlaceLabel: "Agra, India", birthLatitude: "27", birthLongitude: "78" }));
  paste("Birth place: Jaipur");
  pick("Birth Place", "Use: Jaipur");
  save();
  expect(store.getState().bioData.horoscope).toMatchObject({ birthPlace: "Jaipur", selectedBirthPlaceLabel: "", birthLatitude: "", birthLongitude: "" });
});

it("never stores or sends the pasted text, and shows it as plain text", () => {
  store.dispatch(replaceBioData(store.getState().bioData));
  paste("Name: Asha\n<img src=x> a private family remark");
  expect(document.querySelector("li img")).toBeNull();
  save();
  expect(JSON.stringify({ ...window.localStorage })).toContain("Asha");
  expect(JSON.stringify({ ...window.localStorage })).not.toContain("private family remark");
  expect(JSON.stringify(store.getState())).not.toContain("private family remark");
  expect(fetchSpy).not.toHaveBeenCalled();
});
