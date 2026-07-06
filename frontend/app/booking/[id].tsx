import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import dayjs from "dayjs";

import { colors, radius, spacing } from "@/src/theme";
import { bookingsApi, providersApi } from "@/src/data";
import { Button } from "@/src/components/Button";
import { useToast } from "@/src/components/Toast";
import { useAuth } from "@/src/auth";

const TIMELINE_STEPS = [
  { key: "confirmed", label: "Booking confirmed", icon: "checkmark-circle" },
  { key: "accepted", label: "Provider accepted", icon: "person-circle" },
  { key: "on_the_way", label: "On the way", icon: "navigate-circle" },
  { key: "arrived", label: "Arrived", icon: "location" },
  { key: "in_progress", label: "Work in progress", icon: "construct" },
  { key: "completed", label: "Completed", icon: "trophy" },
];

export default function BookingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [b, setB] = useState<any>(null);
  const [provider, setProvider] = useState<any>(null);

  const load = useCallback(async () => {
    const doc = await bookingsApi.get(id!);
    setB(doc);
    if (doc?.provider_id) {
      try { setProvider(await providersApi.get(doc.provider_id)); } catch {}
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    load();
    if (!id) return;
    const unsub = bookingsApi.subscribe(id, (fresh) => { if (fresh) setB(fresh); });
    return () => unsub();
  }, [load, id]));

  if (!b) return null;

  const currentIdx = TIMELINE_STEPS.findIndex((s) => s.key === b.status);
  const isTerminal = ["completed", "cancelled", "rejected"].includes(b.status);

  const cancel = async () => {
    await bookingsApi.cancel(b.id);
    toast.show("Booking cancelled", "info");
    load();
  };

  const call = () => provider?.phone && Linking.openURL(`tel:${provider.phone}`);
  const chat = () => provider?.phone && Linking.openURL(`https://wa.me/${provider.phone.replace(/\D/g, "")}`);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="back-btn">
          <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Booking details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        {/* Status card */}
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Current status</Text>
          <Text style={styles.statusName}>
            {(TIMELINE_STEPS.find(s => s.key === b.status)?.label) || b.status}
          </Text>
          {b.emergency && <Text style={styles.emergTxt}>⚡ Emergency booking</Text>}
        </View>

        {/* Provider */}
        {provider && (
          <View style={styles.provCard}>
            <Image source={provider.photo} style={styles.provAvatar} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <Text style={styles.provName}>{provider.name}</Text>
              <View style={styles.provMeta}>
                <Ionicons name="star" size={12} color={colors.accent} />
                <Text style={styles.metaTxt}>{provider.rating} · {provider.experience_years} yrs</Text>
              </View>
            </View>
            <Pressable testID="call-btn" onPress={call} style={styles.provAction}><Ionicons name="call" size={20} color={colors.brand} /></Pressable>
            <Pressable testID="chat-btn" onPress={chat} style={styles.provAction}><Ionicons name="chatbubble-ellipses" size={20} color={colors.brand} /></Pressable>
          </View>
        )}

        {/* Service info */}
        <View style={styles.section}>
          <Row label="Service" value={b.service_name} />
          <Row label="Scheduled" value={dayjs(b.scheduled_at).format("DD MMM YYYY, hh:mm A")} />
          <Row label="Address" value={b.address} />
          {b.description ? <Row label="Description" value={b.description} /> : null}
          <Row label="Payment" value={String(b.payment_method).toUpperCase()} />
          <Row label="Amount" value={`₹${b.price}`} highlight />
        </View>

        {/* Timeline */}
        <Text style={styles.timelineTitle}>Order timeline</Text>
        <View style={styles.timeline}>
          {TIMELINE_STEPS.map((s, i) => {
            const done = i <= currentIdx;
            const active = i === currentIdx;
            return (
              <View key={s.key} style={styles.tRow}>
                <View style={styles.tCol}>
                  <View style={[styles.tDot, done && { backgroundColor: colors.brand, borderColor: colors.brand }, active && { transform: [{ scale: 1.2 }] }]}>
                    <Ionicons name={s.icon as any} size={14} color={done ? "#fff" : colors.onSurfaceTertiary} />
                  </View>
                  {i < TIMELINE_STEPS.length - 1 && (
                    <View style={[styles.tLine, done && { backgroundColor: colors.brand }]} />
                  )}
                </View>
                <View style={{ flex: 1, paddingBottom: spacing.md }}>
                  <Text style={[styles.tLabel, done && { color: colors.onSurface, fontWeight: "700" }]}>{s.label}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {!isTerminal && user?.role === "customer" && (
        <View style={styles.footer}>
          <Button
            testID="cancel-booking-btn"
            title="Cancel Booking"
            variant="ghost"
            onPress={cancel}
            style={{ flex: 1 }}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const Row: React.FC<{ label: string; value: string; highlight?: boolean }> = ({ label, value, highlight }) => (
  <View style={{ marginBottom: spacing.md }}>
    <Text style={{ fontSize: 12, color: colors.onSurfaceTertiary, marginBottom: 4 }}>{label}</Text>
    <Text style={{ fontSize: highlight ? 18 : 14, color: highlight ? colors.brand : colors.onSurface, fontWeight: highlight ? "800" : "600" }}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: colors.onSurface },
  statusCard: { backgroundColor: colors.brandTertiary, padding: spacing.lg, borderRadius: radius.md, marginBottom: spacing.lg },
  statusLabel: { fontSize: 12, color: colors.onSurfaceTertiary, fontWeight: "600" },
  statusName: { fontSize: 20, fontWeight: "800", color: colors.brand, marginTop: 4 },
  emergTxt: { fontSize: 12, color: colors.error, fontWeight: "700", marginTop: spacing.xs },
  provCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.lg },
  provAvatar: { width: 48, height: 48, borderRadius: 24 },
  provName: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  provMeta: { flexDirection: "row", alignItems: "center", marginTop: 2, gap: 4 },
  metaTxt: { fontSize: 12, color: colors.onSurfaceTertiary },
  provAction: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  section: { padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.lg },
  timelineTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  timeline: { paddingLeft: spacing.sm },
  tRow: { flexDirection: "row" },
  tCol: { alignItems: "center", marginRight: spacing.md },
  tDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surfaceSecondary, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  tLine: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 2 },
  tLabel: { fontSize: 14, color: colors.onSurfaceTertiary, marginTop: 4 },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0, padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: "row" },
});
