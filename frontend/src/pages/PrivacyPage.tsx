import { Link } from "react-router-dom";
import { SEOHead } from "../seo/SEOHead";
import { getSeoForPath } from "../seo/routes";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div style={{ marginBottom: 40 }}>
    <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.4rem", fontWeight: 600, marginBottom: 12, color: "#1a1208" }}>
      {title}
    </h2>
    <div style={{ lineHeight: 1.8, color: "#3a3028" }}>{children}</div>
  </div>
);

export function PrivacyPage() {
  return (
    <section className="page-shell" style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px 80px" }}>
      <SEOHead route={getSeoForPath("/privacy")} />
      <Link to="/" className="button button--secondary" style={{ marginBottom: 32, display: "inline-flex" }}>
        ← Back to Rishte
      </Link>

      <p className="eyebrow">Legal</p>
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "2.4rem", fontWeight: 600, marginBottom: 8 }}>
        Privacy Policy
      </h1>
      <p className="muted-text" style={{ marginBottom: 40 }}>
        Last updated: 25 December 2026 · Applies to rishte.daanyam.in
      </p>

      <Section title="Who we are">
        <p>
          Rishte is operated by Daanyam (referred to as "we", "us", or "our"). We provide a private marriage biodata creation and sharing platform at <strong>rishte.daanyam.in</strong>. Our contact address is <a href="mailto:hello@daanyam.in" style={{ color: "var(--gold-800)" }}>hello@daanyam.in</a>.
        </p>
      </Section>

      <Section title="What data we collect">
        <p style={{ marginBottom: 12 }}>When you use Rishte, we may collect:</p>
        <ul style={{ paddingLeft: 20, marginBottom: 12 }}>
          <li style={{ marginBottom: 8 }}><strong>Biodata information</strong> — name, date of birth, religion, caste, gotra (also the mother's, dadi's and nani's, if you add them), horoscope details (birth time &amp; place, rashi, nakshatra), family names and occupations, siblings and whether they are married, education, profession, income, photos, and contact details (email and home address are optional). You provide this voluntarily to create your biodata. Once you sign in, we save it to your account as you type, with its photos, even if you never share it.</li>
          <li style={{ marginBottom: 8 }}><strong>Account information</strong> — your phone number, or your Google account's name and email if you sign in with Google. We do not store passwords.</li>
          <li style={{ marginBottom: 8 }}><strong>Usage data</strong> — when each share link is created, changed, opened or ended, so you can see this on your Shares page. For each opening we also keep the browser type, the page it was opened from and a scrambled form of the IP address, which we use to count visitors.</li>
          <li style={{ marginBottom: 8 }}><strong>Anonymous usage statistics</strong> — which pages are opened and a few actions: starting, signing in, finishing a biodata, creating or sending a link, playing the video on the homepage, downloading a PDF, opening a shared biodata, checking a kundli match (that it was checked, never the birth details or the result), and tapping "check the match" or "make your own". With these we record the type of share link, the template chosen, whether a photo or kundli was added (yes or no), the sign-in method, basic browser and device type, and the site or campaign that brought you here. We never include names, phone numbers, emails, photos, birth details, recipient names or anything else written in a biodata. Private share links are removed before anything is sent.</li>
          <li style={{ marginBottom: 8 }}><strong>Device &amp; browser data</strong> — standard server logs (IP address, user agent, timestamps) retained for up to 30 days for security purposes.</li>
        </ul>
        <p>We do not use third-party advertising trackers, social media pixels, or behavioural profiling tools.</p>
      </Section>

      <Section title="How we use your data">
        <p style={{ marginBottom: 12 }}>We use your data solely to:</p>
        <ul style={{ paddingLeft: 20 }}>
          <li style={{ marginBottom: 8 }}>Display your biodata to recipients you explicitly share it with via private links.</li>
          <li style={{ marginBottom: 8 }}>Sign you in, with an OTP or with Google.</li>
          <li style={{ marginBottom: 8 }}>Generate horoscope details using Daanyam's Vedic astrology engine.</li>
          <li style={{ marginBottom: 8 }}>Show you view-tracking information for your own share links.</li>
          <li style={{ marginBottom: 8 }}>Count how many families create, share and open biodatas, so we can improve Rishte.</li>
        </ul>
        <p style={{ marginTop: 12 }}>We never sell, rent, or share your personal data with third parties for marketing purposes.</p>
      </Section>

      <Section title="Where your biodata is kept">
        <p style={{ marginBottom: 12 }}>
          Your biodata is kept in two places: in your browser, and, once you sign in, on our servers in your account. This is so that a new phone or a cleared browser does not lose it. Nobody else can open the one in your account.
        </p>
        <p>
          Each link you share has its own copy of your biodata. When you change your biodata, we ask whether to update the links you have shared. They change only if you say yes.
        </p>
      </Section>

      <Section title="Who sees your biodata">
        <p>
          Your biodata is <strong>not public</strong>. Other families can open it only with a private link. Anyone who has the link can open it, so a family can pass it on. Each link can be configured to show or hide sections (photo, horoscope, contact details). You can revoke any link at any time, immediately preventing further access. Daanyam staff can access your biodata only for support purposes when you request it.
        </p>
        <p style={{ marginTop: 12 }}>
          You can also download your biodata as a PDF, and choose what it shows. The PDF is made in your browser, and we do not keep a copy. A PDF can be forwarded and can't be taken back, even if you delete your biodata or your account.
        </p>
      </Section>

      <Section title="Checking a kundli match">
        <p style={{ marginBottom: 12 }}>
          If your link shows a horoscope, the family who opens it can check the kundli match with their child. We use the birth date, time and place saved in your biodata to work out the score. The result shows the gun milan score, Nadi dosha, Manglik compatibility and a short summary, never your birth details. To stop this, turn off the horoscope for that link or end the link.
        </p>
        <p>
          If you check a match, we use your child's birth details once to work out the result. We do not save them, use them for statistics or show them to the other family. The town you search for passes through our place search, so it may appear in the standard server logs described above.
        </p>
      </Section>

      <Section title="Sensitive data">
        <p>
          Biodata for marriage purposes necessarily includes sensitive personal information: religion, caste, date of birth, birth place and time, and family details. We store this data encrypted at rest in Supabase (hosted on AWS in Tokyo, Japan). We do not process this data for profiling, matching, or any purpose beyond the features you explicitly use. You can delete your biodata yourself at any time, and you can ask us to delete your account and everything in it.
        </p>
      </Section>

      <Section title="Data retention">
        <p>
          We keep your biodata, shared or not, until you delete it or your account. "Delete my biodata", at the bottom of your Home page, removes it from our database straight away, with its photos, every link you have shared and the record of when those links were opened. It also removes it from the browser you are using. Copies in our database backups go when those backups expire. Your account itself stays, because it is also your Daanyam account.
        </p>
        <p style={{ marginTop: 12 }}>
          If you ask us to delete your account, all biodata, photos, and share links are permanently deleted within 30 days. Server logs are purged after 30 days.
        </p>
      </Section>

      <Section title="Your rights">
        <p style={{ marginBottom: 12 }}>You have the right to:</p>
        <ul style={{ paddingLeft: 20 }}>
          <li style={{ marginBottom: 8 }}><strong>Access</strong> all data we hold about you.</li>
          <li style={{ marginBottom: 8 }}><strong>Correct</strong> any inaccurate data. You can edit your biodata in the app. When you do, we ask whether to update the links you have already shared.</li>
          <li style={{ marginBottom: 8 }}><strong>Delete</strong> your biodata yourself, or ask us to delete your account and all data.</li>
          <li style={{ marginBottom: 8 }}><strong>Restrict</strong> or object to processing.</li>
          <li style={{ marginBottom: 8 }}><strong>Portability</strong> — download your biodata as a PDF, or ask us for a copy of all your data.</li>
        </ul>
        <p>To exercise any of these rights, email <a href="mailto:hello@daanyam.in" style={{ color: "var(--gold-800)" }}>hello@daanyam.in</a>. We will respond within 7 business days.</p>
      </Section>

      <Section title="Analytics">
        <p>
          We use PostHog, on its EU servers, for these statistics. PostHog sets no cookies and saves nothing on your device. The two small items we keep in your browser for these statistics are listed under Cookies and browser storage. PostHog uses a random ID that is forgotten when you close or reload the page, so it cannot recognise you on a later visit. We do not record your screen, track every click, or connect these statistics to your account. As with any website request, your IP address reaches PostHog; we have set it not to store the address or use it to find your location.
        </p>
      </Section>

      <Section title="Cookies and browser storage">
        <p>
          We do not use advertising, analytics or third-party tracking cookies. Your browser stores your sign-in session, a copy of your biodata and your chosen language, so you stay signed in and don't lose your work. During Google sign-in it also keeps your language, role and dharm choices in the open tab, so you return to the same step; they are removed when you return. Until you close the tab, it also keeps the campaign that first brought you here and, during Google sign-in, a short marker that sign-in has started. We use the campaign and the marker only for the statistics above.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          We will notify you of material changes to this policy by posting a notice on the app and updating the "Last updated" date above. Continued use of Rishte after changes constitutes acceptance of the revised policy.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about this policy? <Link to="/contact" style={{ color: "var(--gold-800)" }}>Contact us</Link> or email <a href="mailto:hello@daanyam.in" style={{ color: "var(--gold-800)" }}>hello@daanyam.in</a>.
        </p>
      </Section>
    </section>
  );
}
