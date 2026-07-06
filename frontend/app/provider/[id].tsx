import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList, Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import dayjs from "dayjs";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { providersApi, reviewsApi } from "@/src/data";

export default function ProviderPublic() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const prov = await providersApi.get(id!);
      setP(prov);
      const rs = await reviewsApi.listForProvider(id!).catch(() => []);
      setReviews(rs);
    })();
  }, [id]);

  if (!p) return null;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="back-btn">
          <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Pro Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.hero}>
          <Image source={p.photo} style={styles.photo} contentFit="cover" />
          <Text style={styles.name}>{p.name}</Text>
          {p.verified && (
            <View style={styles.verified}>
              <Ionicons name="checkmark-circle" size={14} color={colors.brand} />
              <Text style={styles.verifiedTxt}>Verified Pro</Text>
            </View>
          )}
          <View style={styles.pills}>
            <Pill icon="star" text={`${p.rating} · ${p.reviews_count}`} />
            <Pill icon="briefcase" text={`${p.experience_years} yrs`} />
            <Pill icon="location" text={`${p.distance_km} km`} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>About</Text>
          <Text style={styles.bio}>{p.bio}</Text>
        </View>

        <View style={styles.rowBtns}>
          <Pressable onPress={() => Linking.openURL(`tel:${p.phone}`)} style={[styles.rowBtn, { backgroundColor: colors.brand }]}>
            <Ionicons name="call" size={18} color="#fff" />
            <Text style={styles.rowBtnTxt}>Call</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(`https://wa.me/${p.phone?.replace(/\D/g, "")}`)} style={[styles.rowBtn, { backgroundColor: "#25D366" }]}>
            <Ionicons name="logo-whatsapp" size={18} color="#fff" />
            <Text style={styles.rowBtnTxt}>WhatsApp</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
        <FlatList
          data={reviews}
          keyExtractor={(x) => x.id}
          scrollEnabled={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          ListEmptyComponent={<Text style={styles.noReviews}>No reviews yet.</Text>}
          renderItem={({ item }) => (
            <View style={styles.review}>
              <View style={styles.reviewHead}>
                <Text style={styles.reviewer}>{item.customer_name || "Customer"}</Text>
                <View style={styles.reviewStars}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Ionicons key={i} name="star" size={12} color={i < item.rating ? colors.accent : colors.border} />
                  ))}
                </View>
              </View>
              {item.comment ? <Text style={styles.reviewTxt}>{item.comment}</Text> : null}
              <Text style={styles.reviewDate}>{dayjs(item.created_at).format("DD MMM YYYY")}</Text>
            </View>
          )}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const Pill: React.FC<{ icon: string; text: string }> = ({ icon, text }) => (
  <View style={styles.pill}>
    <Ionicons name={icon as any} size={14} color={colors.brand} />
    <Text style={styles.pillTxt}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "700", color: colors.onSurface },
  hero: { alignItems: "center", padding: spacing.xl },
  photo: { width: 120, height: 120, borderRadius: 60, ...shadow.card },
  name: { fontSize: 22, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  verified: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  verifiedTxt: { color: colors.brand, fontWeight: "700", fontSize: 12 },
  pills: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, flexWrap: "wrap", justifyContent: "center" },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  pillTxt: { color: colors.brand, fontWeight: "700", fontSize: 12 },
  card: { marginHorizontal: spacing.lg, padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.sm },
  bio: { fontSize: 14, color: colors.onSurfaceSecondary, lineHeight: 20 },
  rowBtns: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, marginTop: spacing.md },
  rowBtn: { flex: 1, height: 48, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  rowBtnTxt: { color: "#fff", fontWeight: "700" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md, paddingHorizontal: spacing.lg },
  review: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  reviewHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewer: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  reviewStars: { flexDirection: "row", gap: 2 },
  reviewTxt: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: spacing.xs, lineHeight: 18 },
  reviewDate: { fontSize: 11, color: colors.onSurfaceTertiary, marginTop: spacing.sm },
  noReviews: { textAlign: "center", color: colors.onSurfaceTertiary, paddingVertical: spacing.xl },
});
