import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface ProgressBarProps {
    progress: number; // 0 se 100 tak
    height?: number;
    color?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
    progress,
    height = 8,
    color = '#0095F6',
}) => {
    const animatedWidth = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const clamped = Math.min(Math.max(progress, 0), 100);
        Animated.timing(animatedWidth, {
            toValue: clamped,
            duration: 350,
            useNativeDriver: false,
        }).start();
    }, [progress]);

    const widthInterpolated = animatedWidth.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
    });

    return (
        <View style={[styles.track, { height, borderRadius: height / 2 }]}>
            <Animated.View
                style={[
                    styles.fill,
                    {
                        width: widthInterpolated,
                        backgroundColor: progress >= 100 ? '#10B981' : color,
                        borderRadius: height / 2,
                    },
                ]}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    track: {
        width: '100%',
        backgroundColor: '#262626',
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
    },
});