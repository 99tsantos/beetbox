import { request } from "./client";

export type HouseholdMember = {
  /** Null for a member whose email the server hasn't seen yet. */
  email: string | null;
  isYou: boolean;
  joinedAt: string;
};

export type HouseholdInvite = {
  code: string;
  expiresAt: string;
};

export type Household = {
  id: string;
  members: HouseholdMember[];
  /** Null when there is no open (unexpired) invite. */
  invite: HouseholdInvite | null;
};

export const getHousehold = async (): Promise<Household> =>
  request<Household>("/household");

export const createInvite = async (): Promise<HouseholdInvite> =>
  request<HouseholdInvite>("/household/invite", { method: "POST" });

export const revokeInvite = async (): Promise<void> =>
  request<void>("/household/invite", { method: "DELETE" });

export const joinHousehold = async (code: string): Promise<Household> =>
  request<Household>("/household/join", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
