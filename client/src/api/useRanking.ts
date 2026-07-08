import { useQuery } from "@tanstack/react-query";
import { getRanking } from "./scores";

// Hook do TanStack Query: cuida de cache, loading e erro pra gente.
export function useRanking(limit = 10) {
  return useQuery({
    queryKey: ["ranking", limit],
    queryFn: () => getRanking(limit),
  });
}
