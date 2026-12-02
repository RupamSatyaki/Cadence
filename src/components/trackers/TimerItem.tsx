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
    onAddStep: (id: string, step: number) => void;
    onSetExactValue: (id: string, exactVal: number) => void;
}

export const TimerItem: React.FC<Props> = ({
    task,
    onAddStep,
    onSetExactValue,
}) => {
    const [customMins, setCustomMins] = useState('');

    const isCompleted = task.current >= task.target;
    const rawPercent = Math.round((task.current / task.target) * 100);
    const cappedUnits = Math.min(task.current, task.target);
    const earnedPoints = Math.round(cappedUnits * task.pointsPerUnit);

    const handleManualSubmit = () => {
        const parsed = parseFloat(customMins);
        if (!isNaN(parsed) && parsed >= 0) {
            onSetExactValue(task.id, Number(parsed.toFixed(2)));
            setCustomMins('');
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

            <View style={styles.meterDisplay}>
                <Text style={styles.currentVal}>
                    {task.current}{' '}
                    <Text style={styles.targetVal}>
                        / {task.target} {task.unit || 'mins'} ({rawPercent}%)
                    </Text>
                </Text>
            </View>

            <ProgressBar
                progress={Math.min(rawPercent, 100)}
                height={7}
                color={isCompleted ? '#789E8A' : PALETTE.copper}
            />

            {/* Quick Time Add Buttons (+5, +15, +30 mins — No Target Lock) */}
            <View style={styles.stepsRow}>
                {[5, 15, 30].map((mins) => (
                    <TouchableOpacity
                        key={mins}
                        activeOpacity={0.8}
                        onPress={() => onAddStep(task.id, mins)}
                        style={styles.stepBtn}
                    >
                        <Text style={styles.stepBtnText}>+{mins} mins</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Direct Manual Time Input */}
            <View style={styles.manualRow}>
                <TextInput
                    value={customMins}
                    onChangeText={setCustomMins}
                    keyboardType="decimal-pad"
                    placeholder={`Exact ${task.unit || 'mins'} likhein (e.g. 120)`}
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
    meterDisplay: { marginBottom: 8 },
    currentVal: { fontSize: 20, fontWeight: '800', color: PALETTE.softSand },
    targetVal: { fontSize: 13, fontWeight: '500', color: PALETTE.warmTaupe },
    stepsRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
    stepBtn: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(56, 75, 87, 0.45)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.2)',
    },
    stepBtnText: { fontSize: 12, fontWeight: '700', color: PALETTE.softSand },
    manualRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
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
    manualSetText: { fontSize: 13, fontWeight: '800', color: PALETTE.obsidian },
});