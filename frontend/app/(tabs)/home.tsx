import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, RefreshControl, Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { catalogApi, providersApi } from "@/src/data";
import { useAuth } from "@/src/auth";

const W = Dimensions.get("window").width;

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [cats, svcs, offs, provs] = await Promise.all([
      catalogApi.categories(), catalogApi.services(), catalogApi.offers(), providersApi.list(),
    ]);
    setCategories(cats); setServices(svcs); setOffers(offs); setProviders(provs);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true); await load(); setRefreshing(false);
  };

  const popular = services.slice(0, 6);
  const nearby = providers.slice(0, 5);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.surface }}>
        <View style={styles.header}>
          <View>
            <Text style={styles.hi}>Hello,</Text>
            <Text testID="home-user-name" style={styles.name}>{user?.name || "Guest"} 👋</Text>
          </View>
          <Pressable
            testID="profile-avatar-btn"
            onPress={() => router.push("/profile")}
            style={styles.avatar}
          >
            <Ionicons name="person" size={22} color={colors.brand} />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
      >
        {/* Search */}
        <Pressable
          testID="search-bar"
          onPress={() => router.push("/services")}
          style={styles.search}
        >
          <Ionicons name="search" size={20} color={colors.onSurfaceTertiary} />
          <Text style={styles.searchTxt}>Search for services...</Text>
          <Ionicons name="mic-outline" size={20} color={colors.onSurfaceTertiary} />
        </Pressable>

        {/* Hero */}
        <View style={styles.heroWrap}>
          <Image
            source="https://images.pexels.com/photos/4203100/pexels-photo-4203100.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
            style={styles.heroImg}
            contentFit="cover"
          />
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.75)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroContent}>
            <Text style={styles.heroTag}>Trusted Pros · Verified</Text>
            <Text style={styles.heroTitle}>Home fixes done right, in a tap.</Text>
          </View>
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Categories</Text>
        <View style={styles.catRow}>
          {categories.map((c) => (
            <Pressable
              key={c.id}
              testID={`category-${c.slug}`}
              onPress={() => router.push({ pathname: "/services", params: { categoryId: c.id, name: c.name } })}
              style={styles.catCard}
            >
              <Image source={c.image} style={styles.catImg} contentFit="cover" />
              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.7)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.catBadge}>
                <Ionicons name={c.icon as any} size={16} color={c.color} />
              </View>
              <Text style={styles.catName}>{c.name}</Text>
            </Pressable>
          ))}
        </View>

        {/* Offers */}
        <Text style={styles.sectionTitle}>Offers for you</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          {offers.map((o) => (
            <View key={o.id} style={[styles.offer, { backgroundColor: o.color }]}>
              <Text style={styles.offerCode}>{o.code}</Text>
              <Text style={styles.offerTitle}>{o.title}</Text>
              <Text style={styles.offerHint}>Tap to copy</Text>
            </View>
          ))}
        </ScrollView>

        {/* Popular */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Popular Services</Text>
          <Pressable onPress={() => router.push("/services")}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        <View style={styles.gridWrap}>
          {popular.map((s) => (
            <Pressable
              key={s.id}
              testID={`service-${s.id}`}
              onPress={() => router.push({ pathname: "/service/[id]", params: { id: s.id } })}
              style={styles.svcCard}
            >
              <View style={styles.svcIcon}>
                <Ionicons name={s.icon as any} size={22} color={colors.brand} />
              </View>
              <Text style={styles.svcName} numberOfLines={2}>{s.name}</Text>
              <Text style={styles.svcPrice}>₹{s.base_price}</Text>
            </Pressable>
          ))}
        </View>

        {/* Nearby providers */}
        <Text style={styles.sectionTitle}>Nearby Pros</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          {nearby.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: "/provider/[id]", params: { id: p.id } })}
              style={styles.provCard}
            >
              <Image source={p.photo} style={styles.provPhoto} contentFit="cover" />
              <Text style={styles.provName} numberOfLines={1}>{p.name}</Text>
              <View style={styles.provMeta}>
                <Ionicons name="star" size={12} color={colors.accent} />
                <Text style={styles.provRating}>{p.rating}</Text>
                <Text style={styles.provDist}> · {p.distance_km}km</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* SOS FAB */}
      <Pressable
        testID="sos-btn"
        onPress={() => router.push("/sos")}
        style={[styles.sos, { bottom: 80 + insets.bottom }]}
      >
        <Ionicons name="alert-circle" size={22} color="#fff" />
        <Text style={styles.sosTxt}>SOS</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
  },
  hi: { fontSize: 13, color: colors.onSurfaceTertiary },
  name: { fontSize: 22, fontWeight: "700", color: colors.onSurface },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  search: {
    marginHorizontal: spacing.lg, backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md, paddingHorizontal: spacing.md, height: 48,
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
  },
  searchTxt: { flex: 1, color: colors.onSurfaceTertiary, fontSize: 15 },
  heroWrap: {
    marginHorizontal: spacing.lg, marginTop: spacing.lg, borderRadius: radius.lg,
    overflow: "hidden", height: 160, ...shadow.card,
  },
  heroImg: { width: "100%", height: "100%" },
  heroContent: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  heroTag: { color: "#fff", fontSize: 12, fontWeight: "600", opacity: 0.9 },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 4 },

  sectionTitle: {
    fontSize: 18, fontWeight: "700", color: colors.onSurface,
    paddingHorizontal: spacing.lg, marginTop: spacing.xl, marginBottom: spacing.md,
  },
  sectionRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: spacing.lg, marginTop: spacing.xl, marginBottom: spacing.md,
  },
  seeAll: { color: colors.brand, fontWeight: "600", fontSize: 14 },

  catRow: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg },
  catCard: {
    flex: 1, height: 140, borderRadius: radius.lg, overflow: "hidden", justifyContent: "flex-end",
  },
  catImg: { ...StyleSheet.absoluteFillObject },
  catBadge: {
    position: "absolute", top: spacing.md, left: spacing.md, width: 32, height: 32,
    borderRadius: radius.md, backgroundColor: "rgba(255,255,255,0.95)", alignItems: "center", justifyContent: "center",
  },
  catName: { color: "#fff", fontSize: 18, fontWeight: "700", padding: spacing.md },

  offer: {
    width: W * 0.7, padding: spacing.lg, borderRadius: radius.lg, justifyContent: "space-between", minHeight: 110,
  },
  offerCode: { color: "#fff", fontSize: 11, opacity: 0.85, fontWeight: "700", letterSpacing: 1 },
  offerTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginTop: spacing.xs },
  offerHint: { color: "#fff", fontSize: 12, opacity: 0.85, marginTop: spacing.sm },

  gridWrap: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: spacing.lg, gap: spacing.md },
  svcCard: {
    width: (W - spacing.lg * 2 - spacing.md * 2) / 3,
    backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, minHeight: 110,
  },
  svcIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center", marginBottom: spacing.sm,
  },
  svcName: { fontSize: 12, fontWeight: "600", color: colors.onSurface, minHeight: 32 },
  svcPrice: { fontSize: 13, fontWeight: "700", color: colors.brand, marginTop: spacing.xs },

  provCard: {
    width: 140, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.sm,
    borderWidth: 1, borderColor: colors.border,
  },
  provPhoto: { width: "100%", height: 100, borderRadius: radius.sm, marginBottom: spacing.sm },
  provName: { fontSize: 13, fontWeight: "600", color: colors.onSurface },
  provMeta: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  provRating: { fontSize: 12, color: colors.onSurface, fontWeight: "600", marginLeft: 2 },
  provDist: { fontSize: 12, color: colors.onSurfaceTertiary },

  sos: {
    position: "absolute", right: spacing.lg, backgroundColor: colors.error,
    height: 56, borderRadius: 28, paddingHorizontal: spacing.lg,
    flexDirection: "row", alignItems: "center", gap: spacing.xs, ...shadow.strong,
  },
  sosTxt: { color: "#fff", fontWeight: "800", fontSize: 15, letterSpacing: 1 },
});
