// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const shareApi = vi.hoisted(() => ({
  listSharesApi: vi.fn(),
  fetchShareAnalyticsSummaryApi: vi.fn(),
  fetchPublicShareByToken: vi.fn(),
  createShareApi: vi.fn()
}));
vi.mock("../services/shareApi", () => shareApi);
vi.mock("../analytics/analytics", () => ({ track: () => undefined }));
const auth = vi.hoisted(() => ({ isConfigured: true, isLoading: false, user: { id: "u1" }, session: {}, signOut: async () => undefined }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => auth }));

import { DeleteBioData } from "../components/DeleteBioData";
import { Header } from "../components/Header";
import { MessageModal } from "../components/MessageModal";
import { PdfModal } from "../components/PdfModal";
import { ShareModal } from "../components/ShareModal";
import { TemplateViewModern } from "../components/TemplateView_Modern";
import { TemplateViewPremium } from "../components/TemplateView_Premium";
import { TemplateViewSplit } from "../components/TemplateView_Split";
import { TemplateViewTraditional } from "../components/TemplateView_Traditional";
import { getPdfContent } from "../pdf/pdfContent";
import { getSharePresetPermissions } from "../services/shareService";
import { store } from "../store";
import { defaultBioDataState, replaceBioData, resetBioData, setHeadingLanguage, updatePersonalDetails, type BioDataState } from "../store/bioDataSlice";
import { resetOnboarding, setLanguage, setRole } from "../store/onboardingSlice";
import { BioDataPreview } from "./BioDataPreview";
import { PasteBiodata } from "./BioDataForm/PasteBiodata";
import { Step1PersonalDetails } from "./BioDataForm/Step1_PersonalDetails";
import { Step2Photos } from "./BioDataForm/Step2_Photos";
import { Step3Family } from "./BioDataForm/Step3_Family";
import { Step4Horoscope } from "./BioDataForm/Step4_Horoscope";
import { Step5ChooseTemplate } from "./BioDataForm/Step5_ChooseTemplate";
import { Step6Review } from "./BioDataForm/Step6_Review";
import { Home } from "./Home";
import { AuthScreen } from "./Onboarding/AuthScreen";
import { PublicBioDataView } from "./PublicBioDataView";
import { SharePrivacySettings } from "./SharePrivacySettings";

/** Made up. Everything typed is in Hindi, so any English left on a page is ours. */
const filled: BioDataState = {
  ...defaultBioDataState,
  headingLanguage: "hindi",
  submittedAt: "2026-12-01T00:00:00.000Z",
  personalDetails: {
    fullName: "आशा नमूना", dob: "1998-08-15", phone: "9000000001", email: "", religion: "Hindu", caste: "नमूना",
    height: "5'4\"", profession: "शिक्षिका", education: "Master's", income: "5-10 LPA",
    secondPhone: "9000000002", maritalStatus: "widowed", degree: "बी.एड, नमूना कॉलेज", incomeDetails: "", lookingFor: "अच्छा परिवार", otherDetails: "वज़न: 55 किलो\nसंगीत का शौक"
  },
  photos: { items: [1, 2].map((n) => ({ id: `p${n}`, url: "", name: "नमूना", uploadedAt: "" })), primaryPhotoId: "p1" },
  family: {
    ...defaultBioDataState.family,
    fatherName: "रमेश नमूना", motherName: "सुनीता नमूना", fatherOccupation: "व्यापार", motherOccupation: "गृहिणी",
    familyType: "Joint", location: "जयपुर",
    siblings: [{ id: "s1", name: "अमन", occupation: "", relation: "brother", maritalStatus: "not_married" }]
  },
  horoscope: {
    ...defaultBioDataState.horoscope,
    dob: "1998-08-15", birthTime: "09:30", birthPlace: "जयपुर", selectedBirthPlaceLabel: "जयपुर",
    birthLatitude: "26.9", birthLongitude: "75.8", gotra: "कश्यप", motherGotra: "भारद्वाज", dadiGotra: "वत्स", naniGotra: "गर्ग",
    marsDosha: "unknown",
    computedKundli: {
      status: "ready", error: null,
      result: {
        rashi: "vrischika", nakshatra: "uttara_ashadha", pada: 2, lagna: "tula",
        dashaSummary: "Maha: venus (2024-01-01 to 2044-01-01) | Antar: sun (2026-01-01 to 2027-01-01)",
        generatedAt: "", source: "astro_engine", rawEngineResponse: null,
        engine: { apiVersion: "", engineSemanticVersion: "", schemaVersion: "", ayanamsa: "", houseSystem: "" }
      }
    }
  }
};

const share = {
  id: "s1", token: "t", recipient: "शर्मा परिवार", label: null, shareType: "family", source: "share_dashboard",
  permissions: getSharePresetPermissions("family"), expiryDate: "2099-01-01", createdAt: "2026-12-01",
  status: "active", openCount: 3, lastOpenedAt: "2026-12-02T00:00:00Z", contentKey: "old", showsGallery: false
};

const names = /Rishte|Daanyam|Match Patrika|Google Maps|Google|WhatsApp|Chrome|Safari|PDF|JPG|PNG|MB|English|Asia\/Kolkata|rishte\.daanyam\.in|https?:\S+/g;

function findEnglish(root: ParentNode = document.body): string[] {
  const texts: string[] = [];
  const walk = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode.textContent ?? "");
  root.querySelectorAll("*").forEach((element) =>
    ["aria-label", "placeholder", "alt", "title"].forEach((name) => texts.push(element.getAttribute(name) ?? ""))
  );
  return texts.filter((text) => /[A-Za-z]{2,}/.test(text.replace(names, "")));
}

const show = (page: ReactElement, path = "/dashboard") =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>{page}</MemoryRouter>
    </Provider>
  );

beforeEach(() => {
  store.dispatch(setLanguage("hindi"));
  store.dispatch(setRole("parent"));
  store.dispatch(replaceBioData(filled));
  shareApi.listSharesApi.mockResolvedValue([share, { ...share, id: "s2", status: "revoked", label: "मामा जी" }]);
  shareApi.createShareApi.mockResolvedValue(share);
  shareApi.fetchShareAnalyticsSummaryApi.mockResolvedValue({
    totals: { shares: 2, active: 1, expired: 1, opens: 3, openedShares: 1, uniqueVisitors: 2 },
    opensWindow: { last7Days: 1 },
    bySource: [{ source: "preview_page", opens: 3 }],
    topShares: [{ shareId: "s1", label: "शर्मा परिवार", openCount: 3 }],
    recentActivity: ["share_created", "share_opened", "share_revoked", "permissions_updated"].map((eventType) => ({
      shareId: "s1", label: "शर्मा परिवार", eventType, occurredAt: "2026-12-02T00:00:00Z"
    }))
  });
});
afterEach(cleanup);

describe("in Hindi, no English is left on", () => {
  it.each([
    ["the menu", <Header />],
    ["Personal", <Step1PersonalDetails />],
    ["Photos", <Step2Photos />],
    ["Family", <Step3Family />],
    ["Kundli", <Step4Horoscope />],
    ["Design", <Step5ChooseTemplate />],
    ["Review", <Step6Review />],
    ["the preview", <BioDataPreview />],
    ["the PDF popup", <PdfModal onClose={() => undefined} />],
    ["the WhatsApp message popup", <MessageModal onClose={() => undefined} />],
    ["the home page", <Home />],
    ["the links page", <SharePrivacySettings />]
  ])("%s", async (_name, page) => {
    show(page);
    await act(async () => undefined);
    expect(findEnglish()).toEqual([]);
  });

  it.each([
    ["Personal", <Step1PersonalDetails />],
    ["Family", <Step3Family />],
    ["Kundli", <Step4Horoscope />]
  ])("%s when it is empty and has errors", (_name, page) => {
    store.dispatch(replaceBioData(defaultBioDataState));
    window.HTMLElement.prototype.scrollIntoView = () => undefined;
    show(page);
    fireEvent.click(screen.getByRole("button", { name: "आगे बढ़ें" }));
    expect(document.querySelectorAll(".field-error").length).toBeGreaterThan(2);
    expect(findEnglish()).toEqual([]);
  });

  it("the paste page, before and after it is read", () => {
    show(<PasteBiodata />);
    expect(findEnglish()).toEqual([]);
    const text = "नाम: कोई और\nजन्म तिथि: 04-05-1999\nजन्म समय: 6:15\nपिता: रमेश\nपेशा: दुकान\nवजन: 55\nआधार: 1234 5678 9012\nभाई: 1";
    fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
    fireEvent.click(screen.getByRole("button", { name: "पढ़ें" }));
    expect(screen.getAllByRole("radio").length).toBeGreaterThan(4);
    expect(findEnglish()).toEqual([]);
  });

  it("the share popup, before and after the link is made", async () => {
    show(<ShareModal isOpen onClose={() => undefined} />);
    expect(findEnglish()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "लिंक बनाएँ" }));
    await screen.findByText("आपका लिंक तैयार है");
    expect(findEnglish()).toEqual([]);
  });

  it("the delete question", () => {
    show(<DeleteBioData onDeleted={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "मेरा बायोडाटा मिटाएँ" }));
    expect(findEnglish()).toEqual([]);
  });

  it.each([
    ["family", {}],
    ["horoscope_only", {}],
    ["horoscope_only", { horoscope: { ...defaultBioDataState.horoscope, gotra: "कश्यप" } }],
    ["prospect", {}]
  ] as const)("a %s link", async (shareType, changes) => {
    const permissions = { ...getSharePresetPermissions(shareType), viewContact: true };
    const photos = { ...filled.photos, gallery: true };
    shareApi.fetchPublicShareByToken.mockResolvedValue({
      share: { ...share, shareType, permissions },
      bioData: { ...filled, photos, ...changes }
    });
    show(<Routes><Route path="/share/:token" element={<PublicBioDataView />} /></Routes>, "/share/t");
    await screen.findByText("साझा किया गया बायोडाटा");
    expect(findEnglish()).toEqual([]);
  });

  it.each(["expired", "revoked", "not_found"])("a link that is %s", async (code) => {
    shareApi.fetchPublicShareByToken.mockRejectedValue({ code });
    show(<Routes><Route path="/share/:token" element={<PublicBioDataView />} /></Routes>, "/share/t");
    await screen.findByRole("heading");
    expect(findEnglish()).toEqual([]);
  });
});

describe("the biodata's own headings", () => {
  const templates = [TemplateViewTraditional, TemplateViewModern, TemplateViewPremium, TemplateViewSplit];

  it("follow the biodata, not the person reading", () => {
    store.dispatch(setLanguage("english"));
    for (const Template of templates) {
      const { container, unmount } = render(<Template bioData={filled} />);
      expect(findEnglish(container)).toEqual([]);
      expect(container.textContent).toMatch(/पिता.*मांगलिक/s);
      unmount();
    }
    store.dispatch(setLanguage("hindi"));
    for (const Template of templates) {
      const { container, unmount } = render(<Template bioData={{ ...filled, headingLanguage: undefined }} />);
      expect(container.textContent).toMatch(/Date of Birth.*Father.*Uttara Ashadha/s);
      expect(container.textContent).not.toMatch(/जन्म|पिता/);
      unmount();
    }
  });

  it("are the same in the PDF", () => {
    const text = (headingLanguage?: "hindi") =>
      JSON.stringify(getPdfContent({ ...filled, headingLanguage }, getSharePresetPermissions("family")));
    expect(text("hindi")).toMatch(/विवाह बायोडाटा.*28 वर्ष|विवाह बायोडाटा/);
    expect(text("hindi")).toContain("महादशा: शुक्र");
    expect(text()).toContain("Vivah Biodata");
    expect(text()).toContain("Maha: Venus");
  });

  it("are chosen on the design step and change nothing the family typed or picked", () => {
    store.dispatch(replaceBioData({ ...filled, headingLanguage: undefined }));
    show(<Step5ChooseTemplate />);
    expect(screen.getByRole("button", { name: "English" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "हिंदी" }));
    expect(store.getState().bioData).toEqual(filled);
    act(() => void store.dispatch(setHeadingLanguage("english")));
    expect(document.body.textContent).toContain("Date of Birth");
  });
});

describe("the form in Hindi", () => {
  it("still stores answers in English, so the biodata can be shown in either language", () => {
    show(<Step1PersonalDetails />);
    fireEvent.change(screen.getByLabelText(/धर्म/), { target: { value: "Jain" } });
    expect(store.getState().bioData.personalDetails.religion).toBe("Jain");
    expect(screen.getByRole("option", { name: "जैन", selected: true })).toBeTruthy();
  });
});

describe("the language switch", () => {
  it("names the other language and changes the page at once", () => {
    show(<Header />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("button", { name: "Menu" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "हिंदी" }));
    expect(screen.getByRole("button", { name: "मेनू" })).toBeTruthy();
    expect(window.localStorage.getItem("rishte:language")).toBe("hindi");
  });

  it("shows English to a family who signed up in Tamil, and is not on pages that are only in English", () => {
    store.dispatch(setLanguage("tamil"));
    const { unmount } = show(<Header />);
    expect(screen.getByRole("button", { name: "Menu" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "हिंदी" })).toBeTruthy();
    unmount();
    show(<Header />, "/about");
    expect(screen.queryByRole("button", { name: "हिंदी" })).toBeNull();
  });
});

describe("a family opening a link", () => {
  const openLink = async (headingLanguage?: "hindi" | "english") => {
    shareApi.fetchPublicShareByToken.mockResolvedValue({ share, bioData: { ...filled, headingLanguage } });
    const view = show(
      <>
        <Header />
        <Routes><Route path="/share/:token" element={<PublicBioDataView />} /></Routes>
      </>,
      "/share/t"
    );
    await screen.findByText("आशा नमूना", { selector: "h1" });
    return view;
  };
  const reader = () => store.getState().onboarding;

  beforeEach(() => {
    store.dispatch(resetOnboarding());
    window.localStorage.removeItem("rishte:language");
  });

  it("reads a Hindi biodata on a Hindi page when they never chose a language, and nothing is chosen for them", async () => {
    const { unmount } = await openLink("hindi");
    expect(findEnglish()).toEqual([]);
    expect(screen.getByRole("button", { name: "कुंडली मिलाएँ" })).toBeTruthy();
    expect(reader().language).toBeNull();
    expect(window.localStorage.getItem("rishte:language")).toBeNull();
    unmount();
    expect(reader().sharedPageLanguage).toBeNull();
  });

  it.each(["english", undefined] as const)("reads a biodata with %s headings on an English page", async (headings) => {
    await openLink(headings);
    expect(screen.getByRole("button", { name: "Check the match" })).toBeTruthy();
  });

  it.each([["english", "Shared biodata", "hindi"], ["tamil", "Shared biodata", "hindi"], ["hindi", "साझा किया गया बायोडाटा", "english"]] as const)(
    "keeps their own choice of %s",
    async (language, title, headings) => {
      store.dispatch(setLanguage(language));
      await openLink(headings);
      expect(screen.getByText(title)).toBeTruthy();
    }
  );

  it("can switch to English, which is then their choice", async () => {
    await openLink("hindi");
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByText("Shared biodata")).toBeTruthy();
    expect(reader().language).toBe("english");
  });
});

describe("the headings of a new biodata", () => {
  const headings = () => store.getState().bioData.headingLanguage;
  const type = (fullName: string) => store.dispatch(updatePersonalDetails({ fullName }));
  beforeEach(() => void store.dispatch(resetBioData()));

  it.each([["hindi", "hindi"], ["english", undefined], ["tamil", undefined]] as const)(
    "start from a form in %s",
    (language, expected) => {
      store.dispatch(setLanguage(language));
      type("आशा");
      expect(headings()).toBe(expected);
    }
  );

  it("stay as they are once the biodata is started, whatever the form changes to", () => {
    type("आशा");
    store.dispatch(setLanguage("english"));
    type("आशा नमूना");
    expect(headings()).toBe("hindi");
  });

  it("stay as the family chose before typing anything", () => {
    store.dispatch(setHeadingLanguage("english"));
    type("आशा");
    expect(headings()).toBe("english");
  });

  it.each([["finished", "2026-12-01T00:00:00.000Z"], ["started", null]])("never change on one that is %s", (_name, submittedAt) => {
    store.dispatch(replaceBioData({ ...filled, submittedAt, headingLanguage: undefined }));
    expect(headings()).toBeUndefined();
    type("नया नाम");
    expect(headings()).toBeUndefined();
  });
});

describe("Prefer not to say", () => {
  const withIncome = (income: string): BioDataState => ({ ...filled, personalDetails: { ...filled.personalDetails, income } });

  it.each([TemplateViewTraditional, TemplateViewModern, TemplateViewPremium, TemplateViewSplit])(
    "leaves income out of the design, and any other answer stays (%#)",
    (Template) => {
      const { container, rerender } = render(<Template bioData={withIncome("Prefer not to say")} />);
      expect(container.textContent).not.toMatch(/आय|बताना नहीं/);
      rerender(<Template bioData={withIncome("5-10 LPA")} />);
      expect(container.textContent).toContain("आय5-10 लाख सालाना");
    }
  );

  it("leaves it out of the PDF, and stays chosen in the form", () => {
    const pdf = (income: string) => JSON.stringify(getPdfContent(withIncome(income), getSharePresetPermissions("family")));
    expect(pdf("Prefer not to say")).not.toMatch(/"आय"|बताना नहीं/);
    expect(pdf("5-10 LPA")).toContain('"आय"');
    store.dispatch(replaceBioData(withIncome("Prefer not to say")));
    show(<Step1PersonalDetails />);
    expect(screen.getByRole("option", { name: "बताना नहीं चाहते", selected: true })).toBeTruthy();
  });
});

it.each([
  ["english", "Terms", "By continuing you agree to our Terms."],
  ["hindi", "शर्तों", "आगे बढ़कर आप हमारी शर्तों से सहमत होते हैं।"],
  ["tamil", "விதிமுறைகளை", "தொடர்வதன் மூலம் எங்கள் விதிமுறைகளை ஏற்கிறீர்கள்."]
] as const)("sign-up in %s links the Terms in a new tab", (language, name, sentence) => {
  store.dispatch(setLanguage(language));
  show(<AuthScreen />);
  const link = screen.getByRole("link", { name });
  expect([link.getAttribute("href"), link.getAttribute("target")]).toEqual(["https://daanyam.in/terms", "_blank"]);
  expect(link.parentElement?.textContent).toBe(sentence);
});

describe("the details families add in their own words", () => {
  const designs = [TemplateViewTraditional, TemplateViewModern, TemplateViewPremium, TemplateViewSplit];
  const added = ["जीवनसाथी का देहांत हो चुका है", "बी.एड, नमूना कॉलेज", "अच्छा परिवार", "वज़न: 55 किलो\nसंगीत का शौक"];

  it.each(designs)("are in every design, as plain text, and absent when empty (%#)", (Design) => {
    const { container, rerender } = render(<Design bioData={filled} />);
    for (const value of added) expect(container.textContent).toContain(value);
    expect(container.textContent).not.toContain("9000000002");
    const typed = { ...filled.personalDetails, degree: "<img src=x>", lookingFor: "", otherDetails: "", maritalStatus: "" as const };
    rerender(<Design bioData={{ ...filled, personalDetails: typed }} />);
    expect(container.querySelector("img[src=x]")).toBeNull();
    expect(container.textContent).toContain("<img src=x>");
    expect(container.textContent).not.toMatch(/कैसा रिश्ता|अन्य जानकारी|वैवाहिक/);
  });

  it("are in the PDF, with the second phone only beside the first", () => {
    const pdf = (viewContact: boolean) => JSON.stringify(getPdfContent(filled, { ...getSharePresetPermissions("family"), viewContact }));
    for (const value of added) expect(pdf(false)).toContain(JSON.stringify(value).slice(1, -1));
    expect(pdf(false)).not.toMatch(/9000000001|9000000002/);
    expect(pdf(true)).toMatch(/9000000001.*9000000002/);
  });

  it("show both phone numbers on a link only when contact is on", async () => {
    const openWith = async (viewContact: boolean) => {
      shareApi.fetchPublicShareByToken.mockResolvedValue({ share: { ...share, permissions: { ...share.permissions, viewContact } }, bioData: filled });
      const view = show(<Routes><Route path="/share/:token" element={<PublicBioDataView />} /></Routes>, "/share/t");
      await screen.findByText("आशा नमूना", { selector: "h1" });
      const calls = [...document.querySelectorAll("a[href^='tel:']")].map((link) => link.getAttribute("href"));
      view.unmount();
      return calls;
    };
    expect(await openWith(true)).toEqual(["tel:+919000000001", "tel:+919000000002"]);
    expect(await openWith(false)).toEqual([]);
  });

  it("are optional in the form, a saved height stays, and Other asks for the income", () => {
    const height = "6'1\"+";
    store.dispatch(replaceBioData({ ...filled, personalDetails: { ...filled.personalDetails, height, income: "Other" } }));
    show(<Step1PersonalDetails />);
    const heights = screen.getAllByRole("option").map((option) => (option as HTMLOptionElement).value);
    expect(heights).toEqual(expect.arrayContaining(["6'1\"", "6'6\"", height]));
    expect((document.querySelector("[name=height]") as HTMLSelectElement).value).toBe(height);
    const required = [...document.querySelectorAll(".form-field")].filter((field) => field.textContent?.includes("*"));
    expect(required.map((field) => field.querySelector("[name]")?.getAttribute("name"))).toEqual([
      "fullName", "dob", "phone", "religion", "height", "profession", "education", "income", "incomeDetails"
    ]);
    fireEvent.submit(document.querySelector("form")!);
    expect(screen.getByText("आय लिखें, या “बताना नहीं चाहते” चुनें")).toBeTruthy();
  });
});

it("the share popup does not promise an income the biodata leaves out", () => {
  const openShare = (income: string) => {
    store.dispatch(replaceBioData({ ...filled, personalDetails: { ...filled.personalDetails, income } }));
    const view = show(<ShareModal isOpen onClose={() => undefined} />);
    const text = view.container.textContent;
    view.unmount();
    return text;
  };
  expect(openShare("5-10 LPA")).toContain("जन्म तिथि और आय के साथ");
  expect(openShare("Prefer not to say")).not.toContain("आय के साथ");
});
