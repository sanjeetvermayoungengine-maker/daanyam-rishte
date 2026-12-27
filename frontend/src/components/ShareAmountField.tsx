import {
  describeShareAmount,
  getShareAmount,
  getSharePresetPermissions,
  shareAmountOptions,
  type ContactName
} from "../services/shareService";
import type { HoroscopeDetails, SharePermissions, ShareType } from "../store/bioDataSlice";
import { getComputedKundli } from "../utils/horoscope";
import type { TextKey } from "../i18n/text";
import { useText } from "../i18n/useText";

type ShareAmountFieldProps = {
  permissions: SharePermissions;
  horoscope: HoroscopeDetails;
  contactName: ContactName;
  /** Fewer amounts, in other words, where that fits better. */
  choices?: Array<{ shareType: ShareType; label: TextKey }>;
  onChange: (permissions: SharePermissions, shareType: ShareType) => void;
};

/** The same three amounts for a link and for a PDF. Phone and email are a separate choice. */
export function ShareAmountField({ permissions, horoscope, contactName, choices, onChange }: ShareAmountFieldProps) {
  const t = useText();
  const amount = getShareAmount(permissions);
  const options: Array<{ shareType: ShareType; label?: TextKey }> = choices ?? shareAmountOptions.map(({ shareType }) => ({ shareType }));
  const isOwnMix = !options.some((option) => option.shareType === amount);

  return (
    <fieldset className="share-amount">
      <legend>{t("How much should they see?")}</legend>
      {options.map(({ shareType, label }) => (
        <label
          key={shareType}
          className={amount === shareType ? "share-amount__option share-amount__option--active" : "share-amount__option"}
        >
          <input
            type="radio"
            name="share-amount"
            checked={amount === shareType}
            onChange={() =>
              onChange({ ...getSharePresetPermissions(shareType), viewContact: permissions.viewContact }, shareType)
            }
          />
          {label ? t(label) : describeShareAmount(shareType, permissions.viewContact, contactName, t)}
        </label>
      ))}
      {isOwnMix ? <p className="field-helper">{t("Now: {amount}, set below.", { amount: describeShareAmount(amount, false, contactName, t).toLowerCase() })}</p> : null}
      {getComputedKundli(horoscope) ? null : (
        <p className="field-helper">
          {t("You have not made a kundli yet. Only the horoscope details you typed can be shared.")}
        </p>
      )}
    </fieldset>
  );
}
