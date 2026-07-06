import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { GoogleAuthProvider, signInWithPopup, signInWithCredential } from "firebase/auth";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { auth } from "@/src/firebase";
import { usersApi } from "@/src/data";
import { useAuth } from "@/src/auth";
import { useToast } from "@/src/components/Toast";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

export default function AuthLanding() {
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();
  const [role, setRole] = useState<"customer" | "provider">("customer");
  const [busy, setBusy] = useState(false);

  const [_req, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_WEB_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID || "unused-on-web",
    iosClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_WEB_CLIENT_ID,
  });

  const finishGoogle = async (idToken: string) => {
    const credential = GoogleAuthProvider.credential(idToken);
    const res = await signInWithCredential(auth, credential);
    await ensureProfile(res.user, role);
    await refresh();
    toast.show("Signed in with Google", "success");
    const prof = await usersApi.get(res.user.uid);
    router.replace(prof?.role === "provider" ? "/jobs" : "/home");
  };

  useEffect(() => {
    (async () => {
      if (response?.type === "success" && response.params?.id_token) {
        try {
          setBusy(true);
          await finishGoogle(response.params.id_token);
        } catch (e: any) {
          toast.show(e?.message || "Google sign-in failed", "error");
        } finally { setBusy(false); }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const onGooglePress = async () => {
    setBusy(true);
    try {
      if (Platform.OS === "web") {
        // Firebase popup on web
        const provider = new GoogleAuthProvider();
        const res = await signInWithPopup(auth, provider);
        await ensureProfile(res.user, role);
        await refresh();
        toast.show("Signed in with Google", "success");
        const prof = await usersApi.get(res.user.uid);
        router.replace(prof?.role === "provider" ? "/jobs" : "/home");
      } else {
        if (!GOOGLE_WEB_CLIENT_ID) {
          toast.show("Google Web Client ID not configured for native", "error");
          return;
        }
        await promptAsync();
      }
    } catch (e: any) {
      toast.show(e?.message || "Google sign-in failed", "error");
    } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <LinearGradient colors={[colors.brandTertiary, colors.surface]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <View style={styles.logoBadge}>
              <Ionicons name="construct" size={40} color={colors.onBrandPrimary} />
            </View>
            <Text style={styles.title}>FixMate</Text>
            <Text style={styles.subtitle}>Trusted electricians & plumbers, in a tap.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Continue as</Text>
            <View style={styles.roleRow}>
              {(["customer", "provider"] as const).map((r) => (
                <Pressable
                  key={r}
                  testID={`role-${r}`}
                  onPress={() => setRole(r)}
                  style={[
                    styles.roleBtn,
                    role === r && { borderColor: colors.brand, backgroundColor: colors.brandTertiary },
                  ]}
                >
                  <Ionicons
                    name={r === "customer" ? "person-circle-outline" : "briefcase-outline"}
                    size={24}
                    color={role === r ? colors.brand : colors.onSurfaceTertiary}
                  />
                  <Text style={[styles.roleTxt, role === r && { color: colors.brand, fontWeight: "700" }]}>
                    {r === "customer" ? "Customer" : "Service Pro"}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              testID="google-signin-btn"
              onPress={onGooglePress}
              disabled={busy}
              style={[styles.googleBtn, busy && { opacity: 0.7 }]}
            >
              {busy ? (
                <ActivityIndicator color={colors.onSurface} />
              ) : (
                <>
                  <GoogleG />
                  <Text style={styles.googleTxt}>Continue with Google</Text>
                </>
              )}
            </Pressable>

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerTxt}>or</Text>
              <View style={styles.line} />
            </View>

            <Pressable
              testID="continue-phone-btn"
              onPress={() => router.push({ pathname: "/auth/phone", params: { role } })}
              style={styles.altBtn}
            >
              <Ionicons name="call-outline" size={20} color={colors.brand} />
              <Text style={styles.altTxt}>Continue with Phone (OTP)</Text>
            </Pressable>

            <Pressable
              testID="continue-email-btn"
              onPress={() => router.push({ pathname: "/auth/email", params: { role } })}
              style={[styles.altBtn, { marginTop: spacing.sm }]}
            >
              <Ionicons name="mail-outline" size={20} color={colors.brand} />
              <Text style={styles.altTxt}>Continue with Email</Text>
            </Pressable>

            <Text style={styles.helper}>
              By continuing you agree to FixMate&apos;s Terms & Privacy Policy.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// Save Firebase user profile into Firestore on first login
async function ensureProfile(u: { uid: string; displayName?: string | null; email?: string | null; photoURL?: string | null }, role: "customer" | "provider") {
  const existing = await usersApi.get(u.uid);
  if (existing) return existing;
  return usersApi.create(u.uid, {
    role,
    name: u.displayName || (u.email?.split("@")[0] ?? "New User"),
    email: u.email || undefined,
    profile_photo: u.photoURL || undefined,
    ...(role === "provider" ? {
      available: true, rating: 5, reviews_count: 0, earnings_total: 0,
      skills: [], experience_years: 0, bio: "",
    } : {}),
  });
}

const GoogleG: React.FC = () => (
  <View style={{ width: 20, height: 20, alignItems: "center", justifyContent: "center", marginRight: 8 }}>
    <Text style={{ fontSize: 18, fontWeight: "800", color: "#4285F4" }}>G</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingTop: spacing["2xl"] },
  logoWrap: { alignItems: "center", marginBottom: spacing["2xl"] },
  logoBadge: {
    width: 84, height: 84, borderRadius: 24, backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center", ...shadow.strong,
  },
  title: { fontSize: 28, fontWeight: "700", color: colors.onSurface, marginTop: spacing.lg },
  subtitle: { fontSize: 15, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.sm, paddingHorizontal: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...shadow.card },
  label: { fontSize: 13, fontWeight: "600", color: colors.onSurfaceTertiary, marginBottom: spacing.sm },
  roleRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg },
  roleBtn: {
    flex: 1, height: 72, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", gap: 4,
  },
  roleTxt: { fontSize: 14, color: colors.onSurfaceSecondary },
  googleBtn: {
    height: 52, borderRadius: radius.md, backgroundColor: "#fff",
    borderWidth: 1, borderColor: colors.border,
    flexDirection: "row", alignItems: "center", justifyContent: "center",
  },
  googleTxt: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.md, gap: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerTxt: { color: colors.onSurfaceTertiary, fontSize: 12 },
  emailBtn: {
    height: 52, borderRadius: radius.md, backgroundColor: colors.brandTertiary,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  emailTxt: { fontSize: 15, fontWeight: "700", color: colors.brand },
  altBtn: {
    height: 52, borderRadius: radius.md, backgroundColor: colors.brandTertiary,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  altTxt: { fontSize: 15, fontWeight: "700", color: colors.brand },
  helper: { fontSize: 12, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.lg },
});
