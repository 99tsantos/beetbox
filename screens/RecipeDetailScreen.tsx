import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { ApiError } from "../apis/client";
import BackButton from "../components/BackButton";
import ConfirmDialog from "../components/ConfirmDialog";
import ErrorBanner from "../components/ErrorBanner";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import MissingIngredientsSheet, {
  type MissingListAmount,
} from "../components/MissingIngredientsSheet";
import TintPill from "../components/TintPill";
import { usePantryQuery } from "../hooks/queries/usePantry";
import {
  useDeleteRecipe,
  useLogCook,
  useRecipeQuery,
} from "../hooks/queries/useRecipes";
import { useCurrentShoppingListQuery } from "../hooks/queries/useShoppingLists";
import { useAddMissingToList } from "../hooks/useAddMissingToList";
import { useIngredientStatusMap } from "../hooks/useIngredientStatusMap";
import type { TranslationDictionary } from "../i18n";
import { getCookInfo } from "../lib/cookInfo";
import { formatShortDate, formatTotalTime } from "../lib/formatTime";
import { useGoBackOr } from "../lib/navigation";
import { showSuccess } from "../lib/toast";
import { formatEntryQuantity } from "../lib/units";
import { makeStyles, useTheme } from "../theme/ThemeProvider";
import { radius, size, space, text } from "../theme/tokens";

const HERO_HEIGHT = 200;

type Props = {
  t: TranslationDictionary;
  recipeId: string;
};

export default function RecipeDetailScreen({ t, recipeId }: Props) {
  const styles = useStyles();
  const { color } = useTheme();
  const router = useRouter();
  const goBackOr = useGoBackOr();
  const {
    data: recipe,
    isLoading: loading,
    isFetching,
    error,
    refetch,
  } = useRecipeQuery(recipeId);
  const { data: pantryEntries = [] } = usePantryQuery();
  const { data: currentList } = useCurrentShoppingListQuery(
    t.shoppingList.defaultName,
  );
  const shoppingListId = currentList?.id ?? null;
  const shoppingListEntries = currentList?.entries ?? [];
  const { addMissing, saving: addingMissing } =
    useAddMissingToList(shoppingListId);
  const deleteRecipeMutation = useDeleteRecipe();
  const logCookMutation = useLogCook();
  const [deleting, setDeleting] = useState(false);
  // Remembers which URL failed, so a fixed image URL (after an edit) shows.
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [missingModalOpen, setMissingModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const ingredientStatusMap = useIngredientStatusMap(
    pantryEntries,
    shoppingListEntries,
  );

  const handleConfirmAddMissing = async (amounts: MissingListAmount[]) => {
    if (await addMissing(amounts)) {
      setMissingModalOpen(false);
      showSuccess(t.shoppingList.addedToast);
    }
  };

  const handleLogCook = async () => {
    try {
      await logCookMutation.mutateAsync(recipeId);
      showSuccess(t.recipes.cookLogged);
    } catch {
      // Reported by the global mutation toast (lib/queryClient.ts).
    }
  };

  const handleDeleteRecipe = async () => {
    setDeleteConfirmOpen(false);
    if (!recipe) return;
    setDeleting(true);
    try {
      await deleteRecipeMutation.mutateAsync(recipe.id);
      goBackOr("/recipes");
    } catch {
      // Reported by the global mutation toast (lib/queryClient.ts).
    } finally {
      setDeleting(false);
    }
  };

  const handleEditPress = () => {
    router.push(`/recipes/${recipeId}/edit`);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.backRow}>
          <BackButton fallbackHref="/recipes" label={t.common.back} />
        </View>
        <LoadingState label={t.common.loading} />
      </View>
    );
  }

  // Missing id in the URL, or a deleted / someone else's recipe.
  const notFound =
    !recipeId || (error instanceof ApiError && error.status === 404);

  if (!recipe) {
    return (
      <View style={styles.container}>
        <View style={styles.backRow}>
          <BackButton fallbackHref="/recipes" label={t.common.back} />
        </View>
        {notFound || !error ? (
          <Text style={styles.error}>{t.recipes.notFound}</Text>
        ) : (
          <ErrorState
            t={t}
            error={error}
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        )}
      </View>
    );
  }

  const totalTime = formatTotalTime(recipe.prepTimeMin, recipe.cookTimeMin);
  const cookInfo = getCookInfo(recipe);
  const matchedIngredients = recipe.ingredients.filter(
    (ri) => ingredientStatusMap[ri.ingredientId]?.inPantry,
  ).length;
  const missingRows = recipe.ingredients.filter(
    (ri) => !ingredientStatusMap[ri.ingredientId]?.inPantry,
  );
  const candidates = recipe.ingredients.filter((ri) => {
    const status = ingredientStatusMap[ri.ingredientId];
    return !status?.inPantry && !status?.inShoppingList;
  });

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        <View style={styles.backRow}>
          <BackButton fallbackHref="/recipes" label={t.common.back} />
        </View>
        {error && !notFound ? (
          <View style={styles.errorWrap}>
            <ErrorBanner
              message={t.common.errors.requestFailed}
              retryLabel={t.common.errors.retry}
              onRetry={() => void refetch()}
            />
          </View>
        ) : null}
        {/* Hero Image */}
        <View style={styles.hero}>
          {recipe.imageUrl && recipe.imageUrl !== failedImageUrl ? (
            <Image
              source={{ uri: recipe.imageUrl }}
              style={styles.heroImage}
              onError={() => setFailedImageUrl(recipe.imageUrl ?? null)}
              contentFit="cover"
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <MaterialCommunityIcons
                name="book-open-variant"
                size={64}
                color={color.inkMuted}
              />
            </View>
          )}
        </View>

        <View style={styles.details}>
          {/* Title & Category */}
          <View style={styles.header}>
            <View style={styles.titleSection}>
              <Text style={styles.title}>{recipe.title}</Text>
              {recipe.category && (
                <TintPill
                  label={recipe.category.name}
                  style={styles.categoryBadge}
                />
              )}
            </View>
          </View>

          {/* Meta: Time, Servings */}
          <View style={styles.meta}>
            {totalTime && (
              <View style={styles.metaItem}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={16}
                  color={color.inkMuted}
                />
                <Text style={styles.metaText}>{totalTime}</Text>
              </View>
            )}
            <View style={styles.metaItem}>
              <MaterialCommunityIcons
                name="account-group-outline"
                size={16}
                color={color.inkMuted}
              />
              <Text style={styles.metaText}>
                {t.common.servings}: {recipe.servings}
              </Text>
            </View>
            {cookInfo.lastCookedAt && (
              <View style={styles.metaItem}>
                <MaterialCommunityIcons
                  name="history"
                  size={16}
                  color={color.inkMuted}
                />
                <Text style={styles.metaText}>
                  {t.recipes.lastCooked.replace(
                    "{when}",
                    formatShortDate(cookInfo.lastCookedAt, t.locale),
                  )}
                </Text>
              </View>
            )}
          </View>

          {/* Description */}
          {recipe.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t.recipes.description}</Text>
              <Text style={styles.description}>{recipe.description}</Text>
            </View>
          )}

          {/* Ingredients */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t.recipes.ingredients}</Text>
              {recipe.ingredients.length > 0 &&
                (missingRows.length === 0 ? (
                  <Text style={styles.canMakeText}>{t.recipes.canMake}</Text>
                ) : (
                  <Text style={styles.matchText}>
                    {t.recipes.inPantryCount
                      .replace("{matched}", String(matchedIngredients))
                      .replace("{total}", String(recipe.ingredients.length))}
                  </Text>
                ))}
            </View>
            {candidates.length > 0 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setMissingModalOpen(true)}
                style={[styles.actionButtonSecondary, styles.addMissingButton]}
              >
                <MaterialCommunityIcons
                  name="cart-plus"
                  size={20}
                  color={color.ink}
                />
                <Text style={styles.actionButtonTextSecondary}>
                  {t.recipes.addMissingCount.replace(
                    "{count}",
                    String(candidates.length),
                  )}
                </Text>
              </Pressable>
            )}
            <View style={styles.ingredientsList}>
              {recipe.ingredients.length === 0 ? (
                <Text style={styles.noSteps}>{t.recipes.noIngredients}</Text>
              ) : (
                recipe.ingredients.map((ri) => {
                  const quantityText = formatEntryQuantity(
                    ri.quantity,
                    ri.unit,
                    { qb: t.units.qb, times: t.units.times },
                  );
                  const noteText = ri.note ? ` · ${ri.note}` : "";
                  const status = ingredientStatusMap[ri.ingredientId];
                  const missing = !status?.inPantry;
                  return (
                    <View key={ri.id} style={styles.ingredientRow}>
                      <View style={styles.ingredientInfo}>
                        <Text
                          style={[
                            styles.ingredientName,
                            missing && styles.ingredientNameMissing,
                          ]}
                        >
                          {ri.ingredient?.name ?? t.common.ingredientFallback}
                        </Text>
                        <Text style={styles.ingredientQuantity}>
                          {quantityText}
                          {noteText}
                        </Text>
                      </View>
                      {missing && (
                        <TintPill
                          label={
                            status?.inShoppingList
                              ? t.recipes.onListTag
                              : t.recipes.missingTag
                          }
                        />
                      )}
                    </View>
                  );
                })
              )}
            </View>
          </View>

          {/* Steps */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.recipes.steps}</Text>
            <View style={styles.stepsList}>
              {recipe.steps && recipe.steps.length > 0 ? (
                recipe.steps.map((step, index) => (
                  <View key={step.id} style={styles.stepRow}>
                    <Text style={styles.stepNumber}>{index + 1}.</Text>
                    <Text style={styles.stepText}>{step.text}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.noSteps}>{t.recipes.noSteps}</Text>
              )}
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={handleLogCook}
              style={({ pressed }) => [
                styles.actionButtonPrimary,
                pressed && styles.actionButtonPrimaryPressed,
              ]}
              disabled={logCookMutation.isPending}
            >
              <Text style={styles.actionButtonTextPrimary}>
                {logCookMutation.isPending
                  ? t.common.saving
                  : t.recipes.cookedIt}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleEditPress}
              style={styles.actionButtonSecondary}
            >
              <Text style={styles.actionButtonTextSecondary}>
                {t.recipes.editRecipe}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDeleteConfirmOpen(true)}
              style={styles.actionButtonDestructive}
              disabled={deleting}
            >
              <Text style={styles.actionButtonTextDestructive}>
                {deleting ? t.common.saving : t.recipes.deleteRecipe}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <MissingIngredientsSheet
        visible={missingModalOpen}
        t={t}
        title={t.recipes.whatsMissing}
        subtitle={recipe.title}
        items={missingRows}
        isOnList={(id) => !!ingredientStatusMap[id]?.inShoppingList}
        saving={addingMissing}
        onClose={() => setMissingModalOpen(false)}
        onConfirm={handleConfirmAddMissing}
      />

      <ConfirmDialog
        visible={deleteConfirmOpen}
        message={t.recipes.deleteConfirm.replace("{name}", recipe.title)}
        cancelLabel={t.common.cancel}
        confirmLabel={t.recipes.deleteConfirmAction}
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={() => void handleDeleteRecipe()}
      />
    </>
  );
}

const useStyles = makeStyles((color) => ({
  container: {
    flex: 1,
    backgroundColor: color.ground,
  },
  loading: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -12,
    marginTop: -12,
  },
  content: {
    paddingBottom: space.xl,
  },
  errorWrap: {
    paddingHorizontal: space.lg,
  },
  backRow: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.sm,
  },
  hero: {
    height: HERO_HEIGHT,
    width: "100%",
    backgroundColor: color.tint,
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.tint,
  },
  details: {
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
  },
  header: {
    marginBottom: space.md,
  },
  titleSection: {
    gap: space.sm,
  },
  title: {
    ...text.title,
    color: color.ink,
  },
  categoryBadge: {
    alignSelf: "flex-start",
  },
  meta: {
    flexDirection: "row",
    gap: space.lg,
    marginBottom: space.lg,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  metaText: {
    ...text.caption,
    color: color.ink,
  },
  section: {
    marginBottom: space.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: space.sm,
    marginBottom: space.md,
  },
  sectionTitle: {
    ...text.heading,
    color: color.ink,
  },
  matchText: {
    ...text.caption,
    color: color.inkMuted,
  },
  addMissingButton: {
    flex: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: space.sm,
    marginBottom: space.sm,
  },
  canMakeText: {
    ...text.label,
    color: color.success,
  },
  description: {
    ...text.body,
    color: color.ink,
  },
  ingredientsList: {
    gap: space.sm,
  },
  ingredientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: space.sm,
    borderBottomWidth: size.hairline,
    borderBottomColor: color.line,
  },
  ingredientInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  ingredientName: {
    ...text.body,
    color: color.ink,
  },
  ingredientNameMissing: {
    color: color.inkMuted,
  },
  ingredientQuantity: {
    ...text.caption,
    color: color.inkMuted,
  },
  stepsList: {
    gap: space.md,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
  },
  stepNumber: {
    ...text.label,
    color: color.ink,
    minWidth: 24,
    marginTop: 2,
  },
  stepText: {
    ...text.body,
    color: color.ink,
    flex: 1,
  },
  noSteps: {
    ...text.caption,
    color: color.inkMuted,
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: space.lg,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.md,
    marginTop: space.sm,
  },
  // "Cooked it": the one solid beet action on this screen. Same border width
  // as the outline buttons so the row heights match.
  actionButtonPrimary: {
    flex: 1,
    minWidth: 140,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: color.accent,
    alignItems: "center",
    borderWidth: size.border,
    borderColor: color.accent,
  },
  actionButtonPrimaryPressed: {
    backgroundColor: color.accentPressed,
    borderColor: color.accentPressed,
  },
  actionButtonTextPrimary: {
    ...text.button,
    color: color.onAccent,
  },
  actionButtonSecondary: {
    flex: 1,
    minWidth: 140,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: color.tint,
    alignItems: "center",
    borderWidth: size.border,
    borderColor: color.controlBorder,
  },
  actionButtonTextSecondary: {
    ...text.button,
    color: color.ink,
  },
  actionButtonDestructive: {
    flex: 1,
    minWidth: 140,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: "transparent",
    alignItems: "center",
    borderWidth: size.hairline,
    borderColor: color.controlBorder,
  },
  actionButtonTextDestructive: {
    ...text.button,
    color: color.ink,
  },
  error: {
    textAlign: "center",
    marginTop: space.xxl,
    color: color.inkMuted,
  },
}));
