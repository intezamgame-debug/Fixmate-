import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, spacing, shadow } from "@/src/theme";

export default function AuthLanding() {
  const router = useRouter();
  const [role, setRole] = useState<"customer" | "provider">("customer");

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
              testID="continue-email-btn"
              onPress={() => router.push({ pathname: "/auth/email", params: { role } })}
              style={[styles.methodBtn, { backgroundColor: colors.brand }]}
            >
              <Ionicons name="mail" size={20} color="#fff" />
              <Text style={styles.methodTxtOn}>Continue with Email</Text>
            </Pressable>

            <Pressable
              testID="continue-phone-btn"
              onPress={() => router.push({ pathname: "/auth/phone", params: { role } })}
              style={styles.methodBtn}
            >
              <Ionicons name="call" size={20} color={colors.brand} />
              <Text style={styles.methodTxt}>Continue with Phone (OTP)</Text>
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
  roleRow: { flexDirection: "row", gap: spacing.md },
  roleBtn: {
    flex: 1, height: 72, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", gap: 4,
  },
  roleTxt: { fontSize: 14, color: colors.onSurfaceSecondary },
  methodBtn: {
    marginTop: spacing.lg, height: 52, borderRadius: radius.md, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: spacing.sm,
    borderWidth: 1, borderColor: colors.brand,
  },
  methodTxt: { color: colors.brand, fontWeight: "700", fontSize: 15 },
  methodTxtOn: { color: "#fff", fontWeight: "700", fontSize: 15 },
  helper: { fontSize: 12, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.lg },
});
