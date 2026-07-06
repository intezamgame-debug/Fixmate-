import React, { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, Pressable, ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
} from "firebase/auth";

import { colors, radius, spacing } from "@/src/theme";
import { Button } from "@/src/components/Button";
import { auth } from "@/src/firebase";
import { usersApi } from "@/src/data";
import { useToast } from "@/src/components/Toast";
import { useAuth } from "@/src/auth";

export default function EmailAuth() {
  const params = useLocalSearchParams<{ role?: "customer" | "provider" }>();
  const role = (params.role || "customer") as "customer" | "provider";
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (mode === "register" && name.trim().length < 2) { toast.show("Enter your name", "error"); return; }
    if (!email.includes("@")) { toast.show("Enter a valid email", "error"); return; }
    if (password.length < 6) { toast.show("Password must be at least 6 characters", "error"); return; }
    setLoading(true);
    try {
      let uid: string;
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        uid = cred.user.uid;
        await usersApi.create(uid, {
          role, name: name.trim(), email: email.trim(),
          ...(role === "provider" ? {
            available: true, rating: 5, reviews_count: 0, earnings_total: 0,
            skills: [], experience_years: 0, bio: "",
          } : {}),
        });
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        uid = cred.user.uid;
        // Ensure profile doc exists (in case they registered elsewhere)
        const existing = await usersApi.get(uid);
        if (!existing) {
          await usersApi.create(uid, { role, email: email.trim() });
        }
      }
      await refresh();
      toast.show(mode === "register" ? "Welcome to FixMate!" : "Signed in", "success");
      const prof = await usersApi.get(uid);
      if (prof?.role === "provider") router.replace("/jobs");
      else router.replace("/home");
    } catch (e: any) {
      const msg = e?.code === "auth/email-already-in-use" ? "Email already registered — please log in."
        : e?.code === "auth/invalid-credential" || e?.code === "auth/wrong-password" ? "Invalid email or password"
        : e?.code === "auth/user-not-found" ? "No account with this email"
        : e?.message || "Failed";
      toast.show(msg, "error");
    } finally { setLoading(false); }
  };

  const forgot = async () => {
    if (!email.includes("@")) { toast.show("Enter your email first", "error"); return; }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.show("Password reset link sent to your email", "success");
    } catch (e: any) { toast.show(e?.message || "Failed", "error"); }
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.back} testID="back-btn">
            <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{mode === "register" ? "Create account" : "Welcome back"}</Text>
          <Text style={styles.subtitle}>
            {mode === "register" ? `Sign up as ${role === "provider" ? "a service pro" : "a customer"}` : "Log in to your FixMate account"}
          </Text>

          <View style={styles.segment}>
            {(["register", "login"] as const).map((m) => (
              <Pressable
                key={m}
                testID={`seg-${m}`}
                onPress={() => setMode(m)}
                style={[styles.segBtn, mode === m && styles.segBtnActive]}
              >
                <Text style={[styles.segTxt, mode === m && styles.segTxtActive]}>
                  {m === "register" ? "Sign up" : "Log in"}
                </Text>
              </Pressable>
            ))}
          </View>

          {mode === "register" && (
            <>
              <Text style={styles.label}>Full name</Text>
              <TextInput
                testID="name-input"
                value={name} onChangeText={setName} placeholder="Your name"
                placeholderTextColor={colors.onSurfaceTertiary} style={styles.input}
              />
            </>
          )}

          <Text style={styles.label}>Email</Text>
          <TextInput
            testID="email-input"
            value={email} onChangeText={setEmail} placeholder="you@example.com"
            placeholderTextColor={colors.onSurfaceTertiary} style={styles.input}
            keyboardType="email-address" autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            testID="password-input"
            value={password} onChangeText={setPassword} placeholder="At least 6 characters"
            placeholderTextColor={colors.onSurfaceTertiary} style={styles.input}
            secureTextEntry
          />

          {mode === "login" && (
            <Pressable onPress={forgot} testID="forgot-btn"><Text style={styles.forgot}>Forgot password?</Text></Pressable>
          )}

          <Button
            testID="submit-btn"
            title={mode === "register" ? "Create account" : "Log in"}
            onPress={submit} loading={loading}
            style={{ marginTop: spacing.xl }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerRow: { paddingHorizontal: spacing.sm, paddingTop: spacing.xs },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  container: { padding: spacing.lg, paddingTop: 0 },
  title: { fontSize: 28, fontWeight: "700", color: colors.onSurface },
  subtitle: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: spacing.xs, marginBottom: spacing.xl },
  segment: {
    flexDirection: "row", backgroundColor: colors.surfaceSecondary,
    padding: 4, borderRadius: radius.md, marginBottom: spacing.xl,
  },
  segBtn: { flex: 1, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  segBtnActive: { backgroundColor: colors.surface },
  segTxt: { fontWeight: "600", color: colors.onSurfaceTertiary },
  segTxtActive: { color: colors.onSurface },
  label: { fontSize: 13, fontWeight: "600", color: colors.onSurfaceTertiary, marginTop: spacing.md, marginBottom: spacing.xs },
  input: {
    height: 52, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md, fontSize: 16, color: colors.onSurface,
  },
  forgot: { color: colors.brand, fontWeight: "600", marginTop: spacing.md, textAlign: "right" },
});
