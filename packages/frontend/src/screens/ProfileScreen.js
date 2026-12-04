import { useMemo, useState, useEffect } from "react";
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";

import { BookCard } from "../components/BookCard";
import { BottomNav } from "../components/BottomNav";
import CategoryChips from "../components/CategoryChips";
import { CurrentReadCard } from "../components/CurrentReadCard";
import { ReviewCard } from "../components/ReviewCard";
//import { books as initialBooks, profile, reviews } from "../data/profile";
import { getGenres } from "../services/add-client";
import {
  addCurrentRead,
  addProfilePreferences,
  deleteProfilePreferences,
  getBooks,
  getCurrentReads,
  getProfile,
  getProfilePreferences,
  getReviews,
  removeCurrentRead,
  updateProfile,
} from "../services/profile-client";
import { toBookCardModel } from "../adapters/listing-adapter";
import {
  toCurrentReadModel,
  toProfileModel,
} from "../adapters/profile-adapter";

// Used to compute card widths. Keep in sync with px-18 / max-w-[560px] in the
// classNames below.
const PAGE_PADDING = 18;
const GRID_GAP = 12;
const MAX_CONTENT_WIDTH = 560;

const androidStatusBarPadding = {
  paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight : 0,
};

function tabClass(active) {
  return `flex-1 py-12 items-center rounded-full ${
    active ? "bg-dark-green" : "bg-chip-bg"
  }`;
}

function tabTextClass(active) {
  return `text-11 font-semibold tracking-[0.4px] ${
    active ? "text-white" : "text-text-muted"
  }`;
}

function HeaderButton({
  accessibilityExpanded,
  accessibilityLabel,
  children,
  onPress,
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={
        accessibilityExpanded === undefined
          ? undefined
          : { expanded: accessibilityExpanded }
      }
      hitSlop={10}
      onPress={onPress}
      className="w-34 h-34 rounded-17 border border-divider bg-white items-center justify-center active:opacity-[0.58]"
    >
      <Text className="text-text-primary text-16 leading-19 font-semibold">
        {children}
      </Text>
    </Pressable>
  );
}

function EditProfilePanel({
  draft,
  genres,
  isSaving,
  onCancel,
  onChange,
  onChangeGenres,
  onSave,
  saveError,
  selectedGenreIds,
}) {
  return (
    <View className="mt-20 rounded-22 border border-divider bg-white p-16">
      <View className="flex-row items-center justify-between mb-16">
        <Text className="text-text-primary font-serif text-22">
          Edit profile
        </Text>
        <Pressable
          accessibilityLabel="Close profile editor"
          accessibilityRole="button"
          onPress={onCancel}
          className="w-32 h-32 rounded-16 bg-chip-bg items-center justify-center"
        >
          <Text className="text-text-primary text-20 leading-22">×</Text>
        </Pressable>
      </View>

      <Text className="text-text-primary text-11 font-semibold tracking-[0.7px]">
        DISPLAY NAME
      </Text>
      <TextInput
        value={draft.name}
        onChangeText={(value) => onChange("name", value)}
        placeholder="Your name"
        placeholderTextColor="#6B736C"
        className="min-h-48 rounded-12 border border-divider bg-off-white px-12 mt-6 text-text-primary text-14"
      />

      <Text className="text-text-primary text-11 font-semibold tracking-[0.7px] mt-16">
        BIO
      </Text>
      <TextInput
        multiline
        value={draft.bio}
        onChangeText={(value) => onChange("bio", value)}
        placeholder="Tell the community about yourself"
        placeholderTextColor="#6B736C"
        textAlignVertical="top"
        className="min-h-96 rounded-12 border border-divider bg-off-white px-12 py-10 mt-6 text-text-primary text-14"
      />

      <Text className="text-text-primary text-11 font-semibold tracking-[0.7px] mt-16">
        COMMUNITY
      </Text>
      <View className="flex-row gap-8 mt-6">
        {[true, false].map((onCampus) => {
          const isSelected = draft.on_campus === onCampus;
          const label = onCampus ? "On campus" : "Off campus";

          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Set community to ${label}`}
              onPress={() => onChange("on_campus", onCampus)}
              className={`flex-1 min-h-44 rounded-full items-center justify-center ${
                isSelected ? "bg-dark-green" : "bg-chip-bg"
              }`}
            >
              <Text
                className={`text-12 font-semibold ${
                  isSelected ? "text-white" : "text-text-primary"
                }`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="text-text-primary text-11 font-semibold tracking-[0.7px] mt-18">
        FAVORITE GENRES
      </Text>
      <Text className="text-text-muted text-12 leading-18 mt-4">
        Choose the genres you want to see more often.
      </Text>
      <CategoryChips
        categories={genres}
        selectedGenreIds={selectedGenreIds}
        onChange={onChangeGenres}
        multiple
      />

      {saveError ? (
        <Text className="text-coral text-12 leading-18 mt-10">{saveError}</Text>
      ) : null}

      <View className="flex-row gap-8 mt-18">
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          className="flex-1 min-h-46 rounded-full border border-divider bg-white items-center justify-center"
        >
          <Text className="text-text-primary text-12 font-semibold">
            CANCEL
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isSaving }}
          disabled={isSaving}
          onPress={onSave}
          className={`flex-1 min-h-46 rounded-full bg-dark-green items-center justify-center ${
            isSaving ? "opacity-50" : "active:opacity-[0.7]"
          }`}
        >
          <Text className="text-white text-12 font-semibold">
            {isSaving ? "SAVING..." : "SAVE CHANGES"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function ProfileScreen({ userId, onLogout }) {
  const [activeTab, setActiveTab] = useState("library");
  const [profile, setProfile] = useState(null);
  const [profileRecord, setProfileRecord] = useState(null);
  const [genres, setGenres] = useState([]);
  const [preferenceGenreIds, setPreferenceGenreIds] = useState([]);
  const [books, setBooks] = useState([]);
  const [currentReads, setCurrentReads] = useState([]);
  const [currentReadError, setCurrentReadError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [draftGenreIds, setDraftGenreIds] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  useEffect(() => {
    let cancelled = false;

    async function loadProfileData() {
      try {
        setLoadError(null);

        const [
          profileData,
          booksData,
          reviewsData,
          preferences,
          genreData,
          readsData,
        ] = await Promise.all([
          getProfile(userId),
          getBooks(userId),
          getReviews(userId),
          getProfilePreferences(userId),
          getGenres(),
          getCurrentReads(userId),
        ]);

        if (!cancelled) {
          const preferenceIds = preferences.map((item) => item.genre_id);
          const interestNames = genreData
            .filter((genre) => preferenceIds.includes(genre.genre_id))
            .map((genre) => genre.name);

          setProfile(
            toProfileModel(profileData, booksData, reviewsData, interestNames),
          );
          setProfileRecord(profileData);
          setGenres(genreData);
          setPreferenceGenreIds(preferenceIds);
          const mappedReads = readsData.map(toCurrentReadModel);
          const readBookIds = new Set(mappedReads.map((read) => read.bookId));

          setBooks(
            booksData.map((listing) => {
              const book = toBookCardModel(listing);
              return {
                ...book,
                isCurrentRead: readBookIds.has(book.book_id),
              };
            }),
          );
          setCurrentReads(mappedReads);
          setReviews(reviewsData);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load profile data:", error);
          setLoadError(error.message || "Unable to load profile data.");
        }
      }
    }

    loadProfileData();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggleCurrentRead = async (book) => {
    const bookId = book.book_id ?? book.bookId;
    const existingRead = currentReads.find((read) => read.bookId === bookId);

    if (!bookId) {
      return;
    }

    setCurrentReadError(null);

    try {
      if (existingRead) {
        await removeCurrentRead(userId, bookId);
        setCurrentReads((reads) =>
          reads.filter((read) => read.bookId !== bookId),
        );
        setBooks((items) =>
          items.map((item) =>
            item.book_id === bookId ? { ...item, isCurrentRead: false } : item,
          ),
        );
        return;
      }

      const rows = await addCurrentRead(userId, bookId);
      const addedRead = toCurrentReadModel(rows[0], currentReads.length);
      setCurrentReads((reads) => [...reads, addedRead]);
      setBooks((items) =>
        items.map((item) =>
          item.book_id === bookId ? { ...item, isCurrentRead: true } : item,
        ),
      );
    } catch (error) {
      setCurrentReadError(
        error.message || "Unable to update your current reads.",
      );
    }
  };

  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const bookWidth = useMemo(
    () => (contentWidth - PAGE_PADDING * 2 - GRID_GAP) / 2,
    [contentWidth],
  );

  const handleLogout = async () => {
    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await onLogout?.();
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const openEditor = () => {
    setSaveError(null);
    setDraft({
      name: profileRecord.name ?? "",
      bio: profileRecord.bio ?? "",
      on_campus: profileRecord.on_campus === true,
    });
    setDraftGenreIds(preferenceGenreIds);
    setIsEditing(true);
  };

  const saveProfile = async () => {
    setIsSaving(true);
    setSaveError(null);

    try {
      const updatedUsers = await updateProfile(userId, {
        name: draft.name.trim() || null,
        bio: draft.bio.trim() || null,
        on_campus: draft.on_campus,
      });
      const updatedUser = updatedUsers[0];
      const removedGenreIds = preferenceGenreIds.filter(
        (genreId) => !draftGenreIds.includes(genreId),
      );
      const addedGenreIds = draftGenreIds.filter(
        (genreId) => !preferenceGenreIds.includes(genreId),
      );

      if (removedGenreIds.length > 0) {
        await deleteProfilePreferences(userId, removedGenreIds);
      }
      if (addedGenreIds.length > 0) {
        await addProfilePreferences(userId, addedGenreIds);
      }

      const interestNames = genres
        .filter((genre) => draftGenreIds.includes(genre.genre_id))
        .map((genre) => genre.name);
      setProfile(toProfileModel(updatedUser, books, reviews, interestNames));
      setProfileRecord(updatedUser);
      setPreferenceGenreIds(draftGenreIds);
      setIsEditing(false);
    } catch (error) {
      setSaveError(error.message || "Unable to save your profile.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loadError) {
    return (
      <SafeAreaView className="flex-1 bg-off-white items-center justify-center px-20">
        <Text className="text-coral text-center">{loadError}</Text>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView className="flex-1 bg-off-white items-center justify-center">
        <Text className="text-text-muted">Loading profile…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-off-white"
      style={androidStatusBarPadding}
    >
      <View className="flex-1 bg-off-white">
        <ScrollView
          contentContainerClassName="pb-16"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-[560px] self-center bg-off-white px-18">
            <View className="relative z-50 h-62 flex-row items-center justify-between border-b border-divider">
              <Text className="text-dark-green font-serif text-19">
                OurLibrary
              </Text>
              <View className="flex-row items-center gap-8">
                <HeaderButton accessibilityLabel="Share profile">
                  ↗
                </HeaderButton>
                <View className="relative z-50">
                  <HeaderButton
                    accessibilityExpanded={isMenuOpen}
                    accessibilityLabel="Profile menu"
                    onPress={() => {
                      setLogoutError(null);
                      setIsMenuOpen((open) => !open);
                    }}
                  >
                    •••
                  </HeaderButton>

                  {isMenuOpen ? (
                    <View className="absolute right-0 top-42 z-50 w-[180px] rounded-14 border border-divider bg-white p-8 shadow-sm">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isLoggingOut }}
                        disabled={isLoggingOut}
                        onPress={handleLogout}
                        className={`h-40 rounded-10 bg-coral items-center justify-center ${
                          isLoggingOut ? "opacity-50" : "active:opacity-[0.7]"
                        }`}
                      >
                        <Text className="text-white text-12 font-semibold tracking-[0.5px]">
                          {isLoggingOut ? "LOGGING OUT..." : "LOG OUT"}
                        </Text>
                      </Pressable>

                      {logoutError ? (
                        <Text className="text-coral text-11 leading-15 text-center mt-7">
                          {logoutError}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            <View className="items-center pt-30">
              <View className="relative">
                <View className="w-104 h-104 rounded-52 bg-sage-green items-center justify-center">
                  <Text className="text-text-primary font-serif text-30 leading-36 tracking-[-0.6px]">
                    {profile.initials}
                  </Text>
                </View>
                <View className="absolute right-2 bottom-8 w-19 h-19 rounded-10 bg-dark-green border-[3px] border-off-white" />
              </View>

              <Text className="text-text-primary font-serif text-29 leading-35 tracking-[-0.4px] mt-15">
                {profile.name}
              </Text>
              <Text className="text-text-muted text-14 mt-2">
                {profile.handle}
              </Text>
              <View className="flex-row items-center gap-6 mt-10">
                <Text className="text-dark-green text-9">◆</Text>
                <Text className="text-text-primary text-12 font-medium">
                  {profile.community}
                </Text>
              </View>
            </View>

            <View className="flex-row items-stretch mt-24 py-16 bg-white rounded-22 border border-divider">
              {profile.stats.map((stat, index) => (
                <View
                  key={stat.label}
                  className={`flex-1 items-center justify-center ${
                    index < profile.stats.length - 1
                      ? "border-r border-divider"
                      : ""
                  }`}
                >
                  <Text className="text-text-primary font-serif text-19">
                    {stat.value}
                  </Text>
                  <Text className="text-text-muted text-11 mt-2 font-medium">
                    {stat.label}
                  </Text>
                </View>
              ))}
            </View>

            <Text className="text-text-primary font-serif-regular text-14 leading-21 text-center px-10 mt-20">
              {profile.bio}
            </Text>

            <View className="flex-row flex-wrap justify-center gap-7 mt-15">
              {profile.interests.map((interest) => (
                <View
                  key={interest}
                  className="bg-chip-bg rounded-full px-11 py-6"
                >
                  <Text className="text-text-primary text-10 font-medium">
                    {interest}
                  </Text>
                </View>
              ))}
            </View>

            <View className="mt-22">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                onPress={openEditor}
                className="h-47 bg-dark-green rounded-full items-center justify-center active:opacity-[0.58]"
              >
                <Text className="text-white text-12 font-semibold tracking-[0.5px]">
                  EDIT PROFILE
                </Text>
              </Pressable>
            </View>

            {isEditing ? (
              <EditProfilePanel
                draft={draft}
                genres={genres}
                isSaving={isSaving}
                onCancel={() => setIsEditing(false)}
                onChange={(field, value) =>
                  setDraft((current) => ({ ...current, [field]: value }))
                }
                onChangeGenres={setDraftGenreIds}
                onSave={saveProfile}
                saveError={saveError}
                selectedGenreIds={draftGenreIds}
              />
            ) : null}

            {/* <View className="flex-row items-center bg-acid mt-18 px-14 py-13">
              <View className="w-34 h-34 rounded-17 bg-ink items-center justify-center">
                <Text className="text-acid text-18 font-black">↺</Text>
              </View>
              <View className="flex-1 ml-11">
                <Text className="text-ink text-10 font-black tracking-[0.9px]">COMMUNITY READER</Text>
                <Text className="text-ink text-12 mt-2">12 successful local handoffs</Text>
              </View>
              <Text className="text-ink text-26 font-normal">›</Text>
            </View> */}

            <View className="mt-26">
              <View className="flex-row items-center justify-between mb-12">
                <Text className="text-text-primary font-serif text-20">
                  CURRENTLY READING
                </Text>
                <Text className="text-text-muted text-13 font-medium">
                  {currentReads.length}
                </Text>
              </View>
              {currentReads.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerClassName="gap-10"
                >
                  {currentReads.map((book) => (
                    <CurrentReadCard
                      book={book}
                      key={book.id}
                      onRemove={() => toggleCurrentRead(book)}
                    />
                  ))}
                </ScrollView>
              ) : (
                <View className="border border-divider rounded-18 bg-white px-14 py-16">
                  <Text className="text-muted text-12 leading-18 text-center">
                    Nothing on the nightstand. Tap “+ READING” on a book in your
                    library to add it here.
                  </Text>
                </View>
              )}
              {currentReadError ? (
                <Text className="text-coral text-12 leading-18 mt-10">
                  {currentReadError}
                </Text>
              ) : null}
            </View>

            <View className="flex-row mt-30 gap-8">
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === "library" }}
                onPress={() => setActiveTab("library")}
                className={tabClass(activeTab === "library")}
              >
                <Text className={tabTextClass(activeTab === "library")}>
                  LIBRARY · {books.length}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === "reviews" }}
                onPress={() => setActiveTab("reviews")}
                className={tabClass(activeTab === "reviews")}
              >
                <Text className={tabTextClass(activeTab === "reviews")}>
                  REVIEWS · {reviews.length}
                </Text>
              </Pressable>
            </View>

            {activeTab === "library" ? (
              <View className="flex-row flex-wrap justify-between pt-18">
                {books.map((book) => (
                  <BookCard
                    book={book}
                    key={book.id}
                    onToggleCurrentRead={() => toggleCurrentRead(book)}
                    width={bookWidth}
                  />
                ))}
              </View>
            ) : (
              <View className="pb-18">
                {reviews.map((review) => (
                  <ReviewCard key={review.review_id} review={review} />
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
