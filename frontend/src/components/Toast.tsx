import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View, Platform } from "react-native";
import { colors, radius, spacing } from "../theme";

type ToastCtx = { show: (msg: string, kind?: "info" | "success" | "error") => void };
const Ctx = createContext<ToastCtx>({ show: () => {} });

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [msg, setMsg] = useState<string | null>(null);
  const [kind, setKind] = useState<"info" | "success" | "error">("info");
  const opacity = useRef(new Animated.Value(0)).current;

  const show = useCallback(
    (message: string, k: "info" | "success" | "error" = "info") => {
      setMsg(message);
      setKind(k);
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(2200),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => setMsg(null));
    },
    [opacity],
  );

  const bg =
    kind === "success" ? colors.success : kind === "error" ? colors.error : colors.surfaceInverse;

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      {msg && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.wrap,
            { opacity, backgroundColor: bg, top: Platform.OS === "ios" ? 60 : 40 },
          ]}
        >
          <Text style={styles.txt}>{msg}</Text>
        </Animated.View>
      )}
    </Ctx.Provider>
  );
};

export const useToast = () => useContext(Ctx);

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    zIndex: 9999,
    alignItems: "center",
  },
  txt: { color: "#fff", fontWeight: "600" },
});
