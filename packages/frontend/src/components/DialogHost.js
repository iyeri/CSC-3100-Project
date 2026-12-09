import { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

import { registerDialogHost } from "../utils/dialogs";

// Draws the app's pop-ups (from confirmAction / notify in utils/dialogs.js)
// as a card over the current screen. Render once, at the root of App.
export function DialogHost() {
  // Dialogs wait their turn if several arrive at once.
  const [queue, setQueue] = useState([]);

  useEffect(
    () => registerDialogHost((dialog) => setQueue((q) => [...q, dialog])),
    [],
  );

  const dialog = queue[0];

  const close = (value) => {
    setQueue((q) => q.slice(1));
    dialog?.onClose(value);
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={Boolean(dialog)}
      onRequestClose={() => close(false)}
    >
      <View className="flex-1 items-center justify-center bg-scrim px-24">
        {dialog ? (
          <View
            accessibilityRole="alert"
            accessibilityViewIsModal
            testID="app-dialog"
            className="w-full max-w-[400px] rounded-22 bg-white p-20 gap-md"
          >
            <Text className="font-serif text-20 text-text-primary">
              {dialog.title}
            </Text>
            {dialog.message ? (
              <Text className="font-sans text-14 leading-20 text-text-muted">
                {dialog.message}
              </Text>
            ) : null}
            <View className="flex-row gap-sm mt-sm">
              {dialog.buttons.map((button) => {
                const isCancel = button.style === "cancel";
                return (
                  <Pressable
                    key={button.text}
                    accessibilityRole="button"
                    accessibilityLabel={button.text}
                    onPress={() => close(button.value)}
                    className={`flex-1 h-44 rounded-pill items-center justify-center active:opacity-70 ${
                      isCancel
                        ? "border border-divider bg-white"
                        : "bg-dark-green"
                    }`}
                  >
                    <Text
                      className={`font-sans-bold text-14 ${
                        isCancel ? "text-text-primary" : "text-white"
                      }`}
                    >
                      {button.text}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
