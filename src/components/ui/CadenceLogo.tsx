import React from 'react';
import Svg, {
    Circle,
    Defs,
    LinearGradient,
    Path,
    Rect,
    Stop,
} from 'react-native-svg';

interface Props {
    size?: number;
    showBackground?: boolean;
}

export const CadenceLogo: React.FC<Props> = ({
    size = 36,
    showBackground = true,
}) => {
    return (
        <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
            <Defs>
                <LinearGradient id="bgGrad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor="#16242E" />
                    <Stop offset="1" stopColor="#0D1114" />
                </LinearGradient>
                <LinearGradient id="copperGrad" x1="24" y1="20" x2="96" y2="100" gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor="#D4A37C" />
                    <Stop offset="0.55" stopColor="#B7835B" />
                    <Stop offset="1" stopColor="#8F603D" />
                </LinearGradient>
            </Defs>

            {showBackground && (
                <>
                    <Rect
                        x="2"
                        y="2"
                        width="116"
                        height="116"
                        rx="30"
                        fill="url(#bgGrad)"
                        stroke="#DDD0C8"
                        strokeOpacity="0.16"
                        strokeWidth="2"
                    />
                    <Circle
                        cx="60"
                        cy="60"
                        r="44"
                        stroke="#DDD0C8"
                        strokeOpacity="0.07"
                        strokeWidth="1.5"
                    />
                </>
            )}

            {/* Open Cadence Momentum Arc ("C") */}
            <Path
                d="M 85 37 A 34 34 0 1 0 85 83"
                stroke="url(#copperGrad)"
                strokeWidth="10"
                strokeLinecap="round"
            />

            {/* Precision Execution Pulse / Check-Wave */}
            <Path
                d="M 45 62 L 56 73 L 82 46"
                stroke="#DDD0C8"
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Active Streak Node */}
            <Circle cx="92" cy="60" r="5.5" fill="#B7835B" />
        </Svg>
    );
};