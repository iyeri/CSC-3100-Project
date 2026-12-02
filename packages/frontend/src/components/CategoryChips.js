import { Pressable, ScrollView, Text } from "react-native";

export default function CategoryChips({
  categories,
  selectedGenreIds = [],
  onChange,
  multiple = false,
  includeAll = false,
}) {
  function toggleGenre(genreId) {
    if (!onChange) {
      return;
    }

    if (!multiple) {
      onChange(selectedGenreIds[0] === genreId ? [] : [genreId]);
      return;
    }

    onChange(
      selectedGenreIds.includes(genreId)
        ? selectedGenreIds.filter((id) => id !== genreId)
        : [...selectedGenreIds, genreId],
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="grow-0 shrink-0"
      contentContainerClassName="px-20 py-sm gap-sm items-center"
    >
      {includeAll ? (
        <Pressable
          accessibilityLabel="Show all genres"
          accessibilityRole="button"
          accessibilityState={{ selected: selectedGenreIds.length === 0 }}
          onPress={() => onChange?.([])}
          className={`px-lg py-10 rounded-pill ${
            selectedGenreIds.length === 0 ? "bg-chip-active" : "bg-chip-bg"
          }`}
        >
          <Text
            className={`text-13 font-medium ${
              selectedGenreIds.length === 0 ? "text-white" : "text-text-primary"
            }`}
          >
            All
          </Text>
        </Pressable>
      ) : null}
      {categories.map((category) => {
        const isActive = selectedGenreIds.includes(category.genre_id);

        return (
          <Pressable
            key={category.genre_id}
            accessibilityLabel={`${isActive ? "Remove" : "Select"} ${category.name}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => toggleGenre(category.genre_id)}
            className={`px-lg py-10 rounded-pill ${
              isActive ? "bg-chip-active" : "bg-chip-bg"
            }`}
          >
            <Text
              className={`text-13 font-medium ${
                isActive ? "text-white" : "text-text-primary"
              }`}
            >
              {category.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
