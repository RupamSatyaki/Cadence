import React, { useMemo } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';

interface Props {
    task: TrackerTask;
    onUpdateScreenMetric: (taskId: string, metricId: string, deltaMinutes: number) => void;
    onUpdatePrimaryApp: (taskId: string, appName: string) => void;
}

const formatMinsToHrs = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
};

export const ScreenAuditItem: React.FC<Props> = ({
    task,
    onUpdateScreenMetric,
    onUpdatePrimaryApp,
}) => {
    const metrics = task.subMetrics || [];

    const totals = useMemo(() => {
        let totalMins = 0;
        let productiveMins = 0;
        metrics.forEach((m) => {
            totalMins += m.minutes;
            if (m.productive) productiveMins += m.minutes;
        });
        const leisureMins = totalMins - productiveMins;
        const isLogged = totalMins > 0;
        const earnedPts = isLogged ? (leisureMins <= 150 ? task.pointsPerUnit : 2) : 0;
        return { totalMins, productiveMins, leisureMins, earnedPts };
    }, [metrics, task.pointsPerUnit]);

    return (
        <GlassCard style={styles.card}>
            <View style={styles.headerRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.title}>{task.title}</Text>
                    {task.note && <Text style={styles.note}>{task.note}</Text>}
                </View>
                <View style={styles.pointsTag}>
                    <Text style={styles.pointsTagText}>+{totals.earnedPts} pts</Text>
                </View>
            </View>

            {/* Summary Strip */}
            <View style={styles.summaryStrip}>
                <View style={styles.summaryCell}>
                    <Text style={styles.summaryLbl}>TOTAL SCREEN</Text>
                    <Text style={styles.summaryVal}>{formatMinsToHrs(totals.totalMins)}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.summaryCell}>
                    <Text style={styles.summaryLbl}>PRODUCTIVE</Text>
                    <Text style={[styles.summaryVal, { color: '#789E8A' }]}>
                        {formatMinsToHrs(totals.productiveMins)}
                    </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.summaryCell}>
                    <Text style={styles.summaryLbl}>LEISURE</Text>
                    <Text style={[styles.summaryVal, { color: PALETTE.copper }]}>
                        {formatMinsToHrs(totals.leisureMins)}
                    </Text>
                </View>
            </View>

            {/* Sub-Metric Steppers */}
            {metrics.map((m) => (
                <View key={m.id} style={styles.metricRow}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.metricLabel}>{m.label}</Text>
                        <Text style={styles.metricSub}>{formatMinsToHrs(m.minutes)}</Text>
                    </View>

                    <View style={styles.stepperGroup}>
                        <TouchableOpacity
                            onPress={() => onUpdateScreenMetric(task.id, m.id, -30)}
                            style={styles.stepBtn}
                        >
                            <Ionicons name="remove" size={15} color={PALETTE.softSand} />
                        </TouchableOpacity>
                        <Text style={styles.stepVal}>{m.minutes}m</Text>
                        <TouchableOpacity
                            onPress={() => onUpdateScreenMetric(task.id, m.id, 30)}
                            style={[styles.stepBtn, styles.stepBtnPlus]}
                        >
                            <Ionicons name="add" size={15} color={PALETTE.obsidian} />
                        </TouchableOpacity>
                    </View>
                </View>
            ))}

            {/* Primary Focus App Input */}
            <Text style={styles.appInputLabel}>PRIMARY FOCUS APP / PLATFORM</Text>
            <TextInput
                value={task.primaryFocusApp || ''}
                onChangeText={(txt) => onUpdatePrimaryApp(task.id, txt)}
                placeholder="e.g. VS Code, Tech Docs, Terminal..."
                placeholderTextColor={PALETTE.warmTaupe}
                style={styles.appInput}
            />
        </GlassCard>
    );
};

const styles = StyleSheet.create({
    card: { marginBottom: 14 },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    title: { fontSize: 16, fontWeight: '700', color: PALETTE.softSand },
    note: { fontSize: 12, color: PALETTE.warmTaupe, marginTop: 2 },
    pointsTag: {
        backgroundColor: 'rgba(183, 131, 91, 0.14)',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.35)',
    },
    pointsTagText: { color: PALETTE.copper, fontSize: 12, fontWeight: '700' },
    summaryStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0F1519',
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 12,
    },
    summaryCell: { flex: 1, alignItems: 'center' },
    summaryLbl: {
        fontSize: 9,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.7,
    },
    summaryVal: {
        fontSize: 13.5,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginTop: 2,
    },
    divider: {
        width: 1,
        height: 24,
        backgroundColor: 'rgba(221, 208, 200, 0.1)',
    },
    metricRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(221, 208, 200, 0.07)',
    },
    metricLabel: { fontSize: 13.5, fontWeight: '700', color: PALETTE.softSand },
    metricSub: { fontSize: 11, color: PALETTE.warmTaupe },
    stepperGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    stepBtn: {
        width: 30,
        height: 30,
        borderRadius: 8,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepBtnPlus: {
        backgroundColor: PALETTE.copper,
        borderColor: PALETTE.copper,
    },
    stepVal: {
        width: 44,
        textAlign: 'center',
        fontSize: 12.5,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
    },
    appInputLabel: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
        marginTop: 12,
        marginBottom: 6,
    },
    appInput: {
        backgroundColor: '#0B0F12',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 9,
        fontSize: 13.5,
        color: PALETTE.softSand,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
});