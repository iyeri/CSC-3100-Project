import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { fetchGenres, fetchListings } from "../api/listings";
import { BookCard } from "../components/BookCard";
import CategoryChips from "../components/CategoryChips";
import TopBar from "../components/TopBar";
import { colors } from "../theme";

const PAGE_PADDING = 20;
const GRID_GAP = 16;

export default function ListingsScreen({ onOpenListing, onOpenBrowse }) {
  const { width } = useWindowDimensions();
  const bookWidth = (width - PAGE_PADDING * 2 - GRID_GAP) / 2;

  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");

    Promise.all([fetchListings(), fetchGenres()])
      .then(([listingData, genreData]) => {
        if (cancelled) {
          return;
        }

        setListings(listingData);
        setCategories(genreData);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }

        setErrorMessage(error.message);
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const visibleListings = useMemo(() => {
    if (selectedGenreIds.length === 0) {
      return listings;
    }

    return listings.filter((listing) =>
      selectedGenreIds.some((genreId) => listing.genreIds.includes(genreId)),
    );
  }, [listings, selectedGenreIds]);

  return (
    <SafeAreaView className="flex-1 bg-off-white">
      <View className="flex-1">
        <TopBar onOpenBrowse={onOpenBrowse} />
        <CategoryChips
          categories={categories}
          selectedGenreIds={selectedGenreIds}
          onChange={setSelectedGenreIds}
          includeAll
        />

        {status === "loading" ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.darkGreen} />
          </View>
        ) : status === "error" ? (
          <View className="flex-1 items-center justify-center px-32 gap-sm">
            <Text className="font-serif-bold text-18 text-text-primary">
              Couldn't load listings
            </Text>
            <Text className="font-sans text-13 text-text-muted text-center">
              {errorMessage || "Check that the backend is running."}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading listings"
              onPress={() => setAttempt((value) => value + 1)}
              className="mt-md px-xl py-10 rounded-pill bg-dark-green active:opacity-85"
            >
              <Text className="font-sans-bold text-14 text-white">Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={visibleListings}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <BookCard
                book={item}
                width={bookWidth}
                onPress={() => onOpenListing?.(item)}
              />
            )}
            numColumns={2}
            columnWrapperClassName="justify-between"
            contentContainerClassName="px-20 pt-md pb-xl"
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View className="flex-row items-baseline justify-between mb-md">
                <Text className="font-serif text-22 text-text-primary">
                  Fresh finds
                </Text>
                <Text className="text-12 text-text-muted">Reserve today</Text>
              </View>
            }
            ListEmptyComponent={
              <View className="items-center pt-40 gap-sm">
                <Text className="font-serif-bold text-18 text-text-primary">
                  No listings yet
                </Text>
                <Text className="font-sans text-13 text-text-muted text-center">
                  Check back once someone posts a book in this genre.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}
