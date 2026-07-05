import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing, shadow } from "@/src/theme";
import { useAuth } from "@/src/auth";

export default function ProviderEarnings() {
  const { user } = useAuth();
  const total = user?.earnings_total ?? 0;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}><Text style={styles.title}>Earnings</Text></View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}>
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Total earnings</Text>
          <Text style={styles.heroVal}>₹{total.toLocaleString()}</Text>
          <Text style={styles.heroSub}>Since joining</Text>
        </View>

        <View style={styles.row}>
          <StatBox icon="cash-outline" label="Today" value="₹0" />
          <StatBox icon="calendar-outline" label="This week" value="₹0" />
        </View>
        <View style={styles.row}>
          <StatBox icon="trending-up-outline" label="This month" value="₹0" />
          <StatBox icon="wallet-outline" label="Payout balance" value={`₹${total}`} />
        </View>

        <View style={styles.card}>
          <View style={styles.rowHead}>
            <Ionicons name="information-circle-outline" size={18} color={colors.brand} />
            <Text style={styles.cardTitle}>How payouts work</Text>
          </View>
          <Text style={styles.cardTxt}>
            Every completed job adds to your payout balance. Withdraw to your bank account weekly with zero processing fees.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const StatBox: React.FC<{ icon: string; label: string; value: string }> = ({ icon, label, value }) => (
  <View style={styles.stat}>
    <View style={styles.statIcon}>
      <Ionicons name={icon as any} size={18} color={colors.brand} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statVal}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { padding: spacing.lg },
  title: { fontSize: 24, fontWeight: "700", color: colors.onSurface },
  hero: { backgroundColor: colors.brand, borderRadius: radius.lg, padding: spacing.xl, ...shadow.strong },
  heroLabel: { color: "#fff", opacity: 0.85, fontSize: 13, fontWeight: "600" },
  heroVal: { color: "#fff", fontSize: 36, fontWeight: "800", marginTop: spacing.xs },
  heroSub: { color: "#fff", opacity: 0.8, fontSize: 12, marginTop: 4 },
  row: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  stat: { flex: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  statIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  statLabel: { fontSize: 12, color: colors.onSurfaceTertiary, marginTop: spacing.sm },
  statVal: { fontSize: 18, fontWeight: "800", color: colors.onSurface, marginTop: 2 },
  card: { marginTop: spacing.xl, padding: spacing.lg, borderRadius: radius.md, backgroundColor: colors.brandTertiary },
  rowHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  cardTxt: { fontSize: 13, color: colors.onSurfaceSecondary, lineHeight: 20, marginTop: spacing.sm },
});
