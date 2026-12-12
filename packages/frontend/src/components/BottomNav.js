import { Pressable, Text, View } from "react-native";

import { BrowseScreen } from "../screens/BrowseScreen";
import { ProfileScreen } from "../screens/ProfileScreen";

const items = [
  { label: "Home", icon: "⌂" },
  { label: "Browse", icon: "⌕" },
  { label: "Add", icon: "+", primary: true },
  { label: "Loans", icon: "⇄" },
  { label: "Profile", icon: "●", active: true },
];

// Tailwind resolves conflicting classes by stylesheet order, not className
// order, so each state gets its own complete set of text classes.
function iconTextClass(active) {
  if (active) return "text-ink text-18 leading-27 font-semibold";
  return "text-soft-muted text-24 leading-27 font-semibold";
}

export function BottomNav({ activeTab, onNavigate }) {
  return (
    <View className="bg-paper border-t border-line pb-18">
      <View className="h-62 flex-row items-center justify-around max-w-[560px] w-full self-center">
        {items.map((item) => {
          const active = activeTab === item.label;
          return (
            <Pressable
              testID={`nav-${item.label.toLowerCase()}`}
              accessibilityLabel={item.label}
              accessibilityRole="button"
              key={item.label}
              onPress={() => onNavigate(item.label)}
              className="flex-1 items-center justify-center gap-2 active:opacity-[0.55]"
            >
              {/* Every icon sits in the same 28px-tall slot, so the Add
                  circle's center lines up with the other icons. */}
              <View className="h-28 items-center justify-center">
                {item.primary ? (
                  // The plus is two bars instead of a "+" character, because
                  // a font glyph never sits exactly in the circle's middle.
                  <View className="w-36 h-36 rounded-full bg-ink items-center justify-center">
                    <View className="absolute w-14 h-2 rounded-full bg-paper" />
                    <View className="absolute w-2 h-14 rounded-full bg-paper" />
                  </View>
                ) : (
                  <Text className={iconTextClass(active)}>{item.icon}</Text>
                )}
              </View>
              {/* The Add label stays hidden but keeps its space, so all five
                  icons share the same vertical position. */}
              <Text
                className={`text-9 font-bold ${
                  item.primary
                    ? "opacity-0"
                    : active
                      ? "text-ink"
                      : "text-soft-muted"
                }`}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
