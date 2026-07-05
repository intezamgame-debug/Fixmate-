import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing } from "@/src/theme";
import { useAuth } from "@/src/auth";

export default function ProviderProfile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const items = [
    { icon: "id-card-outline", label: "Verification & Documents" },
    { icon: "star-outline", label: "Skills & Experience" },
    { icon: "wallet-outline", label: "Withdrawal Requests" },
    { icon: "star-half-outline", label: "Customer Reviews" },
    { icon: "help-circle-outline", label: "Support" },
    { icon: "shield-checkmark-outline", label: "Privacy & Terms" },
  ];
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.header}>
          <View style={styles.avatar}><Ionicons name="briefcase" size={40} color={colors.brand} /></View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.phone}>{user?.phone}</Text>
          <View style={styles.roleTag}>
            <Ionicons name="briefcase" size={12} color={colors.brand} />
            <Text style={styles.roleTxt}>Service Pro</Text>
          </View>
        </View>
        <View style={styles.list}>
          {items.map((it) => (
            <Pressable key={it.label} style={styles.row}>
              <View style={styles.rowIcon}><Ionicons name={it.icon as any} size={20} color={colors.brand} /></View>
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
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 22, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  phone: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: spacing.xs },
  roleTag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, marginTop: spacing.md },
  roleTxt: { color: colors.brand, fontWeight: "700", fontSize: 12 },
  list: { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, color: colors.onSurface },
  logout: { marginHorizontal: spacing.lg, marginTop: spacing.xl, height: 52, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, borderWidth: 1, borderColor: colors.error },
  logoutTxt: { color: colors.error, fontWeight: "700", fontSize: 16 },
});
