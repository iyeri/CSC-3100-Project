import { Text, View } from "react-native";

export default function TopBar() {
  return (
    <View className="flex-row items-center justify-between px-20 pt-sm pb-md">
      <Text className="font-serif text-18 text-dark-green">OurLibrary</Text>

      {/* Credits badge. The number is a placeholder until it reads the
          user's credit_balance. */}
      <View className="h-32 px-md rounded-pill bg-dark-green items-center justify-center">
        <Text className="text-white text-12 font-sans-bold">11 credits</Text>
      </View>
    </View>
  );
}
