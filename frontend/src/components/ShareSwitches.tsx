import type { ContactName } from "../services/shareService";
import type { SharePermissions } from "../store/bioDataSlice";
import { SharePermissionToggle } from "./SharePermissionToggle";

type ShareSwitchesProps = {
  permissions: SharePermissions;
  onChange: (id: keyof SharePermissions, checked: boolean) => void;
};

export function ContactSwitch({
  permissions,
  onChange,
  contactName = "phone and email",
}: ShareSwitchesProps & { contactName?: ContactName }) {
  return (
    <SharePermissionToggle
      id="viewContact"
      label={`Show my ${contactName}`}
      description="Hidden unless you turn this on."
      checked={permissions.viewContact}
      onChange={onChange}
    />
  );
}

/** Every other switch, for a family who wants to pick exactly what a link shows. */
export function ExactSwitches({ permissions, onChange }: ShareSwitchesProps) {
  const kundliDecides = !permissions.viewHoroscopeSummary || permissions.viewDetailedKundli;

  return (
    <details className="share-more">
      <summary>Choose exactly what to show</summary>
      <div className="permission-list permission-list--grid share-more__body">
        <SharePermissionToggle
          id="viewBasic"
          label="Personal and family details"
          description="With date of birth and income."
          checked={permissions.viewBasic}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewPhotos"
          label="Photos"
          description="The photos you added."
          checked={permissions.viewPhotos}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewHoroscopeSummary"
          label="Horoscope summary"
          description="Rashi, nakshatra, gotras and Mars dosha."
          checked={permissions.viewHoroscopeSummary}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewHoroscopeBirthDetails"
          label="Birth details"
          description="Birth date, time and place."
          checked={permissions.viewHoroscopeBirthDetails}
          disabled={kundliDecides}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewHoroscopeDasha"
          label="Dasha"
          description="The dasha, without the full kundli."
          checked={permissions.viewHoroscopeDasha}
          disabled={kundliDecides}
          onChange={onChange}
        />
        <SharePermissionToggle
          id="viewDetailedKundli"
          label="Full kundli"
          description="With lagna, pada and dasha."
          checked={permissions.viewDetailedKundli}
          onChange={onChange}
        />
      </div>
    </details>
  );
}
