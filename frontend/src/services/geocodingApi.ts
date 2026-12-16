import { api } from "./api";
import type { ResolvedBirthPlace } from "../store/bioDataSlice";

export async function searchBirthPlacesApi(query: string) {
  const response = await api.get<{ matches: Array<ResolvedBirthPlace & { timezone?: string }> }>("/api/rishte/geocoding/places", {
    params: { q: query }
  });

  return response.data.matches;
}
