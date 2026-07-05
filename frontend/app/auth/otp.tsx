import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, Pressable,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, spacing } from "@/src/theme";
import { Button } from "@/src/components/Button";
import { api, tokenStore } from "@/src/api";
import { useAuth } from "@/src/auth";
import { useToast } from "@/src/components/Toast";

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone: string; role: "customer" | "provider" }>();
  const toast = useToast();
  const { setUser } = useAuth();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 200);
    return () => clearTimeout(t);
  }, []);

  const submit = async () => {
    if (code.length !== 6) { toast.show("Enter 6-digit OTP", "error"); return; }
    setLoading(true);
    try {
      const res = await api.verifyOtp(params.phone!, code, params.role || "customer");
      await tokenStore.set(res.token);
      setUser(res.user);
      toast.show("Login successful", "success");
      if (res.user.role === "provider") router.replace("/jobs");
      else router.replace("/home");
    } catch (e: any) {
      toast.show(e.message || "Invalid OTP", "error");
    } finally {
      setLoading(false);
    }
  };

  const digits = code.padEnd(6, " ").split("");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.container}>
          <Pressable onPress={() => router.back()} style={styles.back} testID="back-btn">
            <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.title}>Verify OTP</Text>
          <Text style={styles.subtitle}>Sent to {params.phone}</Text>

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
            testID="otp-input"
            ref={inputRef}
            value={code}
            onChangeText={(t) => setCode(t.replace(/[^0-9]/g, "").slice(0, 6))}
            keyboardType="number-pad"
            style={styles.hiddenInput}
            autoFocus
            maxLength={6}
          />

          <Button testID="verify-otp-btn" title="Verify & Continue" onPress={submit} loading={loading} style={{ marginTop: spacing.xl }} />

          <Text style={styles.hint}>Dev OTP: <Text style={{ fontWeight: "700", color: colors.brand }}>123456</Text></Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, paddingTop: spacing.md },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -spacing.sm },
  title: { fontSize: 28, fontWeight: "700", color: colors.onSurface, marginTop: spacing.lg },
  subtitle: { fontSize: 15, color: colors.onSurfaceTertiary, marginTop: spacing.xs },
  digitsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing["2xl"], justifyContent: "space-between" },
  digitBox: {
    flex: 1, aspectRatio: 1, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceSecondary,
  },
  digitTxt: { fontSize: 26, fontWeight: "700", color: colors.onSurface },
  hiddenInput: { position: "absolute", opacity: 0, height: 1, width: 1 },
  hint: { textAlign: "center", color: colors.onSurfaceTertiary, marginTop: spacing.lg },
});
