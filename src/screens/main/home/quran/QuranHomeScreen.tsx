import {
    View,
    Dimensions,
    ImageBackground,
    Animated,
    TextInput,
    Pressable,
    ScrollView,
    Modal,
    PanResponder
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { Image, TouchableOpacity } from "react-native";
import { useRef, useState, useEffect } from "react";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from "react-native-haptic-feedback";
import Sound from 'react-native-sound';
import Text from '../../../../components/TextWrapper';
import Svg, { Defs, RadialGradient, Stop, Circle } from "react-native-svg";
import { SafeAreaView } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_HEIGHT < 700;

export default function QuranHomeScreen() {
    const navigation = useNavigation();
        const [bgImage, setBgImage] = useState(require("../../../../../assets/images/ziker_bg.webp"));


    return (
        <View className="flex-1 bg-[#121212] ">

            {/* 1. FIXED BACKGROUND */}
            <LinearGradient
                colors={['#90c292', '#1B5E20', '#132C1D', '#121212']}
                locations={[0, 0.3, 0.6, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1.2, y: 0.5 }}
                style={{
                    position: 'absolute',
                    left: 0, right: 0, top: 0,
                    height: SCREEN_HEIGHT * 0.6,
                }}
            />


            {/* 2. FIXED HEADER */}
            <SafeAreaView className="flex-1">
                <View className="flex-row justify-between items-center px-6  mb-9 mt-8">
                    <View className="flex-row items-center">
                        <TouchableOpacity onPress={() => navigation.goBack()} className="w-10 h-10 bg-white/20 rounded-full items-center justify-center">
                            <Icon name="arrow-left" size={20} color="white" />
                        </TouchableOpacity>
                    </View>

                </View>

                {/* 3. MAIN CONTENT */}
                <View className="flex-1">
                    <View className="bg-white flex-1 rounded-t-[40px] overflow-hidden">

                         <ImageBackground
                                                source={bgImage}
                                                resizeMode="cover"
                                                // Using dynamic padding based on screen size
                                                className={`flex-1 w-full px-6 ${isSmallScreen ? 'pt-4 pb-4' : 'pt-6 pb-6'} justify-between`}
                                                imageStyle={{ opacity: 1 }}
                                            ></ImageBackground>



                    </View>
                </View>

            </SafeAreaView>
        </View>
    );
}