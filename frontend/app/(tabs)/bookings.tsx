import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, Pressable, RefreshControl,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import dayjs from "dayjs";

import { colors, radius, spacing } from "@/src/theme";
import { bookingsApi } from "@/src/data";
import { useAuth } from "@/src/auth";

const STATUS_COLOR: Record<string, string> = {
  confirmed: "#F5A623",
  accepted: "#4A7C59",
  on_the_way: "#4A7C59",
  arrived: "#4A7C59",
  in_progress: "#4A7C59",
  completed: "#34C759",
  cancelled: "#8E8E93",
  rejected: "#FF3B30",
};
const STATUS_LABEL: Record<string, string> = {
  confirmed: "Confirmed",
  accepted: "Accepted",
  on_the_way: "On the way",
  arrived: "Arrived",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

export default function BookingsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const b = await bookingsApi.listMine(user.uid);
      setBookings(b);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}><Text style={styles.title}>My Bookings</Text></View>

      <FlatList
        data={bookings}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={56} color={colors.onSurfaceTertiary} />
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.emptyTxt}>Book a service to see it here.</Text>
              <Pressable onPress={() => router.push("/home")} style={styles.emptyBtn}>
                <Text style={styles.emptyBtnTxt}>Browse services</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            testID={`booking-${item.id}`}
            onPress={() => router.push({ pathname: "/booking/[id]", params: { id: item.id } })}
            style={styles.card}
          >
            <View style={styles.rowTop}>
              <Text style={styles.svcName}>{item.service_name}</Text>
              <View style={[styles.statusChip, { backgroundColor: (STATUS_COLOR[item.status] || "#8E8E93") + "22" }]}>
                <View style={[styles.dot, { backgroundColor: STATUS_COLOR[item.status] || "#8E8E93" }]} />
                <Text style={[styles.statusTxt, { color: STATUS_COLOR[item.status] }]}>
                  {STATUS_LABEL[item.status] || item.status}
                </Text>
              </View>
            </View>
            <Text style={styles.prov}>Pro: {item.provider_name}</Text>
            <View style={styles.rowMeta}>
              <View style={styles.metaItem}>
                <Ionicons name="calendar-outline" size={14} color={colors.onSurfaceTertiary} />
                <Text style={styles.metaTxt}>{dayjs(item.scheduled_at).format("DD MMM, hh:mm A")}</Text>
              </View>
              <Text style={styles.price}>₹{item.price}</Text>
            </View>
            {item.emergency && (
              <View style={styles.emerg}>
                <Ionicons name="alert-circle" size={12} color={colors.error} />
                <Text style={styles.emergTxt}>Emergency</Text>
              </View>
            )}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { fontSize: 24, fontWeight: "700", color: colors.onSurface },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  svcName: { fontSize: 16, fontWeight: "700", color: colors.onSurface, flex: 1, marginRight: spacing.sm },
  statusChip: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill, gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusTxt: { fontSize: 11, fontWeight: "700" },
  prov: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: spacing.xs },
  rowMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.md },
  metaItem: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  metaTxt: { fontSize: 12, color: colors.onSurfaceTertiary },
  price: { fontSize: 16, fontWeight: "700", color: colors.brand },
  emerg: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.sm },
  emergTxt: { color: colors.error, fontSize: 11, fontWeight: "700" },
  empty: { alignItems: "center", paddingVertical: 80 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.onSurface, marginTop: spacing.md },
  emptyTxt: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: spacing.xs },
  emptyBtn: { marginTop: spacing.lg, backgroundColor: colors.brand, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.md },
  emptyBtnTxt: { color: "#fff", fontWeight: "700" },
});
