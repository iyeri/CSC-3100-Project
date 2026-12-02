import { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  Text,
  View,
  TextInput,
} from "react-native";

import CategoryChips from "../components/CategoryChips";
import { addBookListing, getGenres } from "../services/add-client";
import { colors } from "../theme";

const androidStatusBarPadding = {
  paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight : 0,
};

const INPUT_ROW_CLASS = "min-h-48 flex-row items-center bg-canvas px-12 gap-10";
const INPUT_CLASS = "flex-1 min-w-0 text-ink text-13 py-12";

export function AddScreen({ onAddListing }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genres, setGenres] = useState([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState([]);
  const [genreLoading, setGenreLoading] = useState(true);
  const [genreError, setGenreError] = useState(null);
  const [condition, setCondition] = useState("");
  const [status, setStatus] = useState("");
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
      const listing = await addBookListing({
        title,
        author,
        genreIds: selectedGenreIds,
        status,
        condition,
      });

      await onAddListing?.(listing);
      setTitle("");
      setAuthor("");
      setSelectedGenreIds([]);
      setStatus("");
      setCondition("");
      setSubmitMessage("Your listing was added.");
    } catch (error) {
      console.error("Failed to add listing:", error);
      setSubmitError(error.message || "Unable to add the listing.");
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <SafeAreaView className="flex-1 bg-paper" style={androidStatusBarPadding}>
      <View className="flex-1 bg-canvas">
        <ScrollView
          contentContainerClassName="pb-16"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-[560px] self-center bg-paper px-18">
            <View className="h-62 flex-row items-center justify-between border-b border-line">
              <Text className="text-ink text-16 font-black tracking-[-0.6px]">
                OUR/LIBRARY
              </Text>
              <Text>New Listings</Text>
            </View>
            <View className="pt-28 pb-22">
              <Text className="text-ink text-28 leading-34 font-black tracking-[-0.8px]">
                ADD A NEW BOOK TO OUR LIBRARY!
              </Text>
              <Text className="text-muted">
                Add a new book to share with our community
              </Text>
            </View>
            <View className="mt-26">
              <View className={INPUT_ROW_CLASS}>
                <Text>BOOK TITLE</Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="ex. Beloved"
                  placeholderTextColor={colors.muted}
                  className={INPUT_CLASS}
                />
              </View>
              <View className={INPUT_ROW_CLASS}>
                <Text>AUTHOR</Text>
                <TextInput
                  value={author}
                  onChangeText={setAuthor}
                  placeholder="ex. Toni Morrison "
                  placeholderTextColor={colors.muted}
                  className={INPUT_CLASS}
                />
              </View>
              <View className="mt-12">
                <Text>GENRES</Text>
                <Text className="text-muted text-12 mt-4">
                  Select one or more categories.
                </Text>
                {genreLoading ? (
                  <Text className="text-muted text-12 mt-8">
                    Loading genres...
                  </Text>
                ) : (
                  <CategoryChips
                    categories={genres}
                    selectedGenreIds={selectedGenreIds}
                    onChange={setSelectedGenreIds}
                    multiple
                  />
                )}
                {genreError ? (
                  <Text className="text-coral text-12 mt-8">{genreError}</Text>
                ) : null}
              </View>
              <View className={INPUT_ROW_CLASS}>
                <Text>STATUS</Text>
                <TextInput
                  value={status}
                  onChangeText={setStatus}
                  placeholder="ex. Available, Current Read, Lent"
                  placeholderTextColor={colors.muted}
                  className={INPUT_CLASS}
                />
              </View>
              <View className={INPUT_ROW_CLASS}>
                <Text>CONDITION</Text>
                <TextInput
                  value={condition}
                  onChangeText={setCondition}
                  placeholder="ex. Like New, Good, Fair"
                  placeholderTextColor={colors.muted}
                  className={INPUT_CLASS}
                />
              </View>

              <View>
                <Text>Your Listing</Text>
                <Text>
                  {[
                    title,
                    author,
                    selectedGenreNames.join(", "),
                    status,
                    condition,
                  ]
                    .map((value) => value.trim())
                    .filter(Boolean)
                    .join("\n")}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isSubmitting }}
                disabled={isSubmitting}
                className={`bg-ink mt-20 flex-row items-center ${
                  isSubmitting ? "opacity-50" : ""
                }`}
                onPress={handleAdd}
              >
                <Text className="text-soft-muted text-12 font-black">
                  {isSubmitting ? "Submitting..." : "Submit Book"}
                </Text>
              </Pressable>
              {submitError ? (
                <Text className="text-coral text-12 mt-10">{submitError}</Text>
              ) : null}
              {submitMessage ? (
                <Text className="text-dark-green text-12 mt-10">
                  {submitMessage}
                </Text>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
