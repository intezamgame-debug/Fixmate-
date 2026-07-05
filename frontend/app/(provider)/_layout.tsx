import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/src/theme";

export default function ProviderTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.onSurfaceTertiary,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64, paddingTop: 6, paddingBottom: 8,
        },
      }}
    >
      <Tabs.Screen name="jobs" options={{
        title: "Jobs",
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? "briefcase" : "briefcase-outline"} size={24} color={color} />
        ),
      }} />
      <Tabs.Screen name="earnings" options={{
        title: "Earnings",
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? "cash" : "cash-outline"} size={24} color={color} />
        ),
      }} />
      <Tabs.Screen name="history" options={{
        title: "History",
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? "time" : "time-outline"} size={24} color={color} />
        ),
      }} />
      <Tabs.Screen name="account" options={{
        title: "Account",
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? "person" : "person-outline"} size={24} color={color} />
        ),
      }} />
    </Tabs>
  );
}
