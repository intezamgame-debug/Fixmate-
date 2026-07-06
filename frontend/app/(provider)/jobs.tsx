import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import dayjs from "dayjs";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { bookingsApi, usersApi } from "@/src/data";
import { useAuth } from "@/src/auth";
import { useToast } from "@/src/components/Toast";

export default function ProviderJobs() {
  const router = useRouter();
  const toast = useToast();
  const { user, refresh } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [available, setAvailable] = useState(user?.available ?? true);

  const load = useCallback(async () => {
    const j = await bookingsApi.availableForProvider();
    setJobs(j);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleAvailable = async () => {
    const next = !available;
    setAvailable(next);
    try {
      if (user?.uid) await usersApi.update(user.uid, { available: next });
      await refresh();
      toast.show(next ? "You are online" : "You are offline", next ? "success" : "info");
    } catch { setAvailable(!next); }
  };

  const respond = async (bookingId: string, status: "accepted" | "rejected") => {
    try {
      await bookingsApi.updateStatus(bookingId, status);
      toast.show(status === "accepted" ? "Job accepted" : "Job rejected", "success");
      load();
    } catch (e: any) { toast.show(e.message, "error"); }
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}>
        <View>
          <Text style={styles.hi}>Hello Pro,</Text>
          <Text style={styles.name}>{user?.name}</Text>
        </View>
        <Pressable
          testID="availability-toggle"
          onPress={toggleAvailable}
          style={[styles.avPill, available && styles.avPillOn]}
        >
          <View style={[styles.avDot, { backgroundColor: available ? colors.success : colors.info }]} />
          <Text style={[styles.avTxt, available && { color: colors.brand }]}>
            {available ? "Online" : "Offline"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{jobs.length}</Text>
          <Text style={styles.statLabel}>New jobs</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{(user?.rating ?? 5).toFixed(1)}</Text>
          <Text style={styles.statLabel}>Rating</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statVal}>₹{user?.earnings_total ?? 0}</Text>
          <Text style={styles.statLabel}>Earned</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Available jobs</Text>

      <FlatList
        data={jobs}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.brand} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="briefcase-outline" size={56} color={colors.onSurfaceTertiary} />
            <Text style={styles.emptyTitle}>No new jobs</Text>
            <Text style={styles.emptyTxt}>Stay online to receive leads.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.job}>
            <View style={styles.jobHead}>
              <Text style={styles.svcName}>{item.service_name}</Text>
              <Text style={styles.jobPrice}>₹{item.price}</Text>
            </View>
            {item.emergency && (
              <View style={styles.emerg}>
                <Ionicons name="alert-circle" size={12} color={colors.error} />
                <Text style={styles.emergTxt}>EMERGENCY</Text>
              </View>
            )}
            <View style={styles.jobMeta}>
              <Ionicons name="calendar-outline" size={14} color={colors.onSurfaceTertiary} />
              <Text style={styles.metaTxt}>{dayjs(item.scheduled_at).format("DD MMM, hh:mm A")}</Text>
            </View>
            <View style={styles.jobMeta}>
              <Ionicons name="location-outline" size={14} color={colors.onSurfaceTertiary} />
              <Text style={styles.metaTxt} numberOfLines={1}>{item.address}</Text>
            </View>
            {item.description ? (
              <Text style={styles.desc} numberOfLines={2}>&ldquo;{item.description}&rdquo;</Text>
            ) : null}
            <View style={styles.actions}>
              <Pressable
                testID={`reject-${item.id}`}
                onPress={() => respond(item.id, "rejected")}
                style={[styles.actionBtn, styles.rejectBtn]}
              >
                <Text style={[styles.actionTxt, { color: colors.error }]}>Reject</Text>
              </Pressable>
              <Pressable
                testID={`accept-${item.id}`}
                onPress={() => respond(item.id, "accepted")}
                style={[styles.actionBtn, styles.acceptBtn]}
              >
                <Text style={[styles.actionTxt, { color: "#fff" }]}>Accept Job</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.lg },
  hi: { fontSize: 13, color: colors.onSurfaceTertiary },
  name: { fontSize: 22, fontWeight: "700", color: colors.onSurface },
  avPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceSecondary },
  avPillOn: { backgroundColor: colors.brandTertiary },
  avDot: { width: 8, height: 8, borderRadius: 4 },
  avTxt: { fontWeight: "700", fontSize: 13, color: colors.onSurfaceSecondary },
  stats: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg },
  stat: { flex: 1, backgroundColor: colors.surface, padding: spacing.lg, borderRadius: radius.md, alignItems: "center", ...shadow.card },
  statVal: { fontSize: 20, fontWeight: "800", color: colors.brand },
  statLabel: { fontSize: 11, color: colors.onSurfaceTertiary, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface, paddingHorizontal: spacing.lg, marginTop: spacing.xl, marginBottom: spacing.sm },
  job: { padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  jobHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  svcName: { fontSize: 16, fontWeight: "700", color: colors.onSurface, flex: 1 },
  jobPrice: { fontSize: 18, fontWeight: "800", color: colors.brand },
  emerg: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.xs },
  emergTxt: { color: colors.error, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  jobMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.sm },
  metaTxt: { fontSize: 13, color: colors.onSurfaceTertiary, flex: 1 },
  desc: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: spacing.sm, fontStyle: "italic" },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  actionBtn: { flex: 1, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  rejectBtn: { borderWidth: 1, borderColor: colors.error, backgroundColor: colors.surface },
  acceptBtn: { backgroundColor: colors.brand },
  actionTxt: { fontWeight: "700", fontSize: 14 },
  empty: { alignItems: "center", paddingVertical: 80 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  emptyTxt: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: spacing.xs },
});
