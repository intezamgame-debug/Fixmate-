import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, KeyboardAvoidingView, Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import dayjs from "dayjs";

import { colors, radius, spacing } from "@/src/theme";
import { catalogApi, providersApi, bookingsApi } from "@/src/data";
import { Button } from "@/src/components/Button";
import { useToast } from "@/src/components/Toast";
import { useAuth } from "@/src/auth";

const TIMES = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
const UNAVAILABLE_HINT = new Set(["12:00", "17:00"]);

export default function NewBookingScreen() {
  const { serviceId, providerId } = useLocalSearchParams<{ serviceId: string; providerId: string }>();
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();

  const [service, setService] = useState<any>(null);
  const [provider, setProvider] = useState<any>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [time, setTime] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [desc, setDesc] = useState("");
  const [emergency, setEmergency] = useState(false);
  const [payment, setPayment] = useState<"cash" | "upi" | "wallet">("cash");
  const [loading, setLoading] = useState(false);

  const days = useMemo(() =>
    Array.from({ length: 14 }, (_, i) => dayjs().add(i, "day")),
    [],
  );

  useEffect(() => {
    (async () => {
      const [s, p] = await Promise.all([catalogApi.service(serviceId!), providersApi.get(providerId!)]);
      setService(s); setProvider(p);
    })();
  }, [serviceId, providerId]);

  const price = useMemo(() => {
    if (!service) return 0;
    return emergency ? Math.round(service.base_price * 1.3) : service.base_price;
  }, [service, emergency]);

  const confirm = async () => {
    if (!user) { toast.show("Please log in", "error"); return; }
    if (!time) { toast.show("Pick a time slot", "error"); return; }
    if (address.trim().length < 5) { toast.show("Enter your address", "error"); return; }
    setLoading(true);
    try {
      const scheduled = days[dayIdx].hour(Number(time.split(":")[0])).minute(0).toISOString();
      const finalPrice = emergency ? Math.round(service.base_price * 1.3) : service.base_price;
      const b = await bookingsApi.create({
        customer_id: user.uid,
        customer_name: user.name,
        customer_phone: user.phone,
        service_id: serviceId!,
        service_name: service.name,
        provider_id: providerId!,
        provider_name: provider.name,
        scheduled_at: scheduled,
        address,
        description: desc,
        photos: [],
        emergency,
        payment_method: payment,
        price: finalPrice,
      });
      toast.show("Booking confirmed!", "success");
      router.replace({ pathname: "/booking/[id]", params: { id: b.id! } });
    } catch (e: any) {
      toast.show(e.message || "Failed", "error");
    } finally { setLoading(false); }
  };

  if (!service || !provider) return null;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="back-btn">
          <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Confirm Booking</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
          {/* Summary */}
          <View style={styles.summary}>
            <View style={styles.svcIcon}><Ionicons name={service.icon} size={26} color={colors.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.svcTitle}>{service.name}</Text>
              <Text style={styles.svcSub}>{service.duration}</Text>
            </View>
            <Image source={provider.photo} style={styles.provAvatar} contentFit="cover" />
          </View>

          {/* Date */}
          <Text style={styles.sectionTitle}>Select date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            {days.map((d, i) => (
              <Pressable
                key={i}
                testID={`day-${i}`}
                onPress={() => setDayIdx(i)}
                style={[styles.day, dayIdx === i && styles.dayActive]}
              >
                <Text style={[styles.dayLabel, dayIdx === i && { color: "#fff" }]}>{d.format("ddd")}</Text>
                <Text style={[styles.dayNum, dayIdx === i && { color: "#fff" }]}>{d.format("D")}</Text>
                <Text style={[styles.dayLabel, dayIdx === i && { color: "#fff" }]}>{d.format("MMM")}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Time */}
          <Text style={styles.sectionTitle}>Select time</Text>
          <View style={styles.timeGrid}>
            {TIMES.map((t) => {
              const disabled = UNAVAILABLE_HINT.has(t) && dayIdx === 0;
              const active = time === t;
              return (
                <Pressable
                  key={t}
                  testID={`time-${t}`}
                  onPress={() => !disabled && setTime(t)}
                  disabled={disabled}
                  style={[
                    styles.timeSlot,
                    active && styles.timeSlotActive,
                    disabled && styles.timeSlotDisabled,
                  ]}
                >
                  <Text style={[
                    styles.timeTxt,
                    active && { color: "#fff" },
                    disabled && { color: colors.onSurfaceTertiary },
                  ]}>{t}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Address */}
          <Text style={styles.sectionTitle}>Service address</Text>
          <TextInput
            testID="address-input"
            value={address} onChangeText={setAddress}
            placeholder="Enter your address"
            placeholderTextColor={colors.onSurfaceTertiary}
            style={styles.input}
            multiline
          />

          {/* Description */}
          <Text style={styles.sectionTitle}>Describe the problem</Text>
          <TextInput
            testID="desc-input"
            value={desc} onChangeText={setDesc}
            placeholder="Add any details (optional)"
            placeholderTextColor={colors.onSurfaceTertiary}
            style={[styles.input, { height: 100, textAlignVertical: "top" }]}
            multiline
          />

          {/* Emergency */}
          <Pressable
            testID="emergency-toggle"
            onPress={() => setEmergency(!emergency)}
            style={[styles.emerg, emergency && { borderColor: colors.error, backgroundColor: "#FFF5F5" }]}
          >
            <Ionicons name="alert-circle" size={20} color={colors.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.emergTitle}>Emergency service</Text>
              <Text style={styles.emergSub}>Priority booking · +30% surcharge</Text>
            </View>
            <View style={[styles.switch, emergency && styles.switchOn]}>
              <View style={[styles.knob, emergency && styles.knobOn]} />
            </View>
          </Pressable>

          {/* Payment */}
          <Text style={styles.sectionTitle}>Payment method</Text>
          <View style={styles.payRow}>
            {(["cash", "upi", "wallet"] as const).map((p) => (
              <Pressable
                key={p}
                testID={`pay-${p}`}
                onPress={() => setPayment(p)}
                style={[styles.payChip, payment === p && styles.payChipActive]}
              >
                <Ionicons name={p === "cash" ? "cash" : p === "upi" ? "phone-portrait" : "wallet"} size={18} color={payment === p ? "#fff" : colors.brand} />
                <Text style={[styles.payTxt, payment === p && { color: "#fff" }]}>{p.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <View>
          <Text style={styles.priceLabel}>Total</Text>
          <Text style={styles.priceVal}>₹{price}</Text>
        </View>
        <Button testID="confirm-booking-btn" title="Confirm Booking" onPress={confirm} loading={loading} style={{ flex: 1, marginLeft: spacing.lg }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: colors.onSurface },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md },
  svcIcon: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  svcTitle: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  svcSub: { fontSize: 12, color: colors.onSurfaceTertiary, marginTop: 2 },
  provAvatar: { width: 40, height: 40, borderRadius: 20 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md },
  day: { width: 64, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", backgroundColor: colors.surface },
  dayActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  dayLabel: { fontSize: 11, color: colors.onSurfaceTertiary, fontWeight: "600" },
  dayNum: { fontSize: 20, fontWeight: "800", color: colors.onSurface, marginVertical: 2 },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  timeSlot: { paddingHorizontal: spacing.lg, height: 40, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  timeSlotActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  timeSlotDisabled: { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
  timeTxt: { fontSize: 14, fontWeight: "600", color: colors.onSurface },
  input: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, fontSize: 15, color: colors.onSurface, minHeight: 52 },
  emerg: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, marginTop: spacing.xl },
  emergTitle: { fontSize: 15, fontWeight: "700", color: colors.onSurface },
  emergSub: { fontSize: 12, color: colors.onSurfaceTertiary, marginTop: 2 },
  switch: { width: 44, height: 26, borderRadius: 13, backgroundColor: colors.border, justifyContent: "center", padding: 3 },
  switchOn: { backgroundColor: colors.error },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  knobOn: { alignSelf: "flex-end" },
  payRow: { flexDirection: "row", gap: spacing.sm },
  payChip: { flex: 1, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, backgroundColor: colors.surface },
  payChipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  payTxt: { fontWeight: "700", color: colors.onSurface },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0, padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: "row", alignItems: "center" },
  priceLabel: { fontSize: 12, color: colors.onSurfaceTertiary },
  priceVal: { fontSize: 22, fontWeight: "800", color: colors.brand },
});
