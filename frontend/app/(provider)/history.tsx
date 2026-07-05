import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { colors, radius, spacing } from "@/src/theme";
import { api } from "@/src/api";

export default function ProviderHistory() {
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    // For MVP: providers see the same "confirmed" queue; would filter by accepted status in prod.
    const list = await api.availableJobs().catch(() => []);
    setBookings(list);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}><Text style={styles.title}>Job History</Text></View>
      <FlatList
        data={bookings}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.brand} />}
        ListEmptyComponent={<View style={styles.empty}><Ionicons name="time-outline" size={48} color={colors.onSurfaceTertiary} /><Text style={styles.emptyTxt}>No history yet</Text></View>}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: "/booking/[id]", params: { id: item.id } })} style={styles.card}>
            <Text style={styles.svcName}>{item.service_name}</Text>
            <Text style={styles.meta}>{dayjs(item.scheduled_at).format("DD MMM, hh:mm A")} · ₹{item.price}</Text>
            <Text style={styles.meta}>Customer: {item.customer_name}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  header: { padding: spacing.lg },
  title: { fontSize: 24, fontWeight: "700", color: colors.onSurface },
  card: { padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  svcName: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  meta: { fontSize: 12, color: colors.onSurfaceTertiary, marginTop: 4 },
  empty: { alignItems: "center", paddingVertical: 80 },
  emptyTxt: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: spacing.md },
});
