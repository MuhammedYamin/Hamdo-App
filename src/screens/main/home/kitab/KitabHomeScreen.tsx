import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Dimensions,
  TextInput,
  TouchableOpacity,
  Text,
  FlatList,
  Image,
  ImageBackground
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import ReactNativeHapticFeedback from "react-native-haptic-feedback";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = (SCREEN_WIDTH - 52) / 3;
const CARD_HEIGHT = CARD_WIDTH * 1.35;

export interface CategoryItem {
  id: string;
  categoryKey: string;
  title: string;
  subtitle: string;
}

const CATEGORIES: CategoryItem[] = [
  { id: "1", categoryKey: "aurad", title: "Awrad", subtitle: "Daily Litanies" },
  { id: "2", categoryKey: "baith", title: "Baith", subtitle: "Devotional Verses" },
  { id: "3", categoryKey: "dalailul_khairath", title: "Dalailul Khairat", subtitle: "Blessings Book" },
  { id: "4", categoryKey: "dhikr", title: "Dhikr", subtitle: "Remembrances" },
  { id: "5", categoryKey: "dua", title: "Dua", subtitle: "Supplications" },
  { id: "6", categoryKey: "etiquettes", title: "Etiquettes", subtitle: "Manners & Life" },
  { id: "7", categoryKey: "jalsa", title: "Jalsa", subtitle: "Gatherings" },
  { id: "8", categoryKey: "mala", title: "Mala", subtitle: "Eulogies" },
  { id: "9", categoryKey: "mawlid", title: "Mawlid", subtitle: "Prophetic Seera" },
  { id: "10", categoryKey: "prayer", title: "Prayer", subtitle: "Salah & Guides" },
  { id: "11", categoryKey: "qaseeda", title: "Qaseeda", subtitle: "Odes & Poems" },
  { id: "12", categoryKey: "ratheeb", title: "Ratheeb", subtitle: "Litanies & Ratheebs" },
  { id: "13", categoryKey: "swalath", title: "Swalath", subtitle: "Salutations" },
  { id: "14", categoryKey: "vaseelathul_ibad", title: "Vaseelathul Ibad", subtitle: "Means of Devotion" },
];

export default function KitabHomeScreen() {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    console.log('[KITAB_HOME] 📱 KitabHomeScreen mounted');
    return () => {
      console.log('[KITAB_HOME] 🚪 KitabHomeScreen unmounted');
    };
  }, []);

  const triggerHaptic = useCallback(() => {
    ReactNativeHapticFeedback.trigger("impactLight", {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }, []);

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
  };

  const handleCategoryPress = (item: CategoryItem) => {
    triggerHaptic();
    console.log(`[KITAB_HOME]  Navigating to KitabListScreen for "${item.title}" (${item.categoryKey})`);

    navigation.navigate("KitabList", {
      categoryKey: item.categoryKey,
      categoryTitle: item.title,
    });
  };

  const filteredCategories = CATEGORIES.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderCategoryCard = ({ item }: { item: CategoryItem }) => (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => handleCategoryPress(item)}
      style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
      className="m-1"
    >
      <ImageBackground
        source={require("../../../../../assets/images/awrad_frame.webp")}
        resizeMode="contain"
        className="flex-1 items-center justify-center p-2"
      >
        <Image
          source={require("../../../../../assets/images/icons/kithab.webp")}
          className="w-12 h-12 mb-1.5"
          resizeMode="contain"
        />

        <View className="items-center px-1">
          <Text className="text-xs font-bold text-[#1C2A1E] text-center" numberOfLines={1}>
            {item.title}
          </Text>
          <Text className="text-[10px] font-medium text-[#556B59] text-center mt-0.5" numberOfLines={1}>
            {item.subtitle}
          </Text>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-[#121212]">
      <LinearGradient
        colors={["#90c292", "#1B5E20", "#132C1D", "#121212"]}
        locations={[0, 0.3, 0.6, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1.2, y: 0.5 }}
        style={{ position: "absolute", left: 0, right: 0, top: 0, height: SCREEN_HEIGHT * 0.35 }}
      />

      <SafeAreaView className="flex-1" edges={["top", "left", "right"]}>
        {/* Navigation Bar */}
        <View className="flex-row items-center justify-between px-6 mt-2 mb-4">
          <TouchableOpacity
            onPress={() => {
              triggerHaptic();
              requestAnimationFrame(() => {
                navigation.goBack();
              });
            }}
            className="w-10 h-10 bg-white/20 rounded-full items-center justify-center border border-white/10"
          >
            <Icon name="arrow-left" size={20} color="white" />
          </TouchableOpacity>
          <Text className="text-white text-lg font-bold tracking-wide">Kitab Collection</Text>
          <View className="w-10" />
        </View>

        {/* Main Card Sheet */}
        <View className="flex-1 bg-[#F9FAF9] rounded-t-[36px] px-5 pt-6 shadow-2xl">
          {/* Search Field */}
          <View className="flex-row items-center bg-white px-4 py-2.5 rounded-2xl border border-[#E0E6E0] shadow-sm mb-6">
            <Icon name="magnify" size={20} color="#7A8B7B" />
            <TextInput
              placeholder="Search Kitab Categories..."
              placeholderTextColor="#9EA29F"
              value={searchQuery}
              onChangeText={handleSearchChange}
              className="flex-1 ml-2 text-sm text-[#1C2A1E] p-0"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => handleSearchChange("")}>
                <Icon name="close-circle" size={18} color="#9EA29F" />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filteredCategories}
            keyExtractor={(item) => item.id}
            renderItem={renderCategoryCard}
            numColumns={3}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            columnWrapperStyle={{ justifyContent: "space-between" }}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
