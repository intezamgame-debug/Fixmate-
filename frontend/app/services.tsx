import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, Pressable, TextInput, ScrollView,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, spacing } from "@/src/theme";
import { catalogApi } from "@/src/data";

export default function ServicesScreen() {
  const params = useLocalSearchParams<{ categoryId?: string; name?: string }>();
  const router = useRouter();
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState<string | null>(params.categoryId || null);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const [c, s] = await Promise.all([catalogApi.categories(), catalogApi.services()]);
      setCategories(c); setServices(s);
    })();
  }, []);

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (selectedCat && s.category_id !== selectedCat) return false;
      if (q.trim() && !s.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [services, selectedCat, q]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="back-btn">
          <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>{params.name || "All Services"}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.onSurfaceTertiary} />
        <TextInput
          testID="services-search-input"
          value={q} onChangeText={setQ}
          placeholder="Search services"
          placeholderTextColor={colors.onSurfaceTertiary}
          style={styles.searchInput}
        />
      </View>

      <View style={{ height: 56 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" }}
        >
          <Pressable
            onPress={() => setSelectedCat(null)}
            style={[styles.chip, !selectedCat && styles.chipActive]}
            testID="chip-all"
          >
            <Text style={[styles.chipTxt, !selectedCat && styles.chipTxtActive]}>All</Text>
          </Pressable>
          {categories.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setSelectedCat(c.id)}
              testID={`chip-${c.slug}`}
              style={[styles.chip, selectedCat === c.id && styles.chipActive]}
            >
              <Text style={[styles.chipTxt, selectedCat === c.id && styles.chipTxtActive]}>{c.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        renderItem={({ item }) => (
          <Pressable
            testID={`svc-item-${item.id}`}
            onPress={() => router.push({ pathname: "/service/[id]", params: { id: item.id } })}
            style={styles.row}
          >
            <View style={styles.rowIcon}>
              <Ionicons name={item.icon} size={22} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName}>{item.name}</Text>
              <Text style={styles.rowSub}>{item.duration}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.price}>₹{item.base_price}</Text>
              <Text style={styles.rowSub}>starting</Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "700", color: colors.onSurface },
  searchWrap: {
    marginHorizontal: spacing.lg, marginBottom: spacing.md, height: 46,
    borderRadius: radius.md, backgroundColor: colors.surfaceSecondary,
    flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, gap: spacing.sm,
  },
  searchInput: { flex: 1, color: colors.onSurface, fontSize: 15 },
  chip: {
    height: 36, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.surfaceSecondary,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, flexShrink: 0,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipTxt: { color: colors.onSurfaceSecondary, fontWeight: "600" },
  chipTxtActive: { color: "#fff" },
  row: {
    flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  rowIcon: {
    width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  rowName: { fontSize: 15, fontWeight: "600", color: colors.onSurface },
  rowSub: { fontSize: 12, color: colors.onSurfaceTertiary, marginTop: 2 },
  price: { fontSize: 16, fontWeight: "800", color: colors.brand },
});
