import { expect, it } from "vitest";
import { validatePersonalDetails } from "./validation";

const details = {
  fullName: "Test Person",
  dob: "1996-02-03",
  phone: "9000000001",
  email: "",
  religion: "Hindu",
  caste: "",
  height: "5'4\"",
  profession: "Teacher",
  education: "Master's",
  income: "Prefer not to say",
};

it("lets a family leave the email out, but checks one they type", () => {
  expect(validatePersonalDetails(details)).toEqual({});
  expect(validatePersonalDetails({ ...details, email: "  " })).toEqual({});
  expect(validatePersonalDetails({ ...details, email: "family@example.com" })).toEqual({});
  expect(validatePersonalDetails({ ...details, email: "family@" }).email).toBe("Enter a valid email");
});
