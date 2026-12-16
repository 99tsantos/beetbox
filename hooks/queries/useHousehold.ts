import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createInvite,
  getHousehold,
  type Household,
  joinHousehold,
  revokeInvite,
} from "../../apis/household";

export const householdKeys = {
  all: ["household"] as const,
};

export function useHouseholdQuery() {
  return useQuery({
    queryKey: householdKeys.all,
    queryFn: getHousehold,
  });
}

export function useCreateInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInvite,
    onSuccess: (invite) => {
      queryClient.setQueryData<Household>(householdKeys.all, (current) =>
        current ? { ...current, invite } : current,
      );
    },
  });
}

export function useRevokeInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeInvite,
    onSuccess: () => {
      queryClient.setQueryData<Household>(householdKeys.all, (current) =>
        current ? { ...current, invite: null } : current,
      );
    },
  });
}

// Every cached resource belonged to the old household, so the whole cache is
// reset, not just the household query. The screen maps its own errors.
export function useJoinHousehold() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { handlesOwnError: true },
    mutationFn: joinHousehold,
    onSuccess: async () => {
      await queryClient.resetQueries();
    },
  });
}
