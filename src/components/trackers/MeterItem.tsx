import React, { useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';
import { ProgressBar } from '../ui/ProgressBar';

interface Props {
    task: TrackerTask;
    onAddValue: (id: string, amount: number) => void;
    onSetExactValue: (id: string, exactVal: number) => void;
    onResetTask: (id: string) => void;
}

export const MeterItem: React.FC<Props> = ({
    task,
    onAddValue,
    onSetExactValue,
    onResetTask,
}) => {
    const [customInput, setCustomInput] = useState('');

    const isCompleted = task.current >= task.target;
    const rawPercent = Math.round((task.current / task.target) * 100);
    // Points max target tak cap rahenge taaki overall 100-pt scale accurate rahe
    const cappedUnits = Math.min(task.current, task.target);
    const earnedPoints = Math.round(cappedUnits * task.pointsPerUnit);
    const steps = task.stepOptions || [1, 5];

    const handleManualSubmit = () => {
        const parsed = parseFloat(customInput);
        if (!isNaN(parsed) && parsed >= 0) {
            onSetExactValue(task.id, Number(parsed.toFixed(2)));
            setCustomInput('');
        }
    };

    return (
        <GlassCard style={styles.card}>
            <View style={styles.topRow}>
                <View style={styles.info}>
                    <Text style={styles.title}>{task.title}</Text>
                    {task.note && <Text style={styles.note}>{task.note}</Text>}
                </View>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>+{earnedPoints} pts</Text>
                </View>
            </View>

            {/* Current vs Target Display (4 / 3.5 L bhi dikhayega) */}
            <View style={styles.meterDisplay}>
                <Text style={styles.currentVal}>
                    {Number(task.current.toFixed(2))}{' '}
                    <Text style={styles.targetVal}>
                        / {task.target} {task.unit} ({rawPercent}%)
                    </Text>
                </Text>
                {task.current > 0 && (
                    <TouchableOpacity onPress={() => onResetTask(task.id)}>
                        <Text style={styles.clearText}>Clear</Text>
                    </TouchableOpacity>
                )}
            </View>

            <ProgressBar
                progress={Math.min(rawPercent, 100)}
                height={7}
                color={isCompleted ? '#789E8A' : PALETTE.copper}
            />

            {/* Quick Step Buttons (Ab target ke baad bhi disabled nahi honge) */}
            <View style={styles.stepsRow}>
                {steps.map((stepVal) => (
                    <TouchableOpacity
                        key={stepVal}
                        activeOpacity={0.8}
                        onPress={() => onAddValue(task.id, stepVal)}
                        style={styles.stepBtn}
                    >
                        <Text style={styles.stepBtnText}>
                            +{stepVal} {task.unit}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Direct Manual Value Input Row */}
            <View style={styles.manualRow}>
                <TextInput
                    value={customInput}
                    onChangeText={setCustomInput}
                    keyboardType="decimal-pad"
                    placeholder={`Exact ${task.unit || 'value'} likhein (e.g. 4)`}
                    placeholderTextColor={PALETTE.warmTaupe}
                    onSubmitEditing={handleManualSubmit}
                    style={styles.manualInput}
                />
                <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleManualSubmit}
                    style={styles.manualSetBtn}
                >
                    <Text style={styles.manualSetText}>Set</Text>
                </TouchableOpacity>
            </View>
        </GlassCard>
    );
};

const styles = StyleSheet.create({
    card: { marginBottom: 14 },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    info: { flex: 1, paddingRight: 10 },
    title: { fontSize: 16, fontWeight: '700', color: PALETTE.softSand },
    note: { fontSize: 12, color: PALETTE.warmTaupe, marginTop: 2 },
    badge: {
        backgroundColor: 'rgba(183, 131, 91, 0.16)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.35)',
    },
    badgeText: { color: PALETTE.copper, fontSize: 12, fontWeight: '700' },
    meterDisplay: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 8,
    },
    currentVal: { fontSize: 20, fontWeight: '800', color: PALETTE.softSand },
    targetVal: { fontSize: 13, fontWeight: '500', color: PALETTE.warmTaupe },
    clearText: {
        fontSize: 12,
        color: PALETTE.warmTaupe,
        textDecorationLine: 'underline',
    },
    stepsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 14,
    },
    stepBtn: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(56, 75, 87, 0.45)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.2)',
    },
    stepBtnText: { fontSize: 12, fontWeight: '700', color: PALETTE.softSand },
    manualRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 12,
    },
    manualInput: {
        flex: 1,
        backgroundColor: 'rgba(13, 17, 20, 0.55)',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 9,
        color: PALETTE.softSand,
        fontSize: 13,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    manualSetBtn: {
        backgroundColor: PALETTE.copper,
        borderRadius: 12,
        paddingHorizontal: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    manualSetText: {
        fontSize: 13,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
});