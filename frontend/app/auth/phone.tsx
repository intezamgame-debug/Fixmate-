import React, { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform,
  Pressable, ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { Button } from "@/src/components/Button";
import { api } from "@/src/api";
import { useToast } from "@/src/components/Toast";

export default function PhoneScreen() {
  const router = useRouter();
  const toast = useToast();
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"customer" | "provider">("customer");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (phone.length < 10) {
      toast.show("Please enter a valid phone number", "error");
      return;
    }
    setLoading(true);
    try {
      const full = phone.startsWith("+") ? phone : `+91${phone}`;
      await api.sendOtp(full);
      router.push({ pathname: "/auth/otp", params: { phone: full, role } });
    } catch (e: any) {
      toast.show(e.message || "Failed to send OTP", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <LinearGradient
        colors={[colors.brandTertiary, colors.surface]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.logoWrap}>
              <View style={styles.logoBadge}>
                <Ionicons name="construct" size={40} color={colors.onBrandPrimary} />
              </View>
              <Text style={styles.title}>FixMate</Text>
              <Text style={styles.subtitle}>
                Trusted electricians & plumbers at your doorstep
              </Text>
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

              <Text style={[styles.label, { marginTop: spacing.lg }]}>Phone number</Text>
              <View style={styles.phoneRow}>
                <View style={styles.cc}>
                  <Text style={styles.ccTxt}>+91</Text>
                </View>
                <TextInput
                  testID="phone-input"
                  value={phone}
                  onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, "").slice(0, 10))}
                  placeholder="98765 43210"
                  placeholderTextColor={colors.onSurfaceTertiary}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </View>

              <Button
                testID="send-otp-btn"
                title="Send OTP"
                onPress={submit}
                loading={loading}
                style={{ marginTop: spacing.xl }}
              />
              <Text style={styles.helper}>
                We&apos;ll send a 6-digit OTP to verify. Dev OTP is 123456.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingTop: spacing["2xl"] },
  logoWrap: { alignItems: "center", marginBottom: spacing["2xl"] },
  logoBadge: {
    width: 84, height: 84, borderRadius: 24, backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center", ...shadow.strong,
  },
  title: { fontSize: 28, fontWeight: "700", color: colors.onSurface, marginTop: spacing.lg },
  subtitle: {
    fontSize: 15, color: colors.onSurfaceTertiary, textAlign: "center",
    marginTop: spacing.sm, paddingHorizontal: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...shadow.card,
  },
  label: { fontSize: 13, fontWeight: "600", color: colors.onSurfaceTertiary, marginBottom: spacing.sm },
  roleRow: { flexDirection: "row", gap: spacing.md },
  roleBtn: {
    flex: 1, height: 72, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", gap: 4,
  },
  roleTxt: { fontSize: 14, color: colors.onSurfaceSecondary },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cc: {
    height: 52, paddingHorizontal: spacing.md, borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center",
  },
  ccTxt: { fontSize: 16, fontWeight: "600", color: colors.onSurface },
  input: {
    flex: 1, height: 52, borderRadius: radius.md, paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceSecondary, fontSize: 16, color: colors.onSurface,
  },
  helper: { fontSize: 12, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.md },
});
