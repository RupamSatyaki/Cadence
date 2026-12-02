import React, { useMemo, useRef, useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrackerRoutine } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';

interface Props {
    trackerHistoryByDate: Record<string, TrackerRoutine>;
    getRoutineStats: (r: TrackerRoutine) => {
        points: number;
        percent: number;
        completedTasks: number;
        band: string;
    };
    todayKey: string;
    selectedDate: string;
    onSelectDate: (dateKey: string) => void;
}

interface DayCell {
    dateKey: string;
    percent: number;
    points: number;
    isFuture: boolean;
    isToday: boolean;
    monthLabel?: string;
}

const SHORT_MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const formatDateKey = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

export const AnnualHeatmapCard: React.FC<Props> = ({
    trackerHistoryByDate,
    getRoutineStats,
    todayKey,
    selectedDate,
    onSelectDate,
}) => {
    const scrollRef = useRef<ScrollView>(null);
    const [inspectedDay, setInspectedDay] = useState<DayCell | null>(null);

    // Build 53-week (371-day aligned) calendar matrix ending on the current Saturday
    const { weeks, activeDaysCount, targetMetCount, avgYearScore } = useMemo(() => {
        const [ty, tm, td] = todayKey.split('-').map(Number);
        const todayDate = new Date(ty, tm - 1, td);

        // Align grid end to Saturday of current week
        const dayOfWeek = todayDate.getDay(); // 0 = Sun, 6 = Sat
        const gridEnd = new Date(todayDate);
        gridEnd.setDate(todayDate.getDate() + (6 - dayOfWeek));

        // Go back 52 full weeks (53 columns total = 371 cells)
        const gridStart = new Date(gridEnd);
        gridStart.setDate(gridEnd.getDate() - 53 * 7 + 1);

        const weekColumns: DayCell[][] = [];
        let currentWeek: DayCell[] = [];
        let lastLabeledMonth = -1;

        let activeCount = 0;
        let targetCount = 0;
        let scoreSum = 0;

        for (let i = 0; i < 53 * 7; i++) {
            const cursor = new Date(gridStart);
            cursor.setDate(gridStart.getDate() + i);
            const key = formatDateKey(cursor);
            const isFuture = key > todayKey;

            const savedRoutine = !isFuture ? trackerHistoryByDate[key] : undefined;
            const stats = savedRoutine ? getRoutineStats(savedRoutine) : null;
            const pct = stats ? stats.percent : 0;
            const pts = stats ? stats.points : 0;

            if (!isFuture && pct > 0) {
                activeCount++;
                scoreSum += pct;
                if (pct >= 80) targetCount++;
            }

            // Label the column header when the 1st-7th of a new month falls in row 0 (Sunday)
            let monthLabel: string | undefined;
            if (cursor.getDay() === 0 && cursor.getMonth() !== lastLabeledMonth) {
                monthLabel = SHORT_MONTHS[cursor.getMonth()];
                lastLabeledMonth = cursor.getMonth();
            }

            currentWeek.push({
                dateKey: key,
                percent: pct,
                points: pts,
                isFuture,
                isToday: key === todayKey,
                monthLabel,
            });

            if (currentWeek.length === 7) {
                weekColumns.push(currentWeek);
                currentWeek = [];
            }
        }

        return {
            weeks: weekColumns,
            activeDaysCount: activeCount,
            targetMetCount: targetCount,
            avgYearScore: activeCount > 0 ? Math.round(scoreSum / activeCount) : 0,
        };
    }, [trackerHistoryByDate, getRoutineStats, todayKey]);

    const getCellColor = (cell: DayCell): string => {
        if (cell.isFuture) return 'transparent';
        if (cell.percent >= 80) return '#789E8A'; // Sage Green (Target Met)
        if (cell.percent >= 50) return PALETTE.copper; // Warm Copper (Moderate)
        if (cell.percent > 0) return 'rgba(217, 123, 114, 0.52)'; // Muted Terracotta (Low)
        return 'rgba(221, 208, 200, 0.07)'; // Unlogged
    };

    return (
        <GlassCard variant="elevated" style={styles.card}>
            {/* Header */}
            <View style={styles.headerRow}>
                <View>
                    <Text style={styles.eyebrow}>365-DAY CONSISTENCY MATRIX</Text>
                    <Text style={styles.title}>Annual Execution Heatmap</Text>
                </View>
                <View style={styles.summaryPill}>
                    <Text style={styles.summaryPillText}>{targetMetCount} target days</Text>
                </View>
            </View>

            {/* Top 3-Stat Strip */}
            <View style={styles.kpiRow}>
                <View style={styles.kpiCell}>
                    <Text style={styles.kpiLbl}>ACTIVE DAYS</Text>
                    <Text style={styles.kpiVal}>{activeDaysCount}</Text>
                </View>
                <View style={styles.kpiDivider} />
                <View style={styles.kpiCell}>
                    <Text style={styles.kpiLbl}>TARGET MET (≥80%)</Text>
                    <Text style={[styles.kpiVal, { color: '#789E8A' }]}>
                        {targetMetCount}
                    </Text>
                </View>
                <View style={styles.kpiDivider} />
                <View style={styles.kpiCell}>
                    <Text style={styles.kpiLbl}>ACTIVE AVG</Text>
                    <Text style={styles.kpiVal}>{avgYearScore}%</Text>
                </View>
            </View>

            {/* Scrollable 53-Week Grid */}
            <View style={styles.gridWrapper}>
                {/* Fixed Day-of-Week Axis Labels */}
                <View style={styles.dayAxis}>
                    <Text style={styles.monthSpacer}> </Text>
                    <Text style={styles.dayLabel}> </Text>
                    <Text style={styles.dayLabel}>Mon</Text>
                    <Text style={styles.dayLabel}> </Text>
                    <Text style={styles.dayLabel}>Wed</Text>
                    <Text style={styles.dayLabel}> </Text>
                    <Text style={styles.dayLabel}>Fri</Text>
                    <Text style={styles.dayLabel}> </Text>
                </View>

                <ScrollView
                    ref={scrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    onContentSizeChange={() =>
                        scrollRef.current?.scrollToEnd({ animated: false })
                    }
                    contentContainerStyle={styles.weeksScrollContent}
                >
                    {weeks.map((week, wIdx) => (
                        <View key={wIdx} style={styles.weekCol}>
                            <Text style={styles.monthHeader} numberOfLines={1}>
                                {week[0]?.monthLabel || ''}
                            </Text>

                            {week.map((cell) => {
                                const isSelected = cell.dateKey === selectedDate;
                                const isInspected = inspectedDay?.dateKey === cell.dateKey;

                                return (
                                    <TouchableOpacity
                                        key={cell.dateKey}
                                        disabled={cell.isFuture}
                                        activeOpacity={0.75}
                                        onPress={() => setInspectedDay(cell)}
                                        style={[
                                            styles.dayCell,
                                            { backgroundColor: getCellColor(cell) },
                                            cell.isFuture && styles.futureCell,
                                            (isSelected || isInspected) && styles.highlightedCell,
                                        ]}
                                    />
                                );
                            })}
                        </View>
                    ))}
                </ScrollView>
            </View>

            {/* Color Legend */}
            <View style={styles.legendRow}>
                <Text style={styles.legendText}>Less</Text>
                <View
                    style={[
                        styles.legendBox,
                        { backgroundColor: 'rgba(221, 208, 200, 0.07)' },
                    ]}
                />
                <View
                    style={[
                        styles.legendBox,
                        { backgroundColor: 'rgba(217, 123, 114, 0.52)' },
                    ]}
                />
                <View style={[styles.legendBox, { backgroundColor: PALETTE.copper }]} />
                <View style={[styles.legendBox, { backgroundColor: '#789E8A' }]} />
                <Text style={styles.legendText}>≥80%</Text>
            </View>

            {/* Interactive Cell Inspector Bar */}
            {inspectedDay && (
                <View style={styles.inspectorBar}>
                    <View>
                        <Text style={styles.inspectorDate}>
                            {inspectedDay.dateKey}
                            {inspectedDay.isToday ? ' (Today)' : ''}
                        </Text>
                        <Text style={styles.inspectorScore}>
                            {inspectedDay.percent > 0
                                ? `${inspectedDay.percent}% score • ${inspectedDay.points} pts`
                                : 'No entries logged'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => onSelectDate(inspectedDay.dateKey)}
                        style={styles.jumpBtn}
                    >
                        <Text style={styles.jumpBtnText}>Open Date</Text>
                        <Ionicons
                            name="arrow-forward"
                            size={13}
                            color={PALETTE.obsidian}
                        />
                    </TouchableOpacity>
                </View>
            )}
        </GlassCard>
    );
};

const styles = StyleSheet.create({
    card: { marginTop: 14, marginBottom: 14 },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    eyebrow: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 0.9,
    },
    title: {
        fontSize: 17,
        fontWeight: '800',
        color: PALETTE.softSand,
        marginTop: 2,
    },
    summaryPill: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 7,
        backgroundColor: 'rgba(120, 158, 138, 0.14)',
        borderWidth: 1,
        borderColor: 'rgba(120, 158, 138, 0.35)',
    },
    summaryPillText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#789E8A',
    },
    kpiRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0F1519',
        borderRadius: 12,
        paddingVertical: 9,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 14,
    },
    kpiCell: { flex: 1, alignItems: 'center' },
    kpiLbl: {
        fontSize: 8.5,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.7,
    },
    kpiVal: {
        fontSize: 15,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginTop: 2,
    },
    kpiDivider: {
        width: 1,
        height: 22,
        backgroundColor: 'rgba(221, 208, 200, 0.1)',
    },
    gridWrapper: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    dayAxis: {
        marginRight: 6,
        gap: 3,
    },
    monthSpacer: {
        height: 14,
        fontSize: 9,
    },
    dayLabel: {
        height: 11,
        lineHeight: 11,
        fontSize: 9,
        fontWeight: '600',
        color: PALETTE.warmTaupe,
    },
    weeksScrollContent: {
        gap: 3,
        paddingRight: 6,
    },
    weekCol: {
        gap: 3,
    },
    monthHeader: {
        height: 14,
        width: 24,
        fontSize: 9,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
    },
    dayCell: {
        width: 11,
        height: 11,
        borderRadius: 2.5,
    },
    futureCell: {
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.05)',
    },
    highlightedCell: {
        borderWidth: 1.5,
        borderColor: PALETTE.softSand,
    },
    legendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 5,
        marginTop: 10,
    },
    legendText: {
        fontSize: 10,
        color: PALETTE.warmTaupe,
        fontWeight: '600',
    },
    legendBox: {
        width: 10,
        height: 10,
        borderRadius: 2,
    },
    inspectorBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
        paddingTop: 10,
        paddingHorizontal: 12,
        paddingBottom: 10,
        borderRadius: 11,
        backgroundColor: '#0F1519',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.35)',
    },
    inspectorDate: {
        fontSize: 12.5,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
    },
    inspectorScore: {
        fontSize: 11.5,
        color: PALETTE.warmTaupe,
        marginTop: 1,
    },
    jumpBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: PALETTE.copper,
        paddingVertical: 6,
        paddingHorizontal: 11,
        borderRadius: 9,
    },
    jumpBtnText: {
        fontSize: 11.5,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
});