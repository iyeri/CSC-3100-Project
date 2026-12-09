import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useEffect, useState } from "react";
import {
  LOAN_COST,
  LOAN_STATUS,
  cleanStatus,
  getLoans,
  isOpenLoan,
  requestLoan,
} from "../services/loans-client";
import { creditsLabel } from "../components/TopBar";
import { notify } from "../utils/dialogs";

import CoverPattern, { PATTERN_COUNT } from "../components/CoverPattern";
import { colors, fonts, radii, spacing } from "../theme";

// Listing detail screen — mirrors screen "02 · LISTING DETAIL" in the
// OurLibrary Figma mock. Reached by tapping a card on ListingsScreen.
//
// Props:
//   - listing: a posting from src/api/listings.js (title, author, genre,
//     condition, format, tokens, postedAt, postedBy, cover, accent).
//   - onBack: called when the user taps the back chevron.
//   - currentUserId: the signed-in user's id. When it matches the listing's
//     lender, the email and "Request to Borrow" buttons are hidden.
//   - onOpenProfile: called with the poster's user id when the poster row is
//     tapped (not offered on your own postings).
//   - onLoanRequested: called with the new loan after a request is sent.
//   - credits: the signed-in user's credit balance (null while loading),
//     shown in the top-right badge.
//
// Borrowing: the request button is only enabled for someone else's
// available book when the user has enough credits and hasn't already
// requested it. The email button stays disabled until the lender approves.
export default function ListingDetailScreen({
  listing,
  onBack,
  currentUserId,
  onOpenProfile,
  onLoanRequested,
  credits,
}) {
  // Hooks come before any early return (React's rules of hooks).
  const [requesting, setRequesting] = useState(false);
  // The user's open loan for this listing (pending or approved), if any.
  const [myLoan, setMyLoan] = useState(null);
  const [loanCheckDone, setLoanCheckDone] = useState(false);

  const isOwnListing =
    Boolean(currentUserId) && listing?.postedBy?.uid === currentUserId;

  useEffect(() => {
    if (!listing || !currentUserId || isOwnListing) return undefined;
    let cancelled = false;

    getLoans({ listing_id: listing.id, borrower: currentUserId })
      .then((loans) => {
        if (!cancelled) setMyLoan(loans.find(isOpenLoan) ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoanCheckDone(true);
      });

    return () => {
      cancelled = true;
    };
  }, [listing, currentUserId, isOwnListing]);

  if (!listing) return null;

  const canOpenProfile =
    !isOwnListing && Boolean(onOpenProfile) && Boolean(listing.postedBy?.uid);

  const patternIndex =
    typeof listing.pattern === "number"
      ? listing.pattern
      : hashId(listing.id) % PATTERN_COUNT;

  const tokensLabel = `${listing.tokens} ${listing.tokens === 1 ? "Token" : "Tokens"}`;

  const loanStatus = myLoan ? cleanStatus(myLoan.status) : null;
  const isRequested = loanStatus === LOAN_STATUS.PENDING;
  const isApproved =
    loanStatus === LOAN_STATUS.ACTIVE ||
    loanStatus === LOAN_STATUS.RETURN_REQUESTED;
  const isAvailable = listing.status === "AVAILABLE";
  const notEnoughCredits = typeof credits === "number" && credits < LOAN_COST;

  // What the borrow button says, and whether it can be pressed.
  let requestLabel = `Request to Borrow (${tokensLabel})`;
  let requestNote = null;
  if (isApproved) {
    requestLabel = "Borrowing";
    requestNote = `${listing.postedBy.name} approved your request.`;
  } else if (isRequested) {
    requestLabel = "Requested";
    requestNote = `Request sent. Waiting for ${listing.postedBy.name} to approve.`;
  } else if (!isAvailable) {
    requestLabel = "Currently lent out";
  } else if (notEnoughCredits) {
    requestLabel = "Not enough credits";
    requestNote = `You need ${LOAN_COST} ${LOAN_COST === 1 ? "credit" : "credits"} to borrow this book.`;
  }
  // Stays disabled for a moment while checking for an earlier request.
  const canRequest =
    loanCheckDone && !requesting && !myLoan && isAvailable && !notEnoughCredits;
  // You can email the lender once they've approved your request.
  const canEmail = isApproved;

  const handleMail = () => {
    if (!canEmail) return;
    notify(listing.postedBy.name, listing.postedBy.email);
  };

  const handleRequest = async () => {
    if (!canRequest) return;

    if (!currentUserId) {
      notify("Login required", "Please sign in to request this book");
      return;
    }

    try {
      setRequesting(true);

      const result = await requestLoan({
        borrower_id: currentUserId,
        lender_id: listing.postedBy.uid,
        listing_id: listing.id,
      });
      setMyLoan(result?.[0] ?? { status: LOAN_STATUS.PENDING });
      notify(
        "Borrow request sent",
        `Asked ${listing.postedBy.name} to borrow "${listing.title}" for ${tokensLabel}.`,
      );
      onLoanRequested?.(result);
    } catch (error) {
      notify(
        "Request unsuccessful",
        error.message || "Something went wrong with this loan request",
      );
    } finally {
      setRequesting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero: back + avatar + large cover on a muted sage field. */}
        <View style={styles.hero}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            hitSlop={8}
          >
            <Text style={styles.iconBtnGlyph}>‹</Text>
          </Pressable>

          <View style={styles.avatarTopRight}>
            <Text style={styles.avatarTopRightText}>
              {creditsLabel(credits)}
            </Text>
          </View>

          <View
            style={[
              styles.cover,
              { backgroundColor: listing.cover ?? listing.coverBg },
            ]}
          >
            <CoverPattern index={patternIndex} color={listing.accent} />
            <Text
              style={[styles.coverTitle, { color: listing.accent }]}
              numberOfLines={3}
            >
              {listing.title}
            </Text>
            <Text
              style={[styles.coverAuthor, { color: listing.accent }]}
              numberOfLines={1}
            >
              {listing.author.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Body: meta + tags + poster row. */}
        <View style={styles.body}>
          <Text style={styles.genre}>{listing.genre.toUpperCase()}</Text>

          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={2}>
              {listing.title}
            </Text>
            <Text style={styles.tokens}>{tokensLabel}</Text>
          </View>

          <Text style={styles.author}>{listing.author}</Text>

          <View style={styles.tagRow}>
            {listing.condition ? <Tag label={listing.condition} /> : null}
            {listing.format ? <Tag label={listing.format} /> : null}
          </View>

          {listing.postedAt ? (
            <Text style={styles.postedAt}>
              Posted {formatDate(listing.postedAt)}
            </Text>
          ) : null}

          <View style={styles.divider} />

          {/* Tapping the poster opens their profile, except on your own
              postings. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${listing.postedBy.name}'s profile`}
            disabled={!canOpenProfile}
            onPress={() => onOpenProfile(listing.postedBy.uid)}
            style={({ pressed }) => [
              styles.posterRow,
              pressed && canOpenProfile && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.posterAvatar,
                { backgroundColor: listing.postedBy.avatarBg },
              ]}
            >
              <Text style={styles.posterInitial}>
                {listing.postedBy.initial}
              </Text>
            </View>
            <Text style={styles.posterName}>{listing.postedBy.name}</Text>
            {canOpenProfile ? (
              <Text style={styles.posterChevron}>›</Text>
            ) : null}
          </Pressable>
        </View>
      </ScrollView>

      {/* Sticky bottom bar: mail + Request to Borrow. Hidden on the user's
          own postings, since you can't borrow from or email yourself. */}
      {isOwnListing ? null : (
        <View style={styles.bottomArea}>
          {requestNote ? (
            <Text style={styles.requestNote}>{requestNote}</Text>
          ) : null}
          <View style={styles.bottomBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Email ${listing.postedBy.name}`}
              accessibilityState={{ disabled: !canEmail }}
              disabled={!canEmail}
              onPress={handleMail}
              style={({ pressed }) => [
                styles.mailBtn,
                !canEmail && styles.disabled,
                pressed && canEmail && styles.pressed,
              ]}
            >
              <Text style={styles.mailGlyph}>✉</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={requestLabel}
              accessibilityState={{ disabled: !canRequest }}
              onPress={handleRequest}
              disabled={!canRequest}
              style={({ pressed }) => [
                styles.cta,
                !canRequest && styles.disabled,
                pressed && canRequest && styles.ctaPressed,
              ]}
            >
              <Text style={styles.ctaText}>{requestLabel}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

function Tag({ label }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagLabel}>{label}</Text>
    </View>
  );
}

// Deterministic hash to pick a stable cover pattern for a listing.
function hashId(id) {
  const str = String(id);
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

// "2026-10-28" -> "Oct 28, 2026"
function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

const HERO_HEIGHT = 420;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scroll: {
    paddingBottom: spacing.xxl,
  },

  // --- Hero ---
  hero: {
    height: HERO_HEIGHT,
    backgroundColor: colors.oliveGreen,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  iconBtn: {
    position: "absolute",
    top: spacing.lg,
    left: 20,
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  iconBtnGlyph: {
    fontFamily: fonts.sansBold,
    fontSize: 20,
    color: colors.textPrimary,
    lineHeight: 22,
    marginTop: -2,
  },
  // Credits pill; matches the home page badge. The number is a placeholder.
  avatarTopRight: {
    position: "absolute",
    top: spacing.lg,
    right: 20,
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    backgroundColor: colors.darkGreen,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  avatarTopRightText: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    color: colors.white,
  },
  cover: {
    width: 220,
    aspectRatio: 0.72,
    borderRadius: radii.md,
    padding: spacing.lg,
    overflow: "hidden",
    justifyContent: "flex-start",
    // Soft drop shadow to match the mock.
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  coverTitle: {
    fontFamily: fonts.serifBold,
    fontSize: 26,
    lineHeight: 30,
    color: colors.textPrimary,
  },
  coverAuthor: {
    position: "absolute",
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    fontFamily: fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.6,
    color: colors.textPrimary,
    textAlign: "center",
  },

  // --- Body ---
  body: {
    paddingHorizontal: 24,
    paddingTop: spacing.xl,
  },
  genre: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.darkGreen,
    marginBottom: spacing.md,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: {
    flex: 1,
    fontFamily: fonts.serifBold,
    fontSize: 28,
    lineHeight: 32,
    color: colors.textPrimary,
  },
  tokens: {
    fontFamily: fonts.serifBold,
    fontSize: 20,
    color: colors.darkGreen,
    marginTop: 4,
  },
  author: {
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  tagRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  tag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.chipBg,
  },
  tagLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.textPrimary,
  },
  postedAt: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.xl,
  },
  posterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  posterAvatar: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  posterInitial: {
    fontFamily: fonts.serifBold,
    fontSize: 16,
    color: colors.white,
  },
  posterName: {
    flex: 1,
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  posterChevron: {
    fontFamily: fonts.sans,
    fontSize: 22,
    color: colors.textMuted,
  },

  // --- Bottom bar ---
  // Wraps the note above the buttons and the buttons themselves.
  bottomArea: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.white,
  },
  requestNote: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
    paddingHorizontal: 20,
    paddingTop: spacing.md,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  // Greyed out: the email button before approval, and the borrow button
  // when the user can't request.
  disabled: {
    opacity: 0.4,
  },
  mailBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  mailGlyph: {
    fontSize: 20,
    color: colors.textPrimary,
  },
  cta: {
    flex: 1,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.darkGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaPressed: {
    opacity: 0.85,
  },
  ctaText: {
    fontFamily: fonts.sansBold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.6,
  },
});
