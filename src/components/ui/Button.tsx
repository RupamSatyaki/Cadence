import React, { useRef } from 'react';
import {
    Animated,
    Pressable,
    StyleSheet,
    Text,
    ViewStyle,
    TextStyle,
} from 'react-native';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'outline' | 'success';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
    title,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    style,
    textStyle,
}) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // Instagram-jaisa smooth tap shrink effect
    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.96,
            useNativeDriver: true,
            speed: 50,
            bounciness: 4,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            speed: 50,
            bounciness: 4,
        }).start();
    };

    return (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <Pressable
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={disabled}
                style={({ pressed }) => [
                    styles.base,
                    styles[variant],
                    styles[`size_${size}`],
                    pressed && styles.pressed,
                    disabled && styles.disabled,
                    style,
                ]}
            >
                <Text
                    style={[
                        styles.textBase,
                        styles[`text_${variant}`],
                        styles[`textSize_${size}`],
                        textStyle,
                    ]}
                >
                    {title}
                </Text>
            </Pressable>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    base: {
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    // Variants (Instagram Dark Theme Palette)
    primary: {
        backgroundColor: '#0095F6', // Classic IG Blue
    },
    secondary: {
        backgroundColor: '#262626', // IG Secondary Button Dark Gray
    },
    outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#363636',
    },
    success: {
        backgroundColor: '#10B981', // Clean Emerald for completed state
    },
    // Sizes
    size_sm: {
        paddingVertical: 7,
        paddingHorizontal: 14,
    },
    size_md: {
        paddingVertical: 11,
        paddingHorizontal: 18,
    },
    size_lg: {
        paddingVertical: 14,
        paddingHorizontal: 24,
    },
    // States
    pressed: {
        opacity: 0.85,
    },
    disabled: {
        opacity: 0.45,
    },
    // Typography
    textBase: {
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    text_primary: {
        color: '#FFFFFF',
    },
    text_secondary: {
        color: '#F5F5F5',
    },
    text_outline: {
        color: '#F5F5F5',
    },
    text_success: {
        color: '#FFFFFF',
    },
    textSize_sm: {
        fontSize: 13,
    },
    textSize_md: {
        fontSize: 14,
    },
    textSize_lg: {
        fontSize: 16,
    },
});