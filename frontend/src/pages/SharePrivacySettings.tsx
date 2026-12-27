import { useEffect, useState } from "react";
import { track } from "../analytics/analytics";
import { useAuth } from "../auth/AuthContext";
import { Illustration } from "../components/Illustration";
import { LinksUpdatePrompt } from "../components/LinksUpdatePrompt";
import { ShareModal } from "../components/ShareModal";
import { ContactSwitch, ExactSwitches } from "../components/ShareSwitches";
import { WhatsAppShareButton } from "../components/WhatsAppShareButton";
import {
  fetchShareAnalyticsSummaryApi,
  listSharesApi,
  revokeShareApi,
  updateSharePermissionsApi,
  type ShareAnalyticsSummary,
  type ShareApiRecord,
} from "../services/shareApi";
import {
  createShareDraftFromRecord,
  filterShares,
  describeShareAmount,
  getShareAmount,
  getShareStatus,
  shareAmountOptions,
  shareStatusLabels,
  summarizeShareSource,
  type ShareStatusFilter,
  type ShareAmountFilter,
} from "../services/shareService";
import type { SharePermissions, ShareType } from "../store/bioDataSlice";
import { changeSharePermission, describeHoroscopeSharing } from "../utils/sharePermissions";
import { describeWhatReceiverSees } from "../utils/shareMessage";
import { getContentKey } from "../utils/contentKey";
import { formatDisplayDate, getIncome, getPublicShareUrl } from "../utils/formHelpers";
import { useAppSelector } from "../store/hooks";
import type { TextKey } from "../i18n/text";
import { useText } from "../i18n/useText";

const eventLabels: Record<ShareAnalyticsSummary["recentActivity"][number]["eventType"], TextKey> = {
  share_created: "Link created",
  share_opened: "Link opened",
  share_revoked: "Link ended",
  permissions_updated: "What it shows was changed"
};

export function SharePrivacySettings() {
  const t = useText();
  const bioData = useAppSelector((state) => state.bioData);
  // A link with another version of the biodata may still show an income.
  const showsIncome = (share: ShareApiRecord) =>
    Boolean(getIncome(bioData.personalDetails)) || share.contentKey !== getContentKey(bioData);
  const { user, isConfigured } = useAuth();
  const [shares, setShares] = useState<ShareApiRecord[]>([]);
  const [analyticsSummary, setAnalyticsSummary] = useState<ShareAnalyticsSummary | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [initialShareType, setInitialShareType] = useState<ShareType | undefined>();
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<ShareStatusFilter>("all");
  const [selectedAmountFilter, setSelectedAmountFilter] = useState<ShareAmountFilter>("all");
  const [prefillShareId, setPrefillShareId] = useState<string | null>(null);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);
  const [error, setError] = useState<TextKey | "">("");
  const [isLoading, setIsLoading] = useState(true);

  const onOff = (isOn: boolean) => (isOn ? t("On") : t("Off"));
  const now = new Date();
  const filteredShares = filterShares(shares, selectedStatusFilter, selectedAmountFilter, now);
  const amountsInUse = [...new Set(shares.map((share) => getShareAmount(share.permissions)))];
  const selectedShare = prefillShareId ? shares.find((share) => share.id === prefillShareId) ?? null : null;
  const filterApplied = selectedStatusFilter !== "all" || selectedAmountFilter !== "all";

  const refreshShares = async () => {
    if (isConfigured && !user) {
      setShares([]);
      setError("Sign in with your phone number to manage share links.");
      setIsLoading(false);
      return;
    }
    try {
      setError("");
      const [loadedShares, summary] = await Promise.all([
        listSharesApi(),
        fetchShareAnalyticsSummaryApi(),
      ]);
      setShares(loadedShares);
      setAnalyticsSummary(summary);
    } catch (err) {
      console.error("[SharePrivacySettings refreshShares] failed:", err);
      setError("Could not load shares right now.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshShares();
  }, [isConfigured, user]);

  const copyShareLink = async (id: string, token: string) => {
    track("rishte_share_sent", { channel: "copy" });
    const link = getPublicShareUrl(token);

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(link);
    }

    setCopiedShareId(id);
    window.setTimeout(() => setCopiedShareId(null), 1600);
  };

  const updatePermission = async (shareId: string, permissionId: keyof SharePermissions, checked: boolean) => {
    const share = shares.find((item) => item.id === shareId);
    if (!share) {
      return;
    }

    try {
      const nextPermissions = changeSharePermission(share.permissions, permissionId, checked);
      const updated = await updateSharePermissionsApi(shareId, nextPermissions);
      setShares((current) => current.map((item) => (item.id === shareId ? updated : item)));
      setAnalyticsSummary(await fetchShareAnalyticsSummaryApi());
    } catch (err) {
      console.error("[SharePrivacySettings updatePermission] failed:", err);
      setError("Could not change what this link shows right now.");
    }
  };

  return (
    <section className="page-shell">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">{t("Sharing")}</p>
          <h1>{t("Share & Privacy")}</h1>
        </div>
        <button className="button button--primary" type="button" onClick={() => setIsShareOpen(true)}>
          {t("Create new share")}
        </button>
      </div>

      {/* An empty page has its own picture, so this one waits for the first link. */}
      <div className={shares.length ? "share-privacy" : undefined}>
        {shares.length ? (
          <Illustration
            name="privacy"
            alt={t("A mother hands an envelope through her front door while a curious neighbour tries to see it")}
            sizes="(max-width: 720px) 210px, 300px"
          />
        ) : null}
        <p className="share-privacy__line">
          {t("Only people with the link can open your biodata, and you can end a link at any time.")}
        </p>
      </div>

      <LinksUpdatePrompt keepAsking onUpdated={() => void refreshShares()} />

      {analyticsSummary ? (
        <div className="share-summary-grid">
          <article className="share-summary-card">
            <span>{t("Total links")}</span>
            <strong>{analyticsSummary.totals.shares}</strong>
            <small>{t("{active} active, {expired} expired", {
                active: analyticsSummary.totals.active,
                expired: analyticsSummary.totals.expired
              })}</small>
          </article>
          <article className="share-summary-card">
            <span>{t("Total opens")}</span>
            <strong>{analyticsSummary.totals.opens}</strong>
            <small>{t("{count} in the last 7 days", { count: analyticsSummary.opensWindow.last7Days })}</small>
          </article>
          <article className="share-summary-card">
            <span>{t("Opened links")}</span>
            <strong>{analyticsSummary.totals.openedShares}</strong>
            <small>{t("{count} different visitors", { count: analyticsSummary.totals.uniqueVisitors })}</small>
          </article>
          <article className="share-summary-card">
            <span>{t("Top source")}</span>
            <strong>
              {analyticsSummary.bySource
                .slice()
                .sort((a, b) => b.opens - a.opens)[0]?.source
                ? t(summarizeShareSource(analyticsSummary.bySource.slice().sort((a, b) => b.opens - a.opens)[0]!.source))
                : t("None")}
            </strong>
            <small>{t("Based on share opens")}</small>
          </article>
        </div>
      ) : null}

      <div className="share-preset-row">
        {shareAmountOptions.map((option) => (
          <button
            key={option.shareType}
            className="share-preset-chip"
            type="button"
            onClick={() => {
              setPrefillShareId(null);
              setInitialShareType(option.shareType);
              setIsShareOpen(true);
            }}
          >
            <strong>{t(option.label)}</strong>
            <span>{t("Works for {count} days", { count: option.days })}</span>
          </button>
        ))}
      </div>

      {analyticsSummary && (analyticsSummary.topShares.length || analyticsSummary.recentActivity.length) ? (
        <div className="share-insights-grid">
          <article className="share-insight-card">
            <h2>{t("Top performing links")}</h2>
            {analyticsSummary.topShares.length ? (
              <div className="activity-list">
                {analyticsSummary.topShares.map((item) => (
                  <div key={item.shareId} className="activity-list__item">
                    <strong>{item.label}</strong>
                    <span>{t("{count} opens", { count: item.openCount })}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-text">{t("No share links have been opened yet.")}</p>
            )}
          </article>
          <article className="share-insight-card">
            <h2>{t("Recent activity")}</h2>
            {analyticsSummary.recentActivity.length ? (
              <div className="activity-list">
                {analyticsSummary.recentActivity.map((item) => (
                  <div key={`${item.shareId}-${item.occurredAt}-${item.eventType}`} className="activity-list__item">
                    <strong>{item.label}</strong>
                    <span>{t(eventLabels[item.eventType])} · {formatDisplayDate(item.occurredAt.slice(0, 10), t)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-text">{t("Activity will appear here after links are created or opened.")}</p>
            )}
          </article>
        </div>
      ) : null}

      {!isLoading && shares.length ? (
        <div className="share-filter-row">
          <label className="form-field">
            <span>{t("Status")}</span>
            <select value={selectedStatusFilter} onChange={(event) => setSelectedStatusFilter(event.target.value as ShareStatusFilter)}>
              <option value="all">{t("All statuses")}</option>
              <option value="active">{t("Active")}</option>
              <option value="revoked">{t("Revoked")}</option>
              <option value="expired">{t("Expired")}</option>
            </select>
          </label>
          <label className="form-field">
            <span>{t("What they see")}</span>
            <select value={selectedAmountFilter} onChange={(event) => setSelectedAmountFilter(event.target.value as ShareAmountFilter)}>
              <option value="all">{t("All links")}</option>
              {amountsInUse.map((amount) => (
                <option key={amount} value={amount}>
                  {describeShareAmount(amount, false, undefined, t)}
                </option>
              ))}
            </select>
          </label>
          {filterApplied ? (
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                setSelectedStatusFilter("all");
                setSelectedAmountFilter("all");
              }}
            >
              {t("Reset filters")}
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="field-helper">{t(error)}</p> : null}
      {isConfigured && !user ? (
        <div className="empty-state">
          <h2>{t("Authentication required")}</h2>
          <p>{t("Please sign in with Google from the header to access private share controls.")}</p>
        </div>
      ) : null}
      {!isConfigured || user ? (isLoading ? (
        <div className="empty-state">
          <h2>{t("Loading share links")}</h2>
          <p>{t("Fetching your latest links and when they were opened.")}</p>
        </div>
      ) : filteredShares.length ? (
        <div className="share-list">
          {filteredShares.map((share) => {
            const shareStatus = getShareStatus(share, now);

            return (
              <article className="share-item" key={share.id}>
                <div className="share-item__header">
                  <div>
                    <h2>{share.label || share.recipient}</h2>
                    <p>{share.recipient}</p>
                    <div className="share-analytics-row">
                      <span>{describeShareAmount(getShareAmount(share.permissions), share.permissions.viewContact, undefined, t)}</span>
                      <span>{t("Source: {source}", { source: t(summarizeShareSource(share.source)) })}</span>
                      <span>{t("Works until: {date}", { date: formatDisplayDate(share.expiryDate, t) })}</span>
                      <span>{t("Opens: {count}", { count: share.openCount })}</span>
                      <span>{t("Last opened: {date}", {
                        date: share.lastOpenedAt ? formatDisplayDate(share.lastOpenedAt.slice(0, 10), t) : t("Never")
                      })}</span>
                    </div>
                    <div className="share-meta-row">
                      <span className="chip">{t("Personal and family details")}: {onOff(share.permissions.viewBasic)}</span>
                      <span className="chip">{t("Photos")}: {onOff(share.permissions.viewPhotos)}</span>
                      <span className="chip">{t("Phone and email")}: {onOff(share.permissions.viewContact)}</span>
                      <span className="share-meta-text">{t("Horoscope")}: {describeHoroscopeSharing(share.permissions, t)}</span>
                      {share.label ? <span className="share-meta-text">{t("Label: {name}", { name: share.label })}</span> : null}
                    </div>
                  </div>
                  <span className={shareStatus === "active" ? "status-pill" : "status-pill status-pill--muted"}>
                    {t(shareStatusLabels[shareStatus])}
                  </span>
                </div>

                {shareStatus === "active" ? (
                  <>
                    <p className="share-visibility">{describeWhatReceiverSees(share.permissions, undefined, undefined, undefined, undefined, t, showsIncome(share))}</p>
                    <WhatsAppShareButton link={getPublicShareUrl(share.token)} />
                  </>
                ) : null}

                <div className="share-link-row">
                  <input readOnly value={getPublicShareUrl(share.token)} aria-label={t("Share link")} />
                  <button className="button button--secondary" type="button" onClick={() => copyShareLink(share.id, share.token)}>
                    {copiedShareId === share.id ? t("Copied") : t("Copy")}
                  </button>
                </div>

                <div className="share-item__switches">
                  <ContactSwitch
                    permissions={share.permissions}
                    onChange={(permissionId, checked) => updatePermission(share.id, permissionId, checked)}
                  />
                  <ExactSwitches
                    permissions={share.permissions}
                    showsIncome={showsIncome(share)}
                    onChange={(permissionId, checked) => updatePermission(share.id, permissionId, checked)}
                  />
                </div>

                <div className="share-item__actions">
                  <a className="text-button" href={getPublicShareUrl(share.token)}>
                    {t("Open public view")}
                  </a>
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => {
                      setPrefillShareId(share.id);
                      setInitialShareType(undefined);
                      setIsShareOpen(true);
                    }}
                  >
                    {t("Create similar")}
                  </button>
                  <button
                    className="text-button text-button--danger"
                    type="button"
                    disabled={share.status === "revoked"}
                    onClick={async () => {
                      if (window.confirm(t("Revoke this share link?"))) {
                        try {
                          const revoked = await revokeShareApi(share.id);
                          setShares((current) => current.map((item) => (item.id === share.id ? revoked : item)));
                          setAnalyticsSummary(await fetchShareAnalyticsSummaryApi());
                        } catch (err) {
                          console.error("[SharePrivacySettings revokeShare] failed:", err);
                          setError("Could not revoke the share right now.");
                        }
                      }
                    }}
                  >
                    {t("Revoke")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : filterApplied ? (
        <div className="empty-state">
          <h2>{t("No shares match these filters")}</h2>
          <p>{t("Try a different status or choice to find links quickly.")}</p>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              setSelectedStatusFilter("all");
              setSelectedAmountFilter("all");
            }}
          >
            {t("Clear filters")}
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <Illustration
            className="empty-state__picture"
            name="chairs"
            alt={t("Two empty cane chairs and two glasses of tea on a verandah")}
          />
          <h2>{t("No shares yet")}</h2>
          <p>{t("Create a share link when your biodata is ready for a recipient.")}</p>
          <button className="button button--primary" type="button" onClick={() => setIsShareOpen(true)}>
            {t("Create share")}
          </button>
        </div>
      )) : null}

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => {
          setIsShareOpen(false);
          setPrefillShareId(null);
          setInitialShareType(undefined);
        }}
        source="share_dashboard"
        initialShareType={initialShareType}
        prefill={selectedShare ? createShareDraftFromRecord(selectedShare) : null}
        onShareCreated={async (share) => {
          setShares((current) => [share, ...current]);
          setAnalyticsSummary(await fetchShareAnalyticsSummaryApi());
        }}
      />
    </section>
  );
}
