import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  cleanStatus,
  confirmReturn,
  getLoans,
  handleLoanRequest,
  deleteLoanRequest,
  isOverdue,
  LOAN_STATUS,
} from "../services/loans-client";
import { confirmAction, notify } from "../utils/dialogs";

// onCreditsChanged: called after an action that can change credits (approving
// takes one from the borrower; a return gives it back).
export default function LoansScreen({
  currentUserId,
  userId,
  user,
  onCreditsChanged,
}) {
  const signedInUserId = currentUserId ?? userId ?? user?.uid ?? user?.id;

  const [loans, setLoans] = useState([]);
  const [selectedTab, setSelectedTab] = useState("outgoing");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Get all loans
  const loadLoans = useCallback(async () => {
    try {
      setError("");

      const response = await getLoans();

      const loanList = Array.isArray(response)
        ? response
        : (response?.loans ?? response?.data?.loans ?? response?.data ?? []);

      setLoans(Array.isArray(loanList) ? loanList : []);
    } catch (err) {
      setError(err.message || "Could not load loans.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLoans();
  }, [loadLoans]);

  // Refresh loans
  const onRefresh = () => {
    setRefreshing(true);
    loadLoans();
  };

  // Ask to confirm, run a loan action, then reload the screen. Uses
  // confirmAction so it also works in the browser.
  const performAction = async (message, action) => {
    const confirmed = await confirmAction("Confirm Action", message);
    if (!confirmed) return;

    try {
      await action();
      await loadLoans();
      onCreditsChanged?.();
    } catch (err) {
      notify("Error", err.message || "Something went wrong.");
    }
  };

  // Cancel an outgoing pending request
  const cancelRequest = (loan) => {
    performAction("Are you sure you want to cancel this request?", () =>
      deleteLoanRequest({
        loan_id: loan.loan_id,
        userId: signedInUserId,
        borrower: loan.borrower_id,
        status: loan.status,
      }),
    );
  };

  // Accept or decline an incoming request
  const respondToRequest = (loan, verdict) => {
    performAction(`Are you sure you want to ${verdict} this request?`, () =>
      handleLoanRequest({
        loan_id: loan.loan_id,
        userId: signedInUserId,
        lender: loan.lender_id,
        verdict,
      }),
    );
  };

  // Lender confirms the borrower gave the book back. The loan closes and the
  // book becomes available again.
  const markReturned = (loan) => {
    performAction("Did the borrower return the book?", () =>
      confirmReturn({
        loan_id: loan.loan_id,
        userId: signedInUserId,
        lender: loan.lender_id,
      }),
    );
  };

  // Separate outgoing and incoming loans
  const outgoingLoans = loans.filter(
    (loan) => loan.borrower_id === signedInUserId,
  );

  const incomingLoans = loans.filter(
    (loan) => loan.lender_id === signedInUserId,
  );

  const displayedLoans =
    selectedTab === "outgoing" ? outgoingLoans : incomingLoans;

  // Organize loans by status
  const pendingLoans = displayedLoans.filter(
    (loan) => cleanStatus(loan.status) === LOAN_STATUS.PENDING,
  );

  const activeLoans = displayedLoans.filter(
    (loan) =>
      cleanStatus(loan.status) === LOAN_STATUS.ACTIVE ||
      cleanStatus(loan.status) === LOAN_STATUS.RETURN_REQUESTED,
  );

  const closedLoans = displayedLoans.filter(
    (loan) => cleanStatus(loan.status) === LOAN_STATUS.CLOSED,
  );

  const declinedLoans = displayedLoans.filter(
    (loan) => cleanStatus(loan.status) === LOAN_STATUS.DECLINED,
  );

  if (!signedInUserId) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Please sign in to view your loans.</Text>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#315C48" />
        <Text style={styles.loadingText}>Loading loans...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>My Loans</Text>

          <Pressable onPress={onRefresh}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {/* Incoming / Outgoing tabs */}
        <View style={styles.tabContainer}>
          <Pressable
            testID="loans-tab-outgoing"
            style={[
              styles.tab,
              selectedTab === "outgoing" && styles.selectedTab,
            ]}
            onPress={() => setSelectedTab("outgoing")}
          >
            <Text
              style={[
                styles.tabText,
                selectedTab === "outgoing" && styles.selectedTabText,
              ]}
            >
              Outgoing
            </Text>
          </Pressable>

          <Pressable
            testID="loans-tab-incoming"
            style={[
              styles.tab,
              selectedTab === "incoming" && styles.selectedTab,
            ]}
            onPress={() => setSelectedTab("incoming")}
          >
            <Text
              style={[
                styles.tabText,
                selectedTab === "incoming" && styles.selectedTabText,
              ]}
            >
              Incoming
            </Text>
          </Pressable>
        </View>

        {/* Pending and Active columns */}
        <View style={styles.columnsContainer}>
          <View style={styles.loanColumn}>
            <Text style={styles.sectionTitle}>Pending</Text>

            {pendingLoans.length === 0 ? (
              <EmptyMessage text="No pending loans" />
            ) : (
              pendingLoans.map((loan) => (
                <LoanCard
                  key={loan.loan_id}
                  loan={loan}
                  isOutgoing={selectedTab === "outgoing"}
                  onCancel={() => cancelRequest(loan)}
                  onAccept={() => respondToRequest(loan, "accept")}
                  onDecline={() => respondToRequest(loan, "decline")}
                />
              ))
            )}
          </View>

          <View style={styles.loanColumn}>
            <Text style={styles.sectionTitle}>Active</Text>

            {activeLoans.length === 0 ? (
              <EmptyMessage text="No active loans" />
            ) : (
              activeLoans.map((loan) => (
                <LoanCard
                  key={loan.loan_id}
                  loan={loan}
                  isOutgoing={selectedTab === "outgoing"}
                  onMarkReturned={() => markReturned(loan)}
                />
              ))
            )}
          </View>
        </View>

        {/* Closed loans */}
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Closed Loans</Text>

          {closedLoans.length === 0 ? (
            <EmptyMessage text="No closed loans yet" />
          ) : (
            closedLoans.map((loan) => (
              <LoanCard
                key={loan.loan_id}
                loan={loan}
                isOutgoing={selectedTab === "outgoing"}
              />
            ))
          )}
        </View>

        {/* Declined requests */}
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Declined Requests</Text>

          {declinedLoans.length === 0 ? (
            <EmptyMessage text="No declined requests" />
          ) : (
            declinedLoans.map((loan) => (
              <LoanCard
                key={loan.loan_id}
                loan={loan}
                isOutgoing={selectedTab === "outgoing"}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Individual loan card
function LoanCard({
  loan,
  isOutgoing,
  onCancel,
  onAccept,
  onDecline,
  onMarkReturned,
}) {
  const listing = loan.listing ?? loan.listings ?? {};
  const book = listing.book ?? listing.books ?? loan.book ?? loan.books ?? {};

  const title = book.title ?? listing.title ?? loan.title ?? "Untitled Book";

  const author =
    book.author ?? listing.author ?? loan.author ?? "Unknown Author";

  // The other person on the loan: the lender if you're borrowing, the
  // borrower if you're lending.
  const other = (isOutgoing ? loan.lender : loan.borrower) ?? {};
  const otherPerson =
    other.name ||
    other.username ||
    (isOutgoing ? loan.lender_name : loan.borrower_name) ||
    (isOutgoing ? "Lender" : "Borrower");

  const status = cleanStatus(loan.status);
  const isActive =
    status === LOAN_STATUS.ACTIVE || status === LOAN_STATUS.RETURN_REQUESTED;
  const overdue = isActive && isOverdue(loan);

  const statusLabel = status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <View
      testID={`loan-card-${isOutgoing ? "outgoing" : "incoming"}-${loan.loan_id}`}
      style={styles.loanCard}
    >
      <View style={styles.bookCover}>
        <Text style={styles.bookInitial}>{title.charAt(0).toUpperCase()}</Text>
        {/* Red "!" on the borrower's card once the two weeks are up. */}
        {overdue && isOutgoing ? (
          <View accessibilityLabel="Overdue" style={styles.overdueBadge}>
            <Text style={styles.overdueBadgeText}>!</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.directionTag}>
        {isOutgoing ? "OUTGOING" : "INCOMING"}
      </Text>

      <Text style={styles.bookTitle} numberOfLines={2}>
        {title}
      </Text>

      <Text style={styles.bookAuthor} numberOfLines={2}>
        {author}
      </Text>

      <Text style={styles.personText} numberOfLines={1}>
        {isOutgoing ? "Lender" : "Borrower"}: {otherPerson}
      </Text>

      {/* Emails are shared once the request is approved. */}
      {isActive && other.calpoly_email ? (
        <Text style={styles.emailText} numberOfLines={1}>
          {other.calpoly_email}
        </Text>
      ) : null}

      <Text style={styles.statusText}>{statusLabel}</Text>

      {overdue && isOutgoing ? (
        <Text style={styles.overdueText}>You must return the book now.</Text>
      ) : null}

      {/* Pending actions */}
      {status === LOAN_STATUS.PENDING &&
        (isOutgoing ? (
          <ActionButton label="Cancel Request" onPress={onCancel} secondary />
        ) : (
          <>
            <ActionButton label="Accept" onPress={onAccept} />
            <ActionButton label="Decline" onPress={onDecline} secondary />
          </>
        ))}

      {/* Active: only the lender can confirm the book came back. */}
      {isActive && !isOutgoing ? (
        <ActionButton
          label="✓ Did the borrower return the book?"
          onPress={onMarkReturned}
        />
      ) : null}
    </View>
  );
}

// Empty section message
function EmptyMessage({ text }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

// Reusable action button
function ActionButton({ label, onPress, secondary }) {
  return (
    <Pressable
      testID={`loan-action-${label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")}`}
      accessibilityRole="button"
      style={[styles.actionButton, secondary && styles.secondaryButton]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.actionButtonText,
          secondary && styles.secondaryButtonText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F6F0",
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 35,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#263D32",
  },

  refreshText: {
    color: "#315C48",
    fontWeight: "600",
  },

  loadingText: {
    textAlign: "center",
    marginTop: 12,
    color: "#555",
  },

  errorText: {
    color: "#B42318",
    marginBottom: 12,
  },

  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#EAE8E0",
    borderRadius: 10,
    padding: 4,
    marginBottom: 22,
  },

  tab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    borderRadius: 8,
  },

  selectedTab: {
    backgroundColor: "#315C48",
  },

  tabText: {
    color: "#555",
    fontWeight: "600",
  },

  selectedTabText: {
    color: "#FFFFFF",
  },

  columnsContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },

  loanColumn: {
    flex: 1,
    minWidth: 0,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#263D32",
    marginBottom: 12,
  },

  loanCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E6E3DA",
  },

  bookCover: {
    height: 105,
    width: "100%",
    backgroundColor: "#DCE5DB",
    borderRadius: 7,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 9,
  },

  bookInitial: {
    fontSize: 34,
    fontWeight: "bold",
    color: "#315C48",
  },

  bookTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#263D32",
    marginBottom: 4,
  },

  bookAuthor: {
    fontSize: 12,
    color: "#777",
    marginBottom: 8,
  },

  personText: {
    fontSize: 11,
    color: "#555",
    marginBottom: 7,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#315C48",
    textTransform: "capitalize",
    marginBottom: 8,
  },

  actionButton: {
    backgroundColor: "#315C48",
    paddingVertical: 9,
    paddingHorizontal: 5,
    borderRadius: 7,
    alignItems: "center",
    marginTop: 5,
  },

  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
    textAlign: "center",
  },

  secondaryButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#315C48",
  },

  secondaryButtonText: {
    color: "#315C48",
  },

  directionTag: {
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.8,
    color: "#315C48",
    marginBottom: 4,
  },

  emailText: {
    fontSize: 11,
    color: "#315C48",
    marginBottom: 7,
  },

  overdueBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#B42318",
    alignItems: "center",
    justifyContent: "center",
  },

  overdueBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },

  overdueText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#B42318",
    marginBottom: 8,
  },

  waitingText: {
    fontSize: 11,
    color: "#777",
    textAlign: "center",
    marginTop: 5,
  },

  emptyCard: {
    backgroundColor: "#EAE8E0",
    borderRadius: 9,
    padding: 12,
    minHeight: 85,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },

  emptyText: {
    fontSize: 12,
    color: "#777",
    textAlign: "center",
  },

  historySection: {
    marginTop: 22,
  },
});
