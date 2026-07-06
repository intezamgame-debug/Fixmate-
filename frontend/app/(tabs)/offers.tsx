import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { catalogApi } from "@/src/data";
import { useToast } from "@/src/components/Toast";

export default function OffersScreen() {
  const [offers, setOffers] = useState<any[]>([]);
  const toast = useToast();

  useEffect(() => { catalogApi.offers().then(setOffers); }, []);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}><Text style={styles.title}>Offers & Rewards</Text></View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100, gap: spacing.md }}>
        {offers.map((o) => (
          <Pressable
            key={o.id}
            testID={`offer-${o.id}`}
            onPress={() => toast.show(`Code ${o.code} activated`, "success")}
            style={[styles.card, { backgroundColor: o.color }]}
          >
            <View style={styles.left}>
              <Ionicons name="pricetag" size={28} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.code}>{o.code}</Text>
              <Text style={styles.tit}>{o.title}</Text>
              <Text style={styles.hint}>Tap to apply</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#fff" />
          </Pressable>
        ))}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Refer & Earn</Text>
          <View style={styles.referCard}>
            <Ionicons name="gift" size={28} color={colors.brand} />
            <Text style={styles.referTitle}>Invite friends, earn ₹100</Text>
            <Text style={styles.referTxt}>
              Share your code with friends. When they book their first service, you both get ₹100 wallet credit.
            </Text>
            <View style={styles.refCodeWrap}>
              <Text style={styles.refCode}>SC-YOU-2026</Text>
              <Pressable onPress={() => toast.show("Referral code copied", "success")} style={styles.copyBtn}>
                <Text style={styles.copyTxt}>Copy</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { fontSize: 24, fontWeight: "700", color: colors.onSurface },
  card: {
    flexDirection: "row", alignItems: "center", padding: spacing.lg,
    borderRadius: radius.lg, gap: spacing.md, ...shadow.card,
  },
  left: {
    width: 56, height: 56, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  code: { color: "#fff", fontWeight: "800", fontSize: 12, letterSpacing: 1 },
  tit: { color: "#fff", fontWeight: "700", fontSize: 16, marginTop: 2 },
  hint: { color: "#fff", opacity: 0.85, fontSize: 12, marginTop: 4 },
  section: { marginTop: spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  referCard: {
    backgroundColor: colors.brandTertiary, padding: spacing.lg, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.brandSecondary,
  },
  referTitle: { fontSize: 18, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  referTxt: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: spacing.xs, lineHeight: 20 },
  refCodeWrap: { flexDirection: "row", alignItems: "center", marginTop: spacing.md, gap: spacing.sm },
  refCode: { flex: 1, fontSize: 16, fontWeight: "800", color: colors.brand, letterSpacing: 1 },
  copyBtn: { paddingHorizontal: spacing.lg, height: 40, borderRadius: radius.md, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  copyTxt: { color: "#fff", fontWeight: "700" },
});
