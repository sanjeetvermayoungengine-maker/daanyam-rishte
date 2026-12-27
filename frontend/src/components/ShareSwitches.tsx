import type { ContactName } from "../services/shareService";
import type { SharePermissions } from "../store/bioDataSlice";
import { SharePermissionToggle } from "./SharePermissionToggle";
import { useText } from "../i18n/useText";

type ShareSwitchesProps = {
  permissions: SharePermissions;
  onChange: (id: keyof SharePermissions, checked: boolean) => void;
};

export function ContactSwitch({
  permissions,
  onChange,
  contactName = "phone and email",
}: ShareSwitchesProps & { contactName?: ContactName }) {
  const t = useText();
  return (
    <SharePermissionToggle
      id="viewContact"
      label={t("Show my {contact}", { contact: t(contactName) })}
      description={t("Hidden unless you turn this on.")}
      checked={permissions.viewContact}
      onChange={onChange}
    />
  );
}

/** Every other switch, for a family who wants to pick exactly what a link shows. */
export function ExactSwitches({ permissions, onChange, showsIncome = true }: ShareSwitchesProps & { showsIncome?: boolean }) {
  const t = useText();
  const kundliDecides = !permissions.viewHoroscopeSummary || permissions.viewDetailedKundli;

  return (
    <details className="share-more">
      <summary>{t("Choose exactly what to show")}</summary>
      <div className="permission-list permission-list--grid share-more__body">
        <SharePermissionToggle
          id="viewBasic"
          label={t("Personal and family details")}
          description={t(showsIncome ? "With date of birth and income." : "With date of birth.")}
          checked={permissions.viewBasic}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewPhotos"
          label={t("Photos")}
          description={t("The photos you added.")}
          checked={permissions.viewPhotos}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewHoroscopeSummary"
          label={t("Horoscope summary")}
          description={t("Rashi, nakshatra, gotras and Mars dosha.")}
          checked={permissions.viewHoroscopeSummary}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewHoroscopeBirthDetails"
          label={t("Birth details")}
          description={t("Birth date, time and place.")}
          checked={permissions.viewHoroscopeBirthDetails}
          disabled={kundliDecides}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewHoroscopeDasha"
          label={t("Dasha")}
          description={t("The dasha, without the full kundli.")}
          checked={permissions.viewHoroscopeDasha}
          disabled={kundliDecides}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewDetailedKundli"
          label={t("Full kundli")}
          description={t("With lagna, pada and dasha.")}
          checked={permissions.viewDetailedKundli}
          onChange={onChange}
        />
      </div>
    </details>
  );
}
