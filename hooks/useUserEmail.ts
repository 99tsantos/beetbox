import { useQuery } from "@tanstack/react-query";

import { getSession } from "../apis/auth";

export const userEmailKey = ["session-email"] as const;

// Email of the signed-in user, for the Settings account card. The session is
// read locally (no network). The root layout writes this entry on every auth
// event, so a new sign-in or an updated user shows up right away.
export function useUserEmail(): string | null {
  const { data } = useQuery({
    queryKey: userEmailKey,
    queryFn: async () => (await getSession())?.user.email ?? null,
    staleTime: Infinity,
  });
  return data ?? null;
}
