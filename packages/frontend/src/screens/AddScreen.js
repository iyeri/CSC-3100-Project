import { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import CategoryChips from "../components/CategoryChips";
import { addBookListing, getGenres } from "../services/add-client";
import { colors, fonts, radii, spacing } from "../theme";

const CONDITION_OPTIONS = ["Like New", "Good", "Fair", "Poor", "Other"];

const androidStatusBarPadding = {
  paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight : 0,
};

export function AddScreen({ onAddListing }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genres, setGenres] = useState([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState([]);
  const [genreLoading, setGenreLoading] = useState(true);
  const [genreError, setGenreError] = useState(null);
  const [selectedCondition, setSelectedCondition] = useState("Good");
  const [otherCondition, setOtherCondition] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitMessage, setSubmitMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGenres() {
      try {
        setGenreError(null);
        const data = await getGenres();

        if (!cancelled) {
          setGenres(data);
        }
      } catch (error) {
        if (!cancelled) {
          setGenreError(error.message || "Unable to load genres.");
        }
      } finally {
        if (!cancelled) {
          setGenreLoading(false);
        }
      }
    }

    fetchGenres();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedGenreNames = useMemo(
    () =>
      genres
        .filter((genre) => selectedGenreIds.includes(genre.genre_id))
        .map((genre) => genre.name),
    [genres, selectedGenreIds],
  );

  const handleAdd = async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitMessage(null);

    try {
      const condition =
        selectedCondition === "Other"
          ? otherCondition.trim()
          : selectedCondition;

      if (!condition) {
        throw new TypeError("Describe the condition for the Other option.");
      }

      const listing = await addBookListing({
        title,
        author,
        genreIds: selectedGenreIds,
        status: "Available",
        condition,
      });

      await onAddListing?.(listing);
      setTitle("");
      setAuthor("");
      setSelectedGenreIds([]);
      setSelectedCondition("Good");
      setOtherCondition("");
      setSubmitMessage("Your listing was added.");
    } catch (error) {
      console.error("Failed to add listing:", error);
      setSubmitError(error.message || "Unable to add the listing.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const listingSummary = [
    title,
    author,
    selectedGenreNames.join(", "),
    "Available",
    selectedCondition === "Other" ? otherCondition : selectedCondition,
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n");

  return (
    <SafeAreaView style={[styles.safeArea, androidStatusBarPadding]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.wordmark}>OurLibrary</Text>
            <Text style={styles.headerLabel}>New listing</Text>
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>SHARE WITH THE COMMUNITY</Text>
            <Text style={styles.title}>Add a book to the library</Text>
            <Text style={styles.subtitle}>
              Give another reader the chance to discover one of your books.
            </Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>BOOK TITLE</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Beloved"
                placeholderTextColor={colors.textMuted}
                style={styles.textInput}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>AUTHOR</Text>
              <TextInput
                value={author}
                onChangeText={setAuthor}
                placeholder="e.g. Toni Morrison"
                placeholderTextColor={colors.textMuted}
                style={styles.textInput}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>GENRES</Text>
              <Text style={styles.helpText}>
                Select one or more categories.
              </Text>
              {genreLoading ? (
                <Text style={styles.helpText}>Loading genres…</Text>
              ) : (
                <CategoryChips
                  categories={genres}
                  selectedGenreIds={selectedGenreIds}
                  onChange={setSelectedGenreIds}
                  multiple
                />
              )}
              {genreError ? (
                <Text style={styles.error}>{genreError}</Text>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>CONDITION</Text>
              <Text style={styles.helpText}>
                New listings are available by default.
              </Text>
              <View style={styles.conditionOptions}>
                {CONDITION_OPTIONS.map((option) => {
                  const isSelected = selectedCondition === option;

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityLabel={`Select condition ${option}`}
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setSelectedCondition(option)}
                      style={[
                        styles.conditionChip,
                        isSelected && styles.conditionChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.conditionChipText,
                          isSelected && styles.conditionChipTextSelected,
                        ]}
                      >
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {selectedCondition === "Other" ? (
                <TextInput
                  value={otherCondition}
                  onChangeText={setOtherCondition}
                  placeholder="Describe the condition"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.textInput, styles.otherInput]}
                />
              ) : null}
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>YOUR LISTING</Text>
              <Text style={styles.summaryText}>
                {listingSummary || "Your book details will appear here."}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting }}
              disabled={isSubmitting}
              onPress={handleAdd}
              style={[
                styles.submitButton,
                isSubmitting && styles.disabledButton,
              ]}
            >
              <Text style={styles.submitButtonText}>
                {isSubmitting ? "Adding your book…" : "Add to the library"}
              </Text>
            </Pressable>

            {submitError ? (
              <Text style={styles.error}>{submitError}</Text>
            ) : null}
            {submitMessage ? (
              <Text style={styles.success}>{submitMessage}</Text>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.offWhite,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  content: {
    alignSelf: "center",
    maxWidth: 560,
    paddingHorizontal: spacing.lg,
    width: "100%",
  },
  header: {
    alignItems: "center",
    borderBottomColor: colors.divider,
    borderBottomWidth: 1,
    flexDirection: "row",
    height: 62,
    justifyContent: "space-between",
  },
  wordmark: {
    color: colors.darkGreen,
    fontFamily: fonts.serif,
    fontSize: 19,
  },
  headerLabel: {
    color: colors.textMuted,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
  },
  intro: {
    paddingBottom: spacing.xl,
    paddingTop: spacing.xxl,
  },
  eyebrow: {
    color: colors.darkGreen,
    fontFamily: fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fonts.serifBold,
    fontSize: 31,
    lineHeight: 37,
    marginTop: spacing.sm,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
  },
  formCard: {
    backgroundColor: colors.white,
    borderColor: colors.divider,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
  },
  fieldGroup: {
    marginBottom: spacing.xl,
  },
  label: {
    color: colors.textPrimary,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  helpText: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
  textInput: {
    backgroundColor: colors.offWhite,
    borderColor: colors.divider,
    borderRadius: radii.md,
    borderWidth: 1,
    color: colors.textPrimary,
    fontFamily: fonts.sans,
    fontSize: 14,
    marginTop: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  conditionOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  conditionChip: {
    backgroundColor: colors.chipBg,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  conditionChipSelected: {
    backgroundColor: colors.chipActive,
  },
  conditionChipText: {
    color: colors.textPrimary,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
  },
  conditionChipTextSelected: {
    color: colors.white,
  },
  otherInput: {
    marginTop: spacing.md,
  },
  summaryCard: {
    backgroundColor: colors.cream,
    borderRadius: radii.lg,
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  summaryLabel: {
    color: colors.darkGreen,
    fontFamily: fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
  },
  summaryText: {
    color: colors.textPrimary,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  submitButton: {
    alignItems: "center",
    backgroundColor: colors.darkGreen,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 50,
  },
  disabledButton: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: colors.white,
    fontFamily: fonts.sansBold,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  error: {
    color: colors.coral,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.md,
  },
  success: {
    color: colors.darkGreen,
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.md,
  },
});
