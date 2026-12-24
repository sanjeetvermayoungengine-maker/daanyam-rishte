import type { FamilyDetails, HoroscopeDetails, PersonalDetails } from "../store/bioDataSlice";
import { hasResolvedBirthPlace } from "./horoscope";

export type ValidationErrors<T> = Partial<Record<keyof T, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\d{10}$/;

const MIN_BIRTH_YEAR = 1900;

function birthDateError(value: string): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return "Enter a valid date";
  }
  const year = Number(match[1]);
  if (year < MIN_BIRTH_YEAR || new Date(`${value}T00:00:00`) > new Date()) {
    return "Check the year of birth";
  }
  return undefined;
}

export function validatePersonalDetails(values: PersonalDetails): ValidationErrors<PersonalDetails> {
  const errors: ValidationErrors<PersonalDetails> = {};

  if (!values.fullName.trim()) {
    errors.fullName = "Full name is required";
  }

  if (!values.dob) {
    errors.dob = "Date of birth is required";
  } else {
    const dobError = birthDateError(values.dob);
    if (dobError) {
      errors.dob = dobError;
    }
  }

  if (!values.phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (!phonePattern.test(values.phone.trim())) {
    errors.phone = "Enter a 10-digit Indian phone number";
  }

  if (!values.email.trim()) {
    errors.email = "Email is required";
  } else if (!emailPattern.test(values.email.trim())) {
    errors.email = "Enter a valid email";
  }

  if (!values.religion) {
    errors.religion = "Religion is required";
  }

  if (!values.height) {
    errors.height = "Height is required";
  }

  if (!values.profession.trim()) {
    errors.profession = "Profession is required";
  }

  if (!values.education) {
    errors.education = "Education is required";
  }

  if (!values.income) {
    errors.income = "Income range is required";
  }

  return errors;
}

export function validateFamilyDetails(values: FamilyDetails): ValidationErrors<FamilyDetails> {
  const errors: ValidationErrors<FamilyDetails> = {};

  if (!values.fatherName.trim()) {
    errors.fatherName = "Father's name is required";
  }

  if (!values.motherName.trim()) {
    errors.motherName = "Mother's name is required";
  }

  if (!values.familyType) {
    errors.familyType = "Select a family type";
  }

  if (!values.location.trim()) {
    errors.location = "Family location is required";
  }

  return errors;
}

export function validateHoroscopeDetails(values: HoroscopeDetails): ValidationErrors<HoroscopeDetails> {
  const errors: ValidationErrors<HoroscopeDetails> = {};

  if (!values.dob) {
    errors.dob = "Birth date is required";
  } else {
    const dobError = birthDateError(values.dob);
    if (dobError) {
      errors.dob = dobError;
    }
  }

  if (!values.birthTime) {
    errors.birthTime = "Birth time is required";
  }

  if (!values.birthPlace.trim()) {
    errors.birthPlace = "Birth place is required";
  } else if (!hasResolvedBirthPlace(values)) {
    errors.birthPlace = "Choose a suggested place or paste a map link so we can use exact coordinates for the kundli";
  }

  return errors;
}

export function hasErrors<T extends object>(errors: ValidationErrors<T>) {
  return Object.keys(errors).length > 0;
}
