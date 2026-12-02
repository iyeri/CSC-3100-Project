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
  useWindowDimensions,
  View,
} from "react-native";

import { toBookCardModel } from "../adapters/listing-adapter";
import { BookCard } from "../components/BookCard";
import { getListings } from "../services/listings-client";
import { colors, fonts, radii, spacing } from "../theme";

const PAGE_PADDING = spacing.lg;
const GRID_GAP = spacing.md;
const MAX_CONTENT_WIDTH = 560;

const androidStatusBarPadding = {
  paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight : 0,
};

export function BrowseScreen() {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [listings, setListings] = useState([]);
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const bookWidth = useMemo(
    () => (contentWidth - PAGE_PADDING * 2 - GRID_GAP) / 2,
    [contentWidth],
  );

  useEffect(() => {
    async function fetchListings() {
      try {
        const data = await getListings();
        setListings(data.map(toBookCardModel));
      } catch (error) {
        console.error("Failed to load listings:", error);
      }
    }

    fetchListings();
  }, []);

  const filteredBooks = listings.filter((book) => {
    const searchableText = [book.title, book.author, ...(book.genreNames ?? [])]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(query.toLowerCase().trim());
  });
  const hasQuery = Boolean(query.trim());

  return (
    <SafeAreaView style={[styles.safeArea, androidStatusBarPadding]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.wordmark}>OurLibrary</Text>
            <Text style={styles.headerLabel}>Browse books</Text>
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>THE COMMUNITY SHELF</Text>
            <Text style={styles.title}>Find your next read</Text>
            <Text style={styles.subtitle}>
              Search available books by title, author, or genre.
            </Text>
          </View>

          <View style={styles.searchCard}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by title, author, or genre"
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityLabel="Clear"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setQuery("")}
                style={styles.clearButton}
              >
                <Text style={styles.clearText}>×</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.resultsHeader}>
            <Text style={styles.resultsLabel}>
              {hasQuery ? "SEARCH RESULTS" : "EXPLORE THE LIBRARY"}
            </Text>
            {hasQuery ? (
              <Text style={styles.resultsCount}>
                {filteredBooks.length} found
              </Text>
            ) : null}
          </View>

          {!hasQuery ? (
            <View style={styles.messageCard}>
              <Text style={styles.messageTitle}>What are you looking for?</Text>
              <Text style={styles.messageText}>
                Try a title, author, or genre to find books shared by the
                community.
              </Text>
            </View>
          ) : filteredBooks.length > 0 ? (
            <View style={styles.bookGrid}>
              {filteredBooks.map((book) => (
                <BookCard book={book} key={book.id} width={bookWidth} />
              ))}
            </View>
          ) : (
            <View style={styles.messageCard}>
              <Text style={styles.messageTitle}>No books found</Text>
              <Text style={styles.messageText}>
                Try another title, author, or genre.
              </Text>
            </View>
          )}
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
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: PAGE_PADDING,
  },
  header: {
    height: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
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
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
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
  searchCard: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.divider,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
  },
  searchIcon: {
    color: colors.darkGreen,
    fontFamily: fonts.sansMedium,
    fontSize: 20,
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontFamily: fonts.sans,
    fontSize: 14,
    paddingVertical: spacing.md,
  },
  clearButton: {
    alignItems: "center",
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  clearText: {
    color: colors.textMuted,
    fontFamily: fonts.sansMedium,
    fontSize: 24,
  },
  resultsHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    marginTop: spacing.xl,
  },
  resultsLabel: {
    color: colors.textPrimary,
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  resultsCount: {
    color: colors.textMuted,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    textTransform: "uppercase",
  },
  messageCard: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.divider,
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  messageTitle: {
    color: colors.textPrimary,
    fontFamily: fonts.serif,
    fontSize: 20,
  },
  messageText: {
    color: colors.textMuted,
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  bookGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingTop: spacing.xs,
    rowGap: spacing.md,
  },
});
