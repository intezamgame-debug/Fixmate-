import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, FlatList,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";

import { colors, radius, spacing } from "@/src/theme";
import { catalogApi, providersApi } from "@/src/data";
import { Button } from "@/src/components/Button";

export default function ServiceDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [service, setService] = useState<any>(null);
  const [providers, setProviders] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const s: any = await catalogApi.service(params.id!);
      setService(s);
      const ps = await providersApi.list(s.category_id);
      setProviders(ps);
      if (ps[0]) setSelected(ps[0].id);
    })();
  }, [params.id]);

  if (!service) return null;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="back-btn">
          <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{service.name}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name={service.icon} size={40} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.svcTitle}>{service.name}</Text>
            <Text style={styles.svcDesc}>{service.description}</Text>
            <View style={styles.chipsRow}>
              <View style={styles.smallChip}>
                <Ionicons name="time-outline" size={14} color={colors.onSurfaceSecondary} />
                <Text style={styles.chipTxt}>{service.duration}</Text>
              </View>
              <View style={styles.smallChip}>
                <Ionicons name="shield-checkmark-outline" size={14} color={colors.brand} />
                <Text style={styles.chipTxt}>Warranty</Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Choose a professional</Text>

        <FlatList
          data={providers}
          keyExtractor={(x) => x.id}
          horizontal={false}
          scrollEnabled={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          renderItem={({ item }) => (
            <Pressable
              testID={`provider-pick-${item.id}`}
              onPress={() => setSelected(item.id)}
              style={[styles.provRow, selected === item.id && { borderColor: colors.brand, backgroundColor: colors.brandTertiary }]}
            >
              <Image source={item.photo} style={styles.provPhoto} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text style={styles.provName}>{item.name}</Text>
                <View style={styles.provMeta}>
                  <Ionicons name="star" size={12} color={colors.accent} />
                  <Text style={styles.metaTxt}>{item.rating} ({item.reviews_count})</Text>
                  <Text style={styles.metaTxt}> · {item.experience_years} yrs</Text>
                  <Text style={styles.metaTxt}> · {item.distance_km}km</Text>
                </View>
                {item.verified && (
                  <View style={styles.verified}>
                    <Ionicons name="checkmark-circle" size={12} color={colors.brand} />
                    <Text style={styles.verifiedTxt}>Verified Pro</Text>
                  </View>
                )}
              </View>
              <View style={[styles.radio, selected === item.id && styles.radioActive]}>
                {selected === item.id && <View style={styles.radioDot} />}
              </View>
            </Pressable>
          )}
        />
      </ScrollView>

      <View style={styles.footer}>
        <View>
          <Text style={styles.priceLabel}>Starts from</Text>
          <Text style={styles.priceVal}>₹{service.base_price}</Text>
        </View>
        <Button
          testID="book-now-btn"
          title="Book Now"
          onPress={() => router.push({
            pathname: "/booking/new",
            params: { serviceId: service.id, providerId: selected! },
          })}
          disabled={!selected}
          style={{ flex: 1, marginLeft: spacing.lg }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: colors.onSurface, flex: 1, textAlign: "center" },
  hero: { flexDirection: "row", padding: spacing.lg, gap: spacing.lg, alignItems: "flex-start" },
  heroIcon: {
    width: 72, height: 72, borderRadius: radius.lg, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  svcTitle: { fontSize: 20, fontWeight: "700", color: colors.onSurface },
  svcDesc: { fontSize: 13, color: colors.onSurfaceTertiary, marginTop: 4, lineHeight: 18 },
  chipsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  smallChip: { flexDirection: "row", gap: 4, alignItems: "center", backgroundColor: colors.surfaceSecondary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  chipTxt: { fontSize: 12, color: colors.onSurfaceSecondary, fontWeight: "600" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface, paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.md },
  provRow: {
    flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface,
  },
  provPhoto: { width: 56, height: 56, borderRadius: 28 },
  provName: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  provMeta: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  metaTxt: { fontSize: 12, color: colors.onSurfaceTertiary, marginLeft: 2 },
  verified: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  verifiedTxt: { fontSize: 11, color: colors.brand, fontWeight: "700" },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  radioActive: { borderColor: colors.brand },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0, padding: spacing.lg,
    backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border,
    flexDirection: "row", alignItems: "center",
  },
  priceLabel: { fontSize: 12, color: colors.onSurfaceTertiary },
  priceVal: { fontSize: 22, fontWeight: "800", color: colors.brand },
});
