import { useQuery } from "@tanstack/react-query";
import { coreApi } from "../lib/api";
import type { UserProgress } from "../types";

const MOCK_USER_ID = "preview-user";

export function useUserProgress() {
  return useQuery<UserProgress>({
    queryKey: ["progress", MOCK_USER_ID],
    queryFn: async () => {
      const { data } = await coreApi.get(`/users/${MOCK_USER_ID}/progress`);
      return data;
    },
    enabled: true,
    staleTime: 30_000,
  });
}
