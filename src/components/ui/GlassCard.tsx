import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

interface GlassCardProps {
    children: React.ReactNode;
    style?: ViewStyle;
    intensity?: number;
    variant?: 'default' | 'elevated' | 'accent';
}

export const GlassCard: React.FC<GlassCardProps> = ({
    children,
    style,
    intensity = 28,
    variant = 'default',
}) => {
    return (
        <View
            style={[
                styles.outerShell,
                variant === 'elevated' && styles.elevatedShadow,
                variant === 'accent' && styles.accentBorder,
                style,
            ]}
        >
            <BlurView intensity={intensity} tint="dark" style={styles.blurContainer}>
                <View
                    style={[
                        styles.innerOverlay,
                        variant === 'accent' && styles.accentOverlay,
                    ]}
                >
                    {children}
                </View>
            </BlurView>
        </View>
    );
};

const styles = StyleSheet.create({
    outerShell: {
        borderRadius: 22,
        overflow: 'hidden',
        borderWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.22)', // Top light reflection (Polymorphism)
        borderLeftColor: 'rgba(221, 208, 200, 0.14)',
        borderRightColor: 'rgba(13, 17, 20, 0.65)',
        borderBottomColor: 'rgba(13, 17, 20, 0.85)', // Bottom depth shadow
        backgroundColor: 'rgba(18, 32, 41, 0.45)', // Midnight Slate Glass
    },
    elevatedShadow: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.45,
        shadowRadius: 18,
        elevation: 10,
    },
    accentBorder: {
        borderTopColor: 'rgba(183, 131, 91, 0.45)',
        borderLeftColor: 'rgba(183, 131, 91, 0.25)',
    },
    blurContainer: {
        width: '100%',
    },
    innerOverlay: {
        padding: 18,
        backgroundColor: 'rgba(56, 75, 87, 0.14)', // Steel Slate tint
    },
    accentOverlay: {
        backgroundColor: 'rgba(183, 131, 91, 0.08)', // Warm Copper tint
    },
});