import { Pressable, Text, TextInput, View } from "react-native";

import CategoryChips from "./CategoryChips";

// The edit-profile form shown on ProfileScreen. ProfileScreen owns the draft
// state and the save logic; this component only renders the form.
export function EditProfilePanel({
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
