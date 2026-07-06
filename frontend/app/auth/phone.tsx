import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, Pressable, ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from "firebase/auth";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { Button } from "@/src/components/Button";
import { auth } from "@/src/firebase";
import { usersApi } from "@/src/data";
import { useToast } from "@/src/components/Toast";
import { useAuth } from "@/src/auth";

const IS_WEB = Platform.OS === "web";
const RECAPTCHA_ID = "recaptcha-container";

// Module-level singleton — avoids duplicate verifiers across Fast Refresh + navigation
let _verifier: RecaptchaVerifier | null = null;

function resetVerifier() {
  try { _verifier?.clear(); } catch {}
  _verifier = null;
}

async function waitForElement(id: string, timeoutMs = 3000): Promise<HTMLElement> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const el = document.getElementById(id);
    if (el) return el;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`reCAPTCHA container '${id}' not found in DOM`);
}

async function getVerifier(): Promise<RecaptchaVerifier> {
  if (!IS_WEB) throw new Error("Phone auth is web-only in this preview");
  if (_verifier) return _verifier;
  await waitForElement(RECAPTCHA_ID);
  _verifier = new RecaptchaVerifier(auth, RECAPTCHA_ID, { size: "invisible" });
  // Explicitly render so Firebase knows it's ready
  await _verifier.render();
  return _verifier;
}

function humanizeFirebaseAuthError(e: any): string {
  const code = e?.code || "";
  if (code === "auth/argument-error") {
    return "Phone auth setup issue. Please reload the page and try again.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Phone sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method → Phone.";
  }
  if (code === "auth/invalid-phone-number") return "That phone number looks invalid.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please try again later.";
  if (code === "auth/quota-exceeded") return "SMS quota exceeded. Try again later.";
  if (code === "auth/invalid-verification-code") return "Wrong OTP. Please retry.";
  if (code === "auth/code-expired") return "OTP expired. Please request a new one.";
  if (code === "auth/captcha-check-failed") return "reCAPTCHA check failed. Please try again.";
  const msg = e?.message || "";
  if (/region/i.test(msg)) {
    return "SMS region blocked. In Firebase Console → Authentication → Settings → SMS region policy, allow India (+91).";
  }
  if (/BILLING/i.test(msg)) {
    return "Firebase Phone Auth requires Blaze (pay-as-you-go) plan for real SMS. Or add test phone numbers in Firebase Console.";
  }
  return msg || "Something went wrong.";
}

export default function PhoneAuth() {
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();
  const params = useLocalSearchParams<{ role?: "customer" | "provider" }>();
  const role = (params.role || "customer") as "customer" | "provider";

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const confirmRef = useRef<ConfirmationResult | null>(null);
  const inputRef = useRef<TextInput>(null);

  // Reset verifier when the screen unmounts so a fresh one is created next visit
  useEffect(() => {
    return () => { resetVerifier(); };
  }, []);

  const sendOtp = async () => {
    // 1. Validate phone
    const digitsOnly = phone.replace(/[^0-9]/g, "");
    if (digitsOnly.length !== 10) {
      toast.show("Enter a valid 10-digit phone number", "error");
      return;
    }
    // 2. E.164 format
    const e164 = `+91${digitsOnly}`;

    // 3. Native fallback
    if (!IS_WEB) {
      toast.show(
        "Phone OTP works on web preview or a native dev build only. On Expo Go, please use Google or Email.",
        "error",
      );
      return;
    }
    // 4. Ensure Firebase auth is initialized (imported at module top, but sanity check)
    if (!auth) {
      toast.show("Auth not initialised — please refresh the page", "error");
      return;
    }

    setLoading(true);
    try {
      // 5. Create/get verifier lazily — DOM is guaranteed rendered at this point
      const verifier = await getVerifier();
      // 6. All args non-null: auth, e164, verifier
      const confirmation = await signInWithPhoneNumber(auth, e164, verifier);
      confirmRef.current = confirmation;
      setStep("otp");
      toast.show("OTP sent to your phone", "success");
    } catch (e: any) {
      console.warn("Phone OTP error:", e?.code, e?.message, e);
      toast.show(humanizeFirebaseAuthError(e), "error");
      // Reset so next click gets a fresh verifier
      resetVerifier();
    } finally { setLoading(false); }
  };

  const verifyOtp = async () => {
    if (code.length !== 6 || !confirmRef.current) { toast.show("Enter 6-digit OTP", "error"); return; }
    setLoading(true);
    try {
      const cred = await confirmRef.current.confirm(code);
      const uid = cred.user.uid;
      const existing = await usersApi.get(uid);
      if (!existing) {
        await usersApi.create(uid, {
          role,
          name: name.trim() || (cred.user.displayName || undefined),
          phone: cred.user.phoneNumber || undefined,
          profile_photo: cred.user.photoURL || undefined,
          ...(role === "provider" ? {
            available: true, rating: 5, reviews_count: 0, earnings_total: 0,
            skills: [], experience_years: 0, bio: "",
          } : {}),
        });
      }
      await refresh();
      toast.show("Login successful", "success");
      const prof = await usersApi.get(uid);
      if (prof?.role === "provider") router.replace("/jobs");
      else router.replace("/home");
    } catch (e: any) {
      console.warn("Phone verify error:", e?.code, e?.message);
      toast.show(humanizeFirebaseAuthError(e), "error");
    } finally { setLoading(false); }
  };

  const digits = code.padEnd(6, " ").split("");

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <LinearGradient colors={[colors.brandTertiary, colors.surface]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.back} testID="back-btn">
            <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
          </Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            {step === "phone" ? (
              <>
                <View style={styles.logoWrap}>
                  <View style={styles.logoBadge}>
                    <Ionicons name="call" size={36} color={colors.onBrandPrimary} />
                  </View>
                  <Text style={styles.title}>Enter your phone</Text>
                  <Text style={styles.subtitle}>
                    We&apos;ll send a 6-digit OTP to verify.
                    {!IS_WEB && "\nOn Expo Go, please use Google or Email login."}
                  </Text>
                </View>

                <View style={styles.card}>
                  <Text style={styles.label}>Full name (new users)</Text>
                  <TextInput
                    testID="name-input"
                    value={name} onChangeText={setName} placeholder="Your name"
                    placeholderTextColor={colors.onSurfaceTertiary} style={styles.input}
                  />

                  <Text style={[styles.label, { marginTop: spacing.md }]}>Phone number</Text>
                  <View style={styles.phoneRow}>
                    <View style={styles.cc}><Text style={styles.ccTxt}>+91</Text></View>
                    <TextInput
                      testID="phone-input"
                      value={phone}
                      onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, "").slice(0, 10))}
                      placeholder="98765 43210" placeholderTextColor={colors.onSurfaceTertiary}
                      keyboardType="phone-pad" style={[styles.input, { flex: 1 }]}
                    />
                  </View>

                  <Button
                    testID="send-otp-btn"
                    title="Send OTP" onPress={sendOtp} loading={loading}
                    style={{ marginTop: spacing.xl }}
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.title}>Verify OTP</Text>
                <Text style={styles.subtitle}>Sent to +91 {phone}</Text>

                <Pressable onPress={() => inputRef.current?.focus()} style={styles.digitsRow}>
                  {digits.map((d, i) => (
                    <View
                      key={i}
                      style={[
                        styles.digitBox,
                        code.length === i && { borderColor: colors.brand },
                        d !== " " && { backgroundColor: colors.brandTertiary, borderColor: colors.brand },
                      ]}
                    >
                      <Text style={styles.digitTxt}>{d.trim()}</Text>
                    </View>
                  ))}
                </Pressable>

                <TextInput
                  testID="otp-input" ref={inputRef}
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/[^0-9]/g, "").slice(0, 6))}
                  keyboardType="number-pad" style={styles.hiddenInput}
                  autoFocus maxLength={6}
                />
                <Button testID="verify-otp-btn" title="Verify & Continue" onPress={verifyOtp} loading={loading} style={{ marginTop: spacing.xl }} />
                <Pressable onPress={() => { setStep("phone"); setCode(""); }} style={{ marginTop: spacing.md }}>
                  <Text style={{ textAlign: "center", color: colors.brand, fontWeight: "600" }}>Change phone number</Text>
                </Pressable>
              </>
            )}

            {/* Invisible reCAPTCHA container (web only). Use plain DOM element via
                dangerouslySetInnerHTML on a View so RN Web outputs an actual
                <div id="recaptcha-container"> that Firebase can locate. */}
            {IS_WEB && (
              <View
                nativeID="recaptcha-container"
                style={{ position: "absolute", top: -10000, left: -10000, opacity: 0 } as any}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { paddingHorizontal: spacing.sm, paddingTop: spacing.xs },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  container: { padding: spacing.lg, paddingTop: 0 },
  logoWrap: { alignItems: "center", marginBottom: spacing.xl },
  logoBadge: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center", ...shadow.strong,
  },
  title: { fontSize: 26, fontWeight: "700", color: colors.onSurface, marginTop: spacing.lg, textAlign: "center" },
  subtitle: { fontSize: 14, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.xs, paddingHorizontal: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...shadow.card },
  label: { fontSize: 13, fontWeight: "600", color: colors.onSurfaceTertiary, marginBottom: spacing.xs },
  input: {
    height: 52, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md, fontSize: 16, color: colors.onSurface,
  },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cc: {
    height: 52, paddingHorizontal: spacing.md, borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center",
  },
  ccTxt: { fontSize: 16, fontWeight: "600", color: colors.onSurface },
  digitsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xl, justifyContent: "space-between" },
  digitBox: {
    flex: 1, aspectRatio: 1, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary,
  },
  digitTxt: { fontSize: 26, fontWeight: "700", color: colors.onSurface },
  hiddenInput: { position: "absolute", opacity: 0, height: 1, width: 1 },
});
