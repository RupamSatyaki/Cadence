import React, { useRef, useState } from 'react';
import {
    Animated,
    PanResponder,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
    children: React.ReactNode;
    onRemove: () => void;
}

const ACTION_WIDTH = 86;

export const SwipeableTrackerCard: React.FC<Props> = ({
    children,
    onRemove,
}) => {
    const translateX = useRef(new Animated.Value(0)).current;
    const isOpenRef = useRef(false);
    const [isSwipingOrOpen, setIsSwipingOrOpen] = useState(false);

    // Completely invisible when card is resting at 0 so nothing bleeds through GlassCard
    const actionOpacity = translateX.interpolate({
        inputRange: [-ACTION_WIDTH, -18, 0],
        outputRange: [1, 0.25, 0],
        extrapolate: 'clamp',
    });

    const actionScale = translateX.interpolate({
        inputRange: [-ACTION_WIDTH, -18, 0],
        outputRange: [1, 0.9, 0.85],
        extrapolate: 'clamp',
    });

    const snapTo = (toValue: number) => {
        const opening = toValue !== 0;
        isOpenRef.current = opening;
        if (opening) setIsSwipingOrOpen(true);

        Animated.spring(translateX, {
            toValue,
            useNativeDriver: true,
            bounciness: 4,
        }).start(() => {
            if (!opening) setIsSwipingOrOpen(false);
        });
    };

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gesture) =>
                Math.abs(gesture.dx) > 10 &&
                Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
            onPanResponderGrant: () => {
                setIsSwipingOrOpen(true);
            },
            onPanResponderMove: (_, gesture) => {
                const base = isOpenRef.current ? -ACTION_WIDTH : 0;
                const next = Math.max(-ACTION_WIDTH - 12, Math.min(0, base + gesture.dx));
                translateX.setValue(next);
            },
            onPanResponderRelease: (_, gesture) => {
                if (gesture.dx < -38 || (isOpenRef.current && gesture.dx < 20)) {
                    snapTo(-ACTION_WIDTH);
                } else {
                    snapTo(0);
                }
            },
            onPanResponderTerminate: () => {
                snapTo(isOpenRef.current ? -ACTION_WIDTH : 0);
            },
        })
    ).current;

    return (
        <View style={styles.wrapper}>
            {/* Hidden at rest (opacity 0), fades in ONLY during left swipe */}
            <Animated.View
                pointerEvents={isSwipingOrOpen ? 'auto' : 'none'}
                style={[
                    styles.rightActionBackdrop,
                    {
                        opacity: actionOpacity,
                        transform: [{ scale: actionScale }],
                    },
                ]}
            >
                <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                        snapTo(0);
                        onRemove();
                    }}
                    style={styles.removeActionBtn}
                >
                    <Ionicons name="trash-outline" size={18} color="#E08E85" />
                    <Text style={styles.removeActionText}>Leave</Text>
                </TouchableOpacity>
            </Animated.View>

            {/* Foreground GlassCard */}
            <Animated.View
                {...panResponder.panHandlers}
                style={{ transform: [{ translateX }] }}
            >
                {children}
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        position: 'relative',
        marginBottom: 14,
        borderRadius: 18,
        overflow: 'hidden',
    },
    rightActionBackdrop: {
        position: 'absolute',
        top: 2,
        bottom: 2,
        right: 0,
        width: ACTION_WIDTH,
        borderRadius: 18,
        backgroundColor: 'rgba(200, 109, 99, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(200, 109, 99, 0.4)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    removeActionBtn: {
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        gap: 4,
    },
    removeActionText: {
        fontSize: 11.5,
        fontWeight: '800',
        color: '#E08E85',
    },
});