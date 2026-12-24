import { api } from "./api";

export type MissingBirthDetail = "date" | "time" | "place";

export type ShareMatchInput = {
  childIs: "groom" | "bride";
  birth: { date: string; time: string; latitude: number; longitude: number; timezone: string };
};

export type ShareMatch = {
  total: number;
  max: number;
  nadiDosha: boolean;
  manglik: "neither" | "both" | "one" | "unknown";
  verdict: string;
};

export type ShareMatchError = {
  code:
    | "invalid_details" | "shared_details_missing" | "horoscope_hidden" | "rate_limited"
    | "revoked" | "expired" | "not_found" | "unavailable";
  missing: MissingBirthDetail[];
};

const ERROR_CODES: ReadonlyArray<ShareMatchError["code"]> = [
  "invalid_details", "shared_details_missing", "horoscope_hidden", "rate_limited", "revoked", "expired", "not_found",
];

/** The family's birth details go in the request body, never in a URL. */
export async function checkShareMatchApi(token: string, input: ShareMatchInput): Promise<ShareMatch> {
  try {
    const response = await api.post<{ match: ShareMatch }>(
      `/api/rishte/shares/${encodeURIComponent(token)}/match`,
      input
    );
    return response.data.match;
  } catch (error) {
    const data = (error as { response?: { data?: { code?: string; missing?: MissingBirthDetail[] } } }).response?.data;
    const code = ERROR_CODES.find((known) => known === data?.code) ?? "unavailable";
    throw { code, missing: Array.isArray(data?.missing) ? data.missing : [] } satisfies ShareMatchError;
  }
}
