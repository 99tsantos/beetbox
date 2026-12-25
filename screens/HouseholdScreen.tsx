import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Share, Text, View } from "react-native";
import { ApiError } from "../apis/client";
import BackButton from "../components/BackButton";
import ConfirmDialog from "../components/ConfirmDialog";
import ErrorBanner from "../components/ErrorBanner";
import ErrorState from "../components/ErrorState";
import FormInput from "../components/FormInput";
import LoadingState from "../components/LoadingState";
import ScreenHeader from "../components/ScreenHeader";
import {
  useCreateInvite,
  useHouseholdQuery,
  useJoinHousehold,
  useRevokeInvite,
} from "../hooks/queries/useHousehold";
import type { TranslationDictionary } from "../i18n";
import { showApiError, showError, showSuccess } from "../lib/toast";
import { makeStyles } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";

type HouseholdScreenProps = {
  t: TranslationDictionary;
};

const HOUR_MS = 60 * 60 * 1000;

export default function HouseholdScreen({ t }: HouseholdScreenProps) {
  const styles = useStyles();
  const router = useRouter();
  const copy = t.settings.household;
  const {
    data: household,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useHouseholdQuery();
  const createInviteMutation = useCreateInvite();
  const revokeInviteMutation = useRevokeInvite();
  const joinMutation = useJoinHousehold();
  const [code, setCode] = useState("");
  const [confirmingJoin, setConfirmingJoin] = useState(false);

  const inviteBusy =
    createInviteMutation.isPending || revokeInviteMutation.isPending;
  const invite = household?.invite ?? null;
  const hoursLeft = invite
    ? Math.max(
        1,
        Math.ceil(
          (new Date(invite.expiresAt).getTime() - Date.now()) / HOUR_MS,
        ),
      )
    : 0;

  const handleCreateInvite = async () => {
    try {
      await createInviteMutation.mutateAsync();
    } catch {
      // The mutation cache already showed the error.
    }
  };

  const handleRevokeInvite = async () => {
    try {
      await revokeInviteMutation.mutateAsync();
    } catch {
      // The mutation cache already showed the error.
    }
  };

  const handleShare = async () => {
    if (!invite) return;
    try {
      await Share.share({
        message: copy.shareMessage.replace("{code}", invite.code),
      });
    } catch {
      // Closing the share sheet is not an error worth a toast.
    }
  };

  const handleJoin = async () => {
    setConfirmingJoin(false);
    try {
      await joinMutation.mutateAsync(code.trim());
      setCode("");
      showSuccess(copy.joined);
      router.replace("/products");
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 404) return showError(copy.invalidCode);
        if (error.status === 409) {
          return showError(
            error.message === "Already a member"
              ? copy.alreadyMember
              : copy.notEmpty,
          );
        }
        if (error.status === 429) return showError(copy.tooManyTries);
        if (error.status === 403) return showError(copy.demoBlocked);
      }
      showApiError(error, t.common.errors.requestFailed);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={copy.title}
        leading={
          <BackButton fallbackHref="/settings" label={t.common.back} onBand />
        }
      />
      {isLoading ? (
        <LoadingState label={t.common.loading} />
      ) : !household ? (
        <View style={styles.body}>
          <ErrorState
            t={t}
            error={error}
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <ErrorBanner
              message={t.common.errors.requestFailed}
              retryLabel={t.common.errors.retry}
              onRetry={() => void refetch()}
            />
          ) : null}
          <View style={styles.card}>
            <Text style={styles.label}>{copy.members}</Text>
            {household.members.map((member, index) => (
              <View key={`${member.joinedAt}-${member.email ?? ""}`}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <Text style={styles.memberName} numberOfLines={1}>
                  {member.isYou ? copy.you : (member.email ?? copy.otherMember)}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>{copy.inviteTitle}</Text>
            <Text style={styles.hint}>{copy.inviteHint}</Text>
            {invite ? (
              <>
                <Text
                  style={styles.code}
                  selectable
                  accessibilityLabel={invite.code.split("").join(" ")}
                >
                  {invite.code}
                </Text>
                <Text style={styles.hint}>
                  {copy.expiresIn.replace("{hours}", String(hoursLeft))}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={styles.primaryButton}
                  onPress={handleShare}
                >
                  <Text style={styles.primaryButtonText}>{copy.share}</Text>
                </Pressable>
                <View style={styles.buttonRow}>
                  <Pressable
                    accessibilityRole="button"
                    style={[
                      styles.secondaryButton,
                      inviteBusy && styles.buttonDisabled,
                    ]}
                    disabled={inviteBusy}
                    onPress={handleCreateInvite}
                  >
                    <Text style={styles.secondaryButtonText}>
                      {copy.newCode}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={[
                      styles.secondaryButton,
                      inviteBusy && styles.buttonDisabled,
                    ]}
                    disabled={inviteBusy}
                    onPress={handleRevokeInvite}
                  >
                    <Text style={styles.secondaryButtonText}>
                      {copy.cancelInvite}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <Pressable
                accessibilityRole="button"
                style={[
                  styles.primaryButton,
                  inviteBusy && styles.buttonDisabled,
                ]}
                disabled={inviteBusy}
                onPress={handleCreateInvite}
              >
                <Text style={styles.primaryButtonText}>{copy.createCode}</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>{copy.joinTitle}</Text>
            <FormInput
              value={code}
              onChangeText={setCode}
              placeholder={copy.codePlaceholder}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
            />
            <Pressable
              accessibilityRole="button"
              style={[
                styles.secondaryButton,
                styles.joinButton,
                (joinMutation.isPending || !code.trim()) &&
                  styles.buttonDisabled,
              ]}
              disabled={joinMutation.isPending || !code.trim()}
              onPress={() => setConfirmingJoin(true)}
            >
              <Text style={styles.secondaryButtonText}>{copy.join}</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}

      <ConfirmDialog
        visible={confirmingJoin}
        message={copy.joinConfirm}
        cancelLabel={t.common.cancel}
        confirmLabel={copy.join}
        onCancel={() => setConfirmingJoin(false)}
        onConfirm={handleJoin}
      />
    </View>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    flex: 1,
    backgroundColor: color.ground,
  },
  body: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.lg,
    gap: space.md,
  },
  card: {
    backgroundColor: color.ground,
    borderRadius: radius.lg,
    borderWidth: size.hairline,
    borderColor: color.line,
    padding: space.lg,
  },
  label: {
    ...text.label,
    color: color.ink,
    marginBottom: space.md,
  },
  hint: {
    ...text.caption,
    color: color.inkMuted,
  },
  memberName: {
    ...text.bodyStrong,
    color: color.ink,
    paddingVertical: space.sm,
  },
  divider: {
    height: size.hairline,
    backgroundColor: color.line,
  },
  code: {
    ...text.inviteCode,
    color: color.ink,
    textAlign: "center",
    marginVertical: space.md,
  },
  primaryButton: {
    backgroundColor: color.accent,
    borderRadius: radius.md,
    minHeight: size.touch,
    alignItems: "center",
    justifyContent: "center",
    marginTop: space.md,
  },
  primaryButtonText: {
    ...text.button,
    color: color.onAccent,
  },
  buttonRow: {
    flexDirection: "row",
    gap: space.sm,
    marginTop: space.sm,
  },
  secondaryButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: size.touch,
    borderRadius: radius.md,
    borderWidth: size.border,
    borderColor: color.controlBorder,
    backgroundColor: color.ground,
  },
  secondaryButtonText: {
    ...text.button,
    color: color.ink,
  },
  joinButton: {
    flex: 0,
    marginTop: space.md,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
}));
