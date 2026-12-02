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
    onIncrement: (id: string) => void;
    onDecrement: (id: string) => void;
    onSetExactValue: (id: string, exactVal: number) => void;
}

export const CounterItem: React.FC<Props> = ({
    task,
    onIncrement,
    onDecrement,
    onSetExactValue,
}) => {
    const [customInput, setCustomInput] = useState('');

    const isCompleted = task.current >= task.target;
    const rawPercent = Math.round((task.current / task.target) * 100);
    const cappedUnits = Math.min(task.current, task.target);
    const earnedPoints = Math.round(cappedUnits * task.pointsPerUnit);

    const handleManualSubmit = () => {
        const parsed = parseInt(customInput, 10);
        if (!isNaN(parsed) && parsed >= 0) {
            onSetExactValue(task.id, parsed);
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

            <View style={styles.meterDisplay}>
                <Text style={styles.currentVal}>
                    {task.current}{' '}
                    <Text style={styles.targetVal}>
                        / {task.target} {task.unit || 'sets'} ({rawPercent}%)
                    </Text>
                </Text>
            </View>

            <ProgressBar
                progress={Math.min(rawPercent, 100)}
                height={7}
                color={isCompleted ? '#789E8A' : PALETTE.copper}
            />

            {/* Quick − / +1 Controls (Target ke baad bhi +1 kaam karega) */}
            <View style={styles.actionsRow}>
                <TouchableOpacity
                    disabled={task.current <= 0}
                    onPress={() => onDecrement(task.id)}
                    style={[styles.circleBtn, task.current <= 0 && styles.btnDisabled]}
                >
                    <Text style={styles.circleBtnText}>−</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => onIncrement(task.id)}
                    style={[styles.plusBtn, isCompleted && styles.plusBtnBonus]}
                >
                    <Text style={styles.plusBtnText}>
                        +1 {task.unit === 'sets' ? 'Set' : 'Add'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Direct Manual Input */}
            <View style={styles.manualRow}>
                <TextInput
                    value={customInput}
                    onChangeText={setCustomInput}
                    keyboardType="number-pad"
                    placeholder={`Exact ${task.unit || 'count'} likhein (e.g. 5)`}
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
    actionsRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
        marginTop: 14,
    },
    circleBtn: {
        width: 40,
        height: 36,
        borderRadius: 12,
        backgroundColor: 'rgba(13, 17, 20, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.18)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    circleBtnText: { fontSize: 18, fontWeight: '700', color: PALETTE.softSand },
    plusBtn: {
        paddingHorizontal: 16,
        height: 36,
        borderRadius: 12,
        backgroundColor: 'rgba(56, 75, 87, 0.5)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.22)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    plusBtnBonus: {
        borderColor: '#789E8A',
    },
    plusBtnText: { fontSize: 13, fontWeight: '700', color: PALETTE.softSand },
    btnDisabled: { opacity: 0.4 },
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