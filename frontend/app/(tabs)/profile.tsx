import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { colors, radius, spacing } from "@/src/theme";
import { useAuth } from "@/src/auth";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const items = [
    { icon: "location-outline", label: "Saved Addresses", route: null },
    { icon: "heart-outline", label: "Favourite Providers", route: null },
    { icon: "wallet-outline", label: `Wallet · ₹${user?.wallet_balance ?? 0}`, route: null },
    { icon: "gift-outline", label: `Loyalty Points · ${user?.loyalty_points ?? 0}`, route: null },
    { icon: "document-text-outline", label: "Invoices", route: null },
    { icon: "help-circle-outline", label: "Customer Support", route: null },
    { icon: "shield-checkmark-outline", label: "Privacy & Terms", route: null },
  ];

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color={colors.brand} />
          </View>
          <Text style={styles.name}>{user?.name || "Guest"}</Text>
          <Text style={styles.phone}>{user?.phone}</Text>
          <View style={styles.roleTag}>
            <Ionicons name={user?.role === "provider" ? "briefcase" : "person"} size={12} color={colors.brand} />
            <Text style={styles.roleTxt}>{user?.role === "provider" ? "Service Pro" : "Customer"}</Text>
          </View>
        </View>

        <View style={styles.list}>
          {items.map((it) => (
            <Pressable key={it.label} style={styles.row} testID={`profile-row-${it.icon}`}>
              <View style={styles.rowIcon}>
                <Ionicons name={it.icon as any} size={20} color={colors.brand} />
              </View>
              <Text style={styles.rowLabel}>{it.label}</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceTertiary} />
            </Pressable>
          ))}
        </View>

        <Pressable
          testID="logout-btn"
          onPress={async () => { await logout(); router.replace("/auth/phone"); }}
          style={styles.logout}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutTxt}>Log out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", padding: spacing.xl },
  avatar: {
    width: 96, height: 96, borderRadius: 48, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  name: { fontSize: 22, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  phone: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: spacing.xs },
  roleTag: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.md, paddingVertical: 6,
    borderRadius: radius.pill, marginTop: spacing.md,
  },
  roleTxt: { color: colors.brand, fontWeight: "700", fontSize: 12 },
  list: { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, color: colors.onSurface },
  logout: {
    marginHorizontal: spacing.lg, marginTop: spacing.xl, height: 52, borderRadius: radius.md,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    borderWidth: 1, borderColor: colors.error,
  },
  logoutTxt: { color: colors.error, fontWeight: "700", fontSize: 16 },
});
