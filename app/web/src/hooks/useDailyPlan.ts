import { useQuery } from "@tanstack/react-query";
import { contentApi } from "../lib/api";
import type { DailyPlan } from "../types";

const MOCK_USER_ID = "preview-user";

export function useDailyPlan() {
  return useQuery<DailyPlan>({
    queryKey: ["daily-plan", MOCK_USER_ID],
    queryFn: async () => {
      const { data } = await contentApi.get(`/daily-training/${MOCK_USER_ID}`);
      return data;
    },
    enabled: true,
    staleTime: 5 * 60_000,
  });
}
