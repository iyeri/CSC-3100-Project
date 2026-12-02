import { Pressable, Text, View } from "react-native";

export default function TopBar({ onOpenBrowse }) {
  return (
    <View className="flex-row items-center px-20 pt-sm pb-md gap-md">
      <Text className="font-serif text-18 text-dark-green">OurLibrary</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search books, authors, or genres"
        onPress={onOpenBrowse}
        className="flex-1 flex-row items-center bg-white rounded-pill px-md h-36 border border-divider active:opacity-70"
      >
        <Text className="text-text-muted mr-sm text-14">⌕</Text>
        <Text className="flex-1 text-13 text-text-muted">
          Title, author, ISBN
        </Text>
      </Pressable>

      <View className="w-32 h-32 rounded-full bg-dark-green items-center justify-center">
        <Text className="text-white text-12 font-semibold">11</Text>
      </View>
    </View>
  );
}
