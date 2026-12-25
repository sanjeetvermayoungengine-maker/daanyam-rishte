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
  summarizeShareSource,
  type ShareStatusFilter,
  type ShareAmountFilter,
} from "../services/shareService";
import type { SharePermissions, ShareType } from "../store/bioDataSlice";
import { changeSharePermission, describeHoroscopeSharing } from "../utils/sharePermissions";
import { describeWhatReceiverSees } from "../utils/shareMessage";
import { formatDisplayDate, getPublicShareUrl } from "../utils/formHelpers";

export function SharePrivacySettings() {
  const { user, isConfigured } = useAuth();
  const [shares, setShares] = useState<ShareApiRecord[]>([]);
  const [analyticsSummary, setAnalyticsSummary] = useState<ShareAnalyticsSummary | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [initialShareType, setInitialShareType] = useState<ShareType | undefined>();
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<ShareStatusFilter>("all");
  const [selectedAmountFilter, setSelectedAmountFilter] = useState<ShareAmountFilter>("all");
  const [prefillShareId, setPrefillShareId] = useState<string | null>(null);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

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
          <p className="eyebrow">Sharing</p>
          <h1>Share & Privacy</h1>
        </div>
        <button className="button button--primary" type="button" onClick={() => setIsShareOpen(true)}>
          Create new share
        </button>
      </div>

      {/* An empty page has its own picture, so this one waits for the first link. */}
      <div className={shares.length ? "share-privacy" : undefined}>
        {shares.length ? (
          <Illustration
            name="privacy"
            alt="A mother hands an envelope through her front door while a curious neighbour tries to see it"
            sizes="(max-width: 720px) 210px, 300px"
          />
        ) : null}
        <p className="share-privacy__line">
          Only people with the link can open your biodata, and you can end a link at any time.
        </p>
      </div>

      <LinksUpdatePrompt keepAsking onUpdated={() => void refreshShares()} />

      {analyticsSummary ? (
        <div className="share-summary-grid">
          <article className="share-summary-card">
            <span>Total links</span>
            <strong>{analyticsSummary.totals.shares}</strong>
            <small>{analyticsSummary.totals.active} active, {analyticsSummary.totals.expired} expired</small>
          </article>
          <article className="share-summary-card">
            <span>Total opens</span>
            <strong>{analyticsSummary.totals.opens}</strong>
            <small>{analyticsSummary.opensWindow.last7Days} in the last 7 days</small>
          </article>
          <article className="share-summary-card">
            <span>Opened links</span>
            <strong>{analyticsSummary.totals.openedShares}</strong>
            <small>{analyticsSummary.totals.uniqueVisitors} unique visitors tracked</small>
          </article>
          <article className="share-summary-card">
            <span>Top source</span>
            <strong>
              {analyticsSummary.bySource
                .slice()
                .sort((a, b) => b.opens - a.opens)[0]?.source
                ? summarizeShareSource(analyticsSummary.bySource.slice().sort((a, b) => b.opens - a.opens)[0]!.source)
                : "None"}
            </strong>
            <small>Based on share opens</small>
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
            <strong>{option.label}</strong>
            <span>Works for {option.days} days</span>
          </button>
        ))}
      </div>

      {analyticsSummary && (analyticsSummary.topShares.length || analyticsSummary.recentActivity.length) ? (
        <div className="share-insights-grid">
          <article className="share-insight-card">
            <h2>Top performing links</h2>
            {analyticsSummary.topShares.length ? (
              <div className="activity-list">
                {analyticsSummary.topShares.map((item) => (
                  <div key={item.shareId} className="activity-list__item">
                    <strong>{item.label}</strong>
                    <span>{item.openCount} opens</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-text">No share links have been opened yet.</p>
            )}
          </article>
          <article className="share-insight-card">
            <h2>Recent activity</h2>
            {analyticsSummary.recentActivity.length ? (
              <div className="activity-list">
                {analyticsSummary.recentActivity.map((item) => (
                  <div key={`${item.shareId}-${item.occurredAt}-${item.eventType}`} className="activity-list__item">
                    <strong>{item.label}</strong>
                    <span>{item.eventType.replace(/_/g, " ")} · {formatDisplayDate(item.occurredAt.slice(0, 10))}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-text">Activity will appear here after links are created or opened.</p>
            )}
          </article>
        </div>
      ) : null}

      {!isLoading && shares.length ? (
        <div className="share-filter-row">
          <label className="form-field">
            <span>Status</span>
            <select value={selectedStatusFilter} onChange={(event) => setSelectedStatusFilter(event.target.value as ShareStatusFilter)}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="revoked">Revoked</option>
              <option value="expired">Expired</option>
            </select>
          </label>
          <label className="form-field">
            <span>What they see</span>
            <select value={selectedAmountFilter} onChange={(event) => setSelectedAmountFilter(event.target.value as ShareAmountFilter)}>
              <option value="all">All links</option>
              {amountsInUse.map((amount) => (
                <option key={amount} value={amount}>
                  {describeShareAmount(amount)}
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
              Reset filters
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="field-helper">{error}</p> : null}
      {isConfigured && !user ? (
        <div className="empty-state">
          <h2>Authentication required</h2>
          <p>Please sign in with Google from the header to access private share controls.</p>
        </div>
      ) : null}
      {!isConfigured || user ? (isLoading ? (
        <div className="empty-state">
          <h2>Loading share links</h2>
          <p>Fetching your latest links and who opened them.</p>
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
                      <span>{describeShareAmount(getShareAmount(share.permissions), share.permissions.viewContact)}</span>
                      <span>Source: {summarizeShareSource(share.source)}</span>
                      <span>Works until: {formatDisplayDate(share.expiryDate)}</span>
                      <span>Opens: {share.openCount}</span>
                      <span>Last opened: {share.lastOpenedAt ? formatDisplayDate(share.lastOpenedAt.slice(0, 10)) : "Never"}</span>
                    </div>
                    <div className="share-meta-row">
                      <span className="chip">Personal and family details: {share.permissions.viewBasic ? "On" : "Off"}</span>
                      <span className="chip">Photos: {share.permissions.viewPhotos ? "On" : "Off"}</span>
                      <span className="chip">Phone and email: {share.permissions.viewContact ? "On" : "Off"}</span>
                      <span className="share-meta-text">Horoscope: {describeHoroscopeSharing(share.permissions)}</span>
                      {share.label ? <span className="share-meta-text">Label: {share.label}</span> : null}
                    </div>
                  </div>
                  <span className={shareStatus === "active" ? "status-pill" : "status-pill status-pill--muted"}>
                    {shareStatus === "revoked" ? "Revoked" : shareStatus === "expired" ? "Expired" : "Active"}
                  </span>
                </div>

                {shareStatus === "active" ? (
                  <>
                    <p className="share-visibility">{describeWhatReceiverSees(share.permissions)}</p>
                    <WhatsAppShareButton link={getPublicShareUrl(share.token)} />
                  </>
                ) : null}

                <div className="share-link-row">
                  <input readOnly value={getPublicShareUrl(share.token)} aria-label="Share link" />
                  <button className="button button--secondary" type="button" onClick={() => copyShareLink(share.id, share.token)}>
                    {copiedShareId === share.id ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="share-item__switches">
                  <ContactSwitch
                    permissions={share.permissions}
                    onChange={(permissionId, checked) => updatePermission(share.id, permissionId, checked)}
                  />
                  <ExactSwitches
                    permissions={share.permissions}
                    onChange={(permissionId, checked) => updatePermission(share.id, permissionId, checked)}
                  />
                </div>

                <div className="share-item__actions">
                  <a className="text-button" href={getPublicShareUrl(share.token)}>
                    Open public view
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
                    Create similar
                  </button>
                  <button
                    className="text-button text-button--danger"
                    type="button"
                    disabled={share.status === "revoked"}
                    onClick={async () => {
                      if (window.confirm("Revoke this share link?")) {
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
                    Revoke
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : filterApplied ? (
        <div className="empty-state">
          <h2>No shares match these filters</h2>
          <p>Try a different status or choice to find links quickly.</p>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              setSelectedStatusFilter("all");
              setSelectedAmountFilter("all");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <Illustration
            className="empty-state__picture"
            name="chairs"
            alt="Two empty cane chairs and two glasses of tea on a verandah"
          />
          <h2>No shares yet</h2>
          <p>Create a share link when your biodata is ready for a recipient.</p>
          <button className="button button--primary" type="button" onClick={() => setIsShareOpen(true)}>
            Create share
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
