import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { WebView } from "react-native-webview";

interface Props {
    englishName: string;
    arabicName?: string;
    html?: string;
    onPress: () => void;
    size?: number;
}

export default function QuickAccessFrame({
    englishName,
    arabicName,
    html,
    onPress,
    size = 125,
}: Props) {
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
                    justifyContent: "center", // Fixed typo: was 'justify: "center"'
                    alignItems: "center",
                    paddingHorizontal: 12,
                    paddingTop: 24, // Shifts content down into the visual frame center
                    paddingBottom: 16,
                }}
            >
                {html ? (
                    <View style={{ width: "100%", height: 50, marginBottom: 4 }}>
                        <WebView
                            originWhitelist={["*"]}
                            source={{ html }}
                            scrollEnabled={false}
                            showsVerticalScrollIndicator={false}
                            showsHorizontalScrollIndicator={false}
                            pointerEvents="none"
                            style={{ backgroundColor: "transparent" }}
                        />
                    </View>
                ) : (
                    <Text
                        numberOfLines={1}
                        style={{
                            fontSize: 26,
                            color: "#1F2937",
                            marginBottom: 4,
                            textAlign: "center",
                        }}
                    >
                        {arabicName}
                    </Text>
                )}

                {/*<Text
                    numberOfLines={1}
                    style={{
                        fontSize: 12,
                        fontWeight: "500",
                        textAlign: "center",
                        color: "#4B5563",
                    }}
                >
                    {englishName}
                </Text>*/}
            </View>
        </TouchableOpacity>
    );
}
