import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface Props {
    surahNum?: number;
    englishName?: string;
    arabicName?: string;
    onPress: () => void;
    size?: number;
}

export default function QuickAccessFrame({
    surahNum,
    arabicName,
    onPress,
    size = 125,
}: Props) {
    // Format surah number to "surah001", "surah036", etc. for font ligatures
    const surahLigature = surahNum
        ? `surah${String(surahNum).padStart(3, "0")}`
        : null;

    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPress}
            style={{
                width: size,
                height: size * 1.18,
                marginRight: 14,
            }}
        >
            <Image
                source={require("../../assets/images/quick_access_frame.png")}
                resizeMode="contain"
                style={{
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                }}
            />

            <View
                style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 12,
                    paddingTop: 24,
                    paddingBottom: 16,
                }}
            >
                {surahLigature ? (
                    <Text
                        numberOfLines={1}
                        style={{
                            fontFamily: "surah_names", // Ensure exact font name loaded in App.tsx / _layout.tsx
                            fontSize: 42,
                            color: "#065f46",
                            textAlign: "center",
                            includeFontPadding: false,
                            // Enables OpenType ligatures on iOS and Android
                            fontVariant: ["common-ligatures", "discretionary-ligatures"],
                        }}
                    >
                        {surahLigature}
                    </Text>
                ) : (
                    <Text
                        numberOfLines={1}
                        style={{
                            fontSize: 22,
                            color: "#1F2937",
                            textAlign: "center",
                        }}
                    >
                        {arabicName ?? "—"}
                    </Text>
                )}
            </View>
        </TouchableOpacity>
    );
}
