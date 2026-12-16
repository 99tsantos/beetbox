import { useQuery } from "@tanstack/react-query";

import { getSession } from "../apis/auth";

// Email of the signed-in user, for the Settings account card. The session is
// read locally (no network); the root layout clears the query cache when the
// user changes, so a new sign-in re-reads it.
export function useUserEmail(): string | null {
  const { data } = useQuery({
    queryKey: ["session-email"],
    queryFn: async () => (await getSession())?.user.email ?? null,
    staleTime: Infinity,
  });
  return data ?? null;
}
