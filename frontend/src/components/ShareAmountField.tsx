import {
  describeShareAmount,
  getShareAmount,
  getSharePresetPermissions,
  shareAmountOptions,
  type ContactName
} from "../services/shareService";
import type { HoroscopeDetails, SharePermissions, ShareType } from "../store/bioDataSlice";
import { getComputedKundli } from "../utils/horoscope";

type ShareAmountFieldProps = {
  permissions: SharePermissions;
  horoscope: HoroscopeDetails;
  contactName: ContactName;
  onChange: (permissions: SharePermissions, shareType: ShareType) => void;
};

/** The same three amounts for a link and for a PDF. Phone and email are a separate choice. */
export function ShareAmountField({ permissions, horoscope, contactName, onChange }: ShareAmountFieldProps) {
  const amount = getShareAmount(permissions);
  const isOwnMix = !shareAmountOptions.some((option) => option.shareType === amount);

  return (
    <fieldset className="share-amount">
      <legend>How much should they see?</legend>
      {shareAmountOptions.map(({ shareType }) => (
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
          {describeShareAmount(shareType, permissions.viewContact, contactName)}
        </label>
      ))}
      {isOwnMix ? <p className="field-helper">Now: {describeShareAmount(amount, false, contactName).toLowerCase()}, set below.</p> : null}
      {getComputedKundli(horoscope) ? null : (
        <p className="field-helper">
          You have not made a kundli yet. Only the horoscope details you typed can be shared.
        </p>
      )}
    </fieldset>
  );
}
