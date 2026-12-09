import { Text, View } from "react-native";

// credits: the signed-in user's balance, or null while it loads.
export default function TopBar({ credits }) {
  return (
    <View className="flex-row items-center justify-between px-20 pt-sm pb-md">
      <Text className="font-serif text-18 text-dark-green">OurLibrary</Text>

      <View
        accessibilityLabel="Your credits"
        className="h-32 px-md rounded-pill bg-dark-green items-center justify-center"
      >
        <Text className="text-white text-12 font-sans-bold">
          {creditsLabel(credits)}
        </Text>
      </View>
    </View>
  );
}

// "10 credits", "1 credit", or "– credits" while loading.
export function creditsLabel(credits) {
  if (typeof credits !== "number") return "– credits";
  return `${credits} ${credits === 1 ? "credit" : "credits"}`;
}
