import React, { useCallback, useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import {
  SourceSerif4_400Regular,
  SourceSerif4_600SemiBold,
  SourceSerif4_700Bold,
} from "@expo-google-fonts/source-serif-4";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";

import { BottomNav } from "./src/components/BottomNav";
import { DialogHost } from "./src/components/DialogHost";
import { AddScreen } from "./src/screens/AddScreen";
import { BrowseScreen } from "./src/screens/BrowseScreen";
import ListingsScreen from "./src/screens/ListingsScreen";
import ListingDetailScreen from "./src/screens/ListingDetailScreen";
import LoansScreen from "./src/screens/LoansScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import LoginScreen from "./src/screens/LoginScreen";
import SignupScreen from "./src/screens/SignupScreen";
import GenrePreferencesScreen from "./src/screens/GenrePreferencesScreen";

import { restoreSession, logout } from "./src/services/auth-client";
import { getProfile } from "./src/services/profile-client";

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    SourceSerif4_400Regular,
    SourceSerif4_600SemiBold,
    SourceSerif4_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  const [activeTab, setActiveTab] = useState("Home");
  // The listing the user tapped on the Home tab, or null. Holding the whole
  // object means the detail screen doesn't need to re-fetch it.
  const [selectedListing, setSelectedListing] = useState(null);
  // Another user's id when their profile is open (from a listing's poster
  // row), or null. Shown on top of the listing detail view.
  const [viewedUserId, setViewedUserId] = useState(null);
  // The signed-in user's credit balance, shown in the credits badges. null
  // until it loads. Refreshed whenever the user moves around the app, since
  // the lender approving or a return changes it.
  const [credits, setCredits] = useState(null);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authScreen, setAuthScreen] = useState("login");
  // Onboarding flag — true only for fresh signups so returning users (and
  // eventually anyone with saved preferences in Supabase) skip the genre
  // picker.
  const [needsGenrePrefs, setNeedsGenrePrefs] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  const userId = session?.user?.id;

  const refreshCredits = useCallback(async () => {
    if (!userId) return;
    try {
      const user = await getProfile(userId);
      setCredits(user.credit_balance ?? 0);
    } catch (error) {
      console.error("Failed to load credits:", error);
    }
  }, [userId]);

  // Reload the balance on sign-in and each time the screen changes.
  useEffect(() => {
    refreshCredits();
  }, [refreshCredits, activeTab, selectedListing, viewedUserId]);

  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      try {
        const restoredSession = await restoreSession();

        if (active) {
          setSession(restoredSession);
        }
      } catch (error) {
        console.error("Session restoration failed:", error);

        if (error?.status === 401) {
          await logout();
        }

        if (active) {
          setSession(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    initializeAuth();

    return () => {
      active = false;
    };
  }, []);

  if ((!fontsLoaded && !fontError) || authLoading) {
    return null;
  }

  if (!session) {
    return (
      <View className="flex-1 bg-canvas">
        <StatusBar style="dark" />
        <DialogHost />
        {authScreen === "login" ? (
          <LoginScreen
            onAuthed={(info) => {
              setNeedsGenrePrefs(false);
              setSession(info);
            }}
            onSwitchToSignup={() => setAuthScreen("signup")}
          />
        ) : (
          <SignupScreen onSwitchToLogin={() => setAuthScreen("login")} />
        )}
      </View>
    );
  }

  if (needsGenrePrefs) {
    return (
      <View className="flex-1 bg-canvas">
        <StatusBar style="dark" />
        <DialogHost />
        <GenrePreferencesScreen
          onComplete={(genres) => {
            // TODO(prefs): persist to Supabase (e.g. user_preferences table).
            setSession((prev) => ({ ...prev, favoriteGenres: genres }));
            setNeedsGenrePrefs(false);
          }}
        />
      </View>
    );
  }

  const handleLogout = async () => {
    await logout();
    setSession(null);
    setAuthScreen("login");
    setNeedsGenrePrefs(false);
    setActiveTab("Home");
    setSelectedListing(null);
    setViewedUserId(null);
    setCredits(null);
  };

  const screen = () => {
    switch (activeTab) {
      case "Home":
        return (
          <ListingsScreen
            onOpenListing={setSelectedListing}
            credits={credits}
          />
        );
      case "Browse":
        return <BrowseScreen onOpenListing={setSelectedListing} />;
      case "Add":
        return <AddScreen />;
      case "Loans":
        return (
          <LoansScreen
            currentUserId={session.user.id}
            onCreditsChanged={refreshCredits}
          />
        );
      case "Profile":
        return (
          <ProfileScreen
            userId={session.user.id}
            onLogout={handleLogout}
            onOpenListing={setSelectedListing}
          />
        );
      default:
        return (
          <ListingsScreen
            onOpenListing={setSelectedListing}
            credits={credits}
          />
        );
    }
  };

  // Another user's profile, opened from a listing. Back returns to the
  // listing; tapping one of their books opens that listing instead.
  if (viewedUserId) {
    return (
      <View className="flex-1 bg-canvas">
        <StatusBar style="dark" />
        <DialogHost />
        <ProfileScreen
          userId={viewedUserId}
          onBack={() => setViewedUserId(null)}
          onOpenListing={(listing) => {
            setViewedUserId(null);
            setSelectedListing(listing);
          }}
        />
      </View>
    );
  }

  // When a listing is selected, present its detail screen full-bleed over
  // the tabs. No bottom nav on the detail screen to match the Figma mock.
  if (selectedListing) {
    return (
      <View className="flex-1 bg-canvas">
        <StatusBar style="dark" />
        <DialogHost />
        <ListingDetailScreen
          listing={selectedListing}
          currentUserId={session.user.id}
          onBack={() => setSelectedListing(null)}
          onOpenProfile={setViewedUserId}
          credits={credits}
          onLoanRequested={refreshCredits}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <StatusBar style="dark" />
      <DialogHost />
      <View className="flex-1">{screen()}</View>
      <BottomNav activeTab={activeTab} onNavigate={setActiveTab} />
    </View>
  );
}
