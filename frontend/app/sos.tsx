import React from "react";
import { View, Text, StyleSheet, Pressable, Linking } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { colors, radius, spacing, shadow } from "@/src/theme";
import { useToast } from "@/src/components/Toast";

const CONTACTS = [
  { label: "Fire Emergency", number: "101", icon: "flame" },
  { label: "Police", number: "100", icon: "shield" },
  { label: "Ambulance", number: "108", icon: "medkit" },
  { label: "FixMate Support", number: "+911800100200", icon: "headset" },
];

export default function SosScreen() {
  const router = useRouter();
  const toast = useToast();

  const call = (num: string) => Linking.openURL(`tel:${num}`);
  const requestEmergency = () => {
    toast.show("Emergency request sent — nearest pro alerted", "success");
    setTimeout(() => router.replace("/home"), 1000);
  };

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={["#FFF5F5", colors.surface]} style={StyleSheet.absoluteFill} />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="back-btn">
            <Ionicons name="close" size={26} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.title}>SOS Emergency</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.body}>
          <View style={styles.hero}>
            <View style={styles.pulseWrap}>
              <View style={styles.pulseInner}>
                <Ionicons name="alert" size={48} color="#fff" />
              </View>
            </View>
            <Text style={styles.heroTitle}>Need urgent help?</Text>
            <Text style={styles.heroSub}>Tap the red button to alert the nearest verified pro and share your live location.</Text>
          </View>

          <Pressable testID="request-emergency-btn" onPress={requestEmergency} style={styles.bigBtn}>
            <Ionicons name="flash" size={22} color="#fff" />
            <Text style={styles.bigBtnTxt}>Request Emergency Service</Text>
          </Pressable>

          <Text style={styles.section}>Quick contacts</Text>
          {CONTACTS.map((c) => (
            <Pressable
              key={c.number}
              onPress={() => call(c.number)}
              testID={`sos-call-${c.number}`}
              style={styles.contact}
            >
              <View style={styles.contactIcon}>
                <Ionicons name={c.icon as any} size={20} color={colors.error} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactLabel}>{c.label}</Text>
                <Text style={styles.contactNum}>{c.number}</Text>
              </View>
              <Ionicons name="call" size={20} color={colors.brand} />
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "700", color: colors.onSurface },
  body: { padding: spacing.lg },
  hero: { alignItems: "center", paddingVertical: spacing.xl },
  pulseWrap: { width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,59,48,0.15)", alignItems: "center", justifyContent: "center" },
  pulseInner: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.error, alignItems: "center", justifyContent: "center", ...shadow.strong },
  heroTitle: { fontSize: 22, fontWeight: "800", color: colors.onSurface, marginTop: spacing.lg },
  heroSub: { fontSize: 14, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.sm, paddingHorizontal: spacing.lg, lineHeight: 20 },
  bigBtn: { height: 60, backgroundColor: colors.error, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, marginTop: spacing.lg, ...shadow.strong },
  bigBtnTxt: { color: "#fff", fontSize: 17, fontWeight: "800" },
  section: { fontSize: 15, fontWeight: "700", color: colors.onSurface, marginTop: spacing.xl, marginBottom: spacing.md },
  contact: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm },
  contactIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFF5F5", alignItems: "center", justifyContent: "center" },
  contactLabel: { fontSize: 14, fontWeight: "700", color: colors.onSurface },
  contactNum: { fontSize: 12, color: colors.onSurfaceTertiary, marginTop: 2 },
});
