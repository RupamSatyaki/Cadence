import React, { useMemo, useState } from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PALETTE } from '../../constants/theme';
import { TrackerRoutine } from '../../types/tracker';

interface CalendarModalProps {
    visible: boolean;
    onClose: () => void;
    trackerTitle: string;
    todayKey: string;
    selectedDate: string; // "YYYY-MM-DD"
    onSelectDate: (dateStr: string) => void;
    trackerHistoryByDate: Record<string, TrackerRoutine>;
    getRoutineStats: (routine: TrackerRoutine) => {
        points: number;
        percent: number;
        completedTasks: number;
        band: string;
    };
}

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const CalendarModal: React.FC<CalendarModalProps> = ({
    visible,
    onClose,
    trackerTitle,
    todayKey,
    selectedDate,
    onSelectDate,
    trackerHistoryByDate,
    getRoutineStats,
}) => {
    const [todayYear, todayMonthNum] = todayKey.split('-').map(Number);
    const initialParts = selectedDate.split('-').map(Number);

    const [viewYear, setViewYear] = useState(initialParts[0] || todayYear);
    const [viewMonth, setViewMonth] = useState((initialParts[1] || todayMonthNum) - 1);

    const isAtCurrentOrFutureMonth =
        viewYear > todayYear || (viewYear === todayYear && viewMonth >= todayMonthNum - 1);

    const formatDateKey = (y: number, mZeroIdx: number, d: number) => {
        const mm = String(mZeroIdx + 1).padStart(2, '0');
        const dd = String(d).padStart(2, '0');
        return `${y}-${mm}-${dd}`;
    };

    const changeMonth = (delta: number) => {
        if (delta > 0 && isAtCurrentOrFutureMonth) return;

        let nextMonth = viewMonth + delta;
        let nextYear = viewYear;
        if (nextMonth < 0) {
            nextMonth = 11;
            nextYear -= 1;
        } else if (nextMonth > 11) {
            nextMonth = 0;
            nextYear += 1;
        }
        setViewMonth(nextMonth);
        setViewYear(nextYear);
    };

    const jumpToToday = () => {
        setViewYear(todayYear);
        setViewMonth(todayMonthNum - 1);
        onSelectDate(todayKey);
    };

    const calendarCells = useMemo(() => {
        const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

        const cells: Array<{ day: number | null; dateKey: string | null }> = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
            cells.push({ day: null, dateKey: null });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({ day: d, dateKey: formatDateKey(viewYear, viewMonth, d) });
        }
        return cells;
    }, [viewYear, viewMonth]);

    const getDayTrackerStatus = (dateKey: string) => {
        const routine = trackerHistoryByDate[dateKey];
        if (!routine) return null;

        const hasActivity = routine.tasks.some(
            (t) =>
                t.current > 0 ||
                !!t.selectedOptionId ||
                !!(t.userText && t.userText.trim().length > 0)
        );
        if (!hasActivity) return null;

        const stats = getRoutineStats(routine);
        let color = '#C86D63';
        if (stats.percent >= 80) color = '#789E8A';
        else if (stats.percent >= 50) color = PALETTE.copper;

        return { ...stats, color, totalTasks: routine.tasks.length };
    };

    const selectedDayInfo = getDayTrackerStatus(selectedDate);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={styles.glassOuterShell} onPress={() => { }}>
                    <View style={styles.modalOrbCopper} />
                    <View style={styles.modalOrbSlate} />

                    <BlurView intensity={65} tint="dark" style={styles.blurLayer}>
                        <LinearGradient
                            colors={[
                                'rgba(56, 75, 87, 0.34)',
                                'rgba(18, 32, 41, 0.72)',
                                'rgba(13, 17, 20, 0.88)',
                            ]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.gradientInner}
                        >
                            <View style={styles.topGlassRim} />

                            {/* Tracker Context Badge + Today Quick Jump */}
                            <View style={styles.contextHeader}>
                                <View style={styles.trackerTagPill}>
                                    <Ionicons name="layers-outline" size={13} color={PALETTE.copper} />
                                    <Text style={styles.trackerTagText} numberOfLines={1}>
                                        {trackerTitle}
                                    </Text>
                                </View>

                                {selectedDate !== todayKey && (
                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        onPress={jumpToToday}
                                        style={styles.todayJumpBtn}
                                    >
                                        <View style={styles.todayPulseDot} />
                                        <Text style={styles.todayJumpText}>Today</Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* Month & Year Navigation (Future Month Arrow Disabled) */}
                            <View style={styles.headerRow}>
                                <TouchableOpacity
                                    activeOpacity={0.75}
                                    onPress={() => changeMonth(-1)}
                                    style={styles.glassArrowBtn}
                                >
                                    <Ionicons name="chevron-back" size={18} color={PALETTE.softSand} />
                                </TouchableOpacity>

                                <View style={styles.monthTitleWrap}>
                                    <Text style={styles.monthText}>
                                        {MONTHS[viewMonth]} {viewYear}
                                    </Text>
                                    <Text style={styles.subHint}>Past & current dates enabled</Text>
                                </View>

                                <TouchableOpacity
                                    activeOpacity={0.75}
                                    disabled={isAtCurrentOrFutureMonth}
                                    onPress={() => changeMonth(1)}
                                    style={[
                                        styles.glassArrowBtn,
                                        isAtCurrentOrFutureMonth && styles.glassArrowDisabled,
                                    ]}
                                >
                                    <Ionicons
                                        name="chevron-forward"
                                        size={18}
                                        color={
                                            isAtCurrentOrFutureMonth
                                                ? 'rgba(158, 147, 142, 0.3)'
                                                : PALETTE.softSand
                                        }
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* Legend Bar */}
                            <View style={styles.legendGlassBar}>
                                <View style={styles.legendItem}>
                                    <View style={[styles.dot, { backgroundColor: '#789E8A' }]} />
                                    <Text style={styles.legendText}>≥80%</Text>
                                </View>
                                <View style={styles.legendItem}>
                                    <View style={[styles.dot, { backgroundColor: PALETTE.copper }]} />
                                    <Text style={styles.legendText}>50–79%</Text>
                                </View>
                                <View style={styles.legendItem}>
                                    <View style={[styles.dot, { backgroundColor: '#C86D63' }]} />
                                    <Text style={styles.legendText}>&lt;50%</Text>
                                </View>
                                <View style={styles.legendItem}>
                                    <View style={styles.todayLegendRing} />
                                    <Text style={styles.legendText}>Today</Text>
                                </View>
                            </View>

                            {/* Weekday Headers */}
                            <View style={styles.weekRow}>
                                {WEEKDAYS.map((w, idx) => (
                                    <Text key={idx} style={styles.weekLabel}>
                                        {w}
                                    </Text>
                                ))}
                            </View>

                            {/* Dates Grid (Future Dates Strictly Disabled) */}
                            <View style={styles.daysGrid}>
                                {calendarCells.map((cell, index) => {
                                    if (!cell.day || !cell.dateKey) {
                                        return <View key={`empty-${index}`} style={styles.dayCellSlot} />;
                                    }

                                    const isFuture = cell.dateKey > todayKey;
                                    const isToday = cell.dateKey === todayKey;
                                    const isSelected = cell.dateKey === selectedDate;
                                    const dayStatus = !isFuture ? getDayTrackerStatus(cell.dateKey) : null;

                                    return (
                                        <View key={cell.dateKey} style={styles.dayCellSlot}>
                                            <TouchableOpacity
                                                activeOpacity={0.8}
                                                disabled={isFuture}
                                                onPress={() => onSelectDate(cell.dateKey!)}
                                                style={[
                                                    styles.dayCellGlass,
                                                    dayStatus && {
                                                        backgroundColor: `${dayStatus.color}28`,
                                                        borderColor: `${dayStatus.color}99`,
                                                    },
                                                    isToday && !isSelected && styles.todayRingCell,
                                                    isSelected && styles.dayCellSelected,
                                                    isFuture && styles.dayCellDisabled,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.dayNum,
                                                        isToday && !isSelected && styles.todayNumText,
                                                        isSelected && styles.dayNumSelected,
                                                        isFuture && styles.dayNumDisabled,
                                                    ]}
                                                >
                                                    {cell.day}
                                                </Text>

                                                <View style={styles.dotsRow}>
                                                    {isToday && (
                                                        <View
                                                            style={[
                                                                styles.todayIndicatorDot,
                                                                isSelected && { backgroundColor: PALETTE.obsidian },
                                                            ]}
                                                        />
                                                    )}
                                                    {dayStatus && (
                                                        <View
                                                            style={[
                                                                styles.bandIndicatorDot,
                                                                {
                                                                    backgroundColor: isSelected
                                                                        ? PALETTE.obsidian
                                                                        : dayStatus.color,
                                                                },
                                                            ]}
                                                        />
                                                    )}
                                                </View>
                                            </TouchableOpacity>
                                        </View>
                                    );
                                })}
                            </View>

                            {/* Selected Date Preview Card */}
                            <View style={styles.previewGlassCard}>
                                <View style={styles.previewTop}>
                                    <View>
                                        <View style={styles.previewDateTitleRow}>
                                            <Text style={styles.previewDateLabel}>
                                                {selectedDate === todayKey ? 'CURRENT DATE' : 'SELECTED DATE'}
                                            </Text>
                                            {selectedDate === todayKey && (
                                                <View style={styles.todayTinyBadge}>
                                                    <Text style={styles.todayTinyBadgeText}>TODAY</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={styles.previewDateVal}>{selectedDate}</Text>
                                    </View>

                                    <View
                                        style={[
                                            styles.previewScorePill,
                                            selectedDayInfo && {
                                                borderColor: `${selectedDayInfo.color}88`,
                                                backgroundColor: `${selectedDayInfo.color}22`,
                                            },
                                        ]}
                                    >
                                        <Text style={styles.previewScoreText}>
                                            {selectedDayInfo
                                                ? `${selectedDayInfo.percent}% • ${selectedDayInfo.points} pts`
                                                : '0% • Not Logged'}
                                        </Text>
                                    </View>
                                </View>

                                {selectedDayInfo && (
                                    <Text style={styles.previewMilestoneSub}>
                                        {selectedDayInfo.completedTasks} of {selectedDayInfo.totalTasks}{' '}
                                        milestones completed ({selectedDayInfo.band})
                                    </Text>
                                )}

                                <TouchableOpacity
                                    activeOpacity={0.85}
                                    onPress={onClose}
                                    style={styles.openDateBtn}
                                >
                                    <Ionicons name="create-outline" size={17} color={PALETTE.obsidian} />
                                    <Text style={styles.openDateBtnText}>
                                        Inspect & Edit {selectedDate === todayKey ? 'Today' : selectedDate}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </LinearGradient>
                    </BlurView>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(5, 8, 10, 0.78)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    glassOuterShell: {
        width: '100%',
        maxWidth: 395,
        borderRadius: 28,
        overflow: 'hidden',
        borderWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.35)',
        borderLeftColor: 'rgba(221, 208, 200, 0.2)',
        borderRightColor: 'rgba(13, 17, 20, 0.8)',
        borderBottomColor: 'rgba(13, 17, 20, 0.9)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.6,
        shadowRadius: 28,
        elevation: 18,
    },
    modalOrbCopper: {
        position: 'absolute',
        top: -40,
        right: -30,
        width: 170,
        height: 170,
        borderRadius: 85,
        backgroundColor: 'rgba(183, 131, 91, 0.25)',
    },
    modalOrbSlate: {
        position: 'absolute',
        bottom: -30,
        left: -30,
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: 'rgba(56, 75, 87, 0.35)',
    },
    blurLayer: { width: '100%' },
    gradientInner: { padding: 18 },
    topGlassRim: {
        position: 'absolute',
        top: 0,
        left: 24,
        right: 24,
        height: 1,
        backgroundColor: 'rgba(221, 208, 200, 0.45)',
    },
    contextHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    trackerTagPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        maxWidth: '72%',
        paddingVertical: 5,
        paddingHorizontal: 11,
        borderRadius: 14,
        backgroundColor: 'rgba(13, 17, 20, 0.52)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    trackerTagText: { fontSize: 11.5, fontWeight: '700', color: PALETTE.softSand },
    todayJumpBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 14,
        backgroundColor: 'rgba(183, 131, 91, 0.2)',
        borderWidth: 1,
        borderColor: PALETTE.copper,
    },
    todayPulseDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: PALETTE.copper,
    },
    todayJumpText: { fontSize: 11, fontWeight: '800', color: PALETTE.copper },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    glassArrowBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(221, 208, 200, 0.08)',
        borderWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.24)',
        borderColor: 'rgba(221, 208, 200, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    glassArrowDisabled: {
        opacity: 0.35,
    },
    monthTitleWrap: { alignItems: 'center' },
    monthText: {
        fontSize: 18,
        fontWeight: '800',
        color: PALETTE.softSand,
        letterSpacing: -0.3,
    },
    subHint: { fontSize: 11, color: PALETTE.warmTaupe, marginTop: 2 },
    legendGlassBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 8,
        marginBottom: 10,
        borderRadius: 14,
        backgroundColor: 'rgba(13, 17, 20, 0.45)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.08)',
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    dot: { width: 7, height: 7, borderRadius: 3.5 },
    todayLegendRing: {
        width: 9,
        height: 9,
        borderRadius: 4.5,
        borderWidth: 1.5,
        borderColor: PALETTE.copper,
    },
    legendText: { fontSize: 10.5, color: PALETTE.warmTaupe, fontWeight: '600' },
    weekRow: { flexDirection: 'row', marginBottom: 6 },
    weekLabel: {
        width: '14.28%',
        textAlign: 'center',
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.6,
    },
    daysGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
    dayCellSlot: { width: '14.28%', aspectRatio: 1, padding: 2.5 },
    dayCellGlass: {
        flex: 1,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(221, 208, 200, 0.04)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.08)',
    },
    dayCellDisabled: {
        opacity: 0.25,
        backgroundColor: 'transparent',
        borderColor: 'rgba(221, 208, 200, 0.03)',
    },
    todayRingCell: {
        borderWidth: 1.6,
        borderColor: PALETTE.copper,
        backgroundColor: 'rgba(183, 131, 91, 0.14)',
    },
    dayCellSelected: {
        backgroundColor: PALETTE.softSand,
        borderColor: PALETTE.softSand,
        borderWidth: 1.5,
        shadowColor: PALETTE.softSand,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        elevation: 6,
    },
    dayNum: { fontSize: 13, fontWeight: '700', color: PALETTE.softSand },
    dayNumDisabled: { color: PALETTE.warmTaupe },
    todayNumText: { color: PALETTE.copper, fontWeight: '900' },
    dayNumSelected: { color: PALETTE.obsidian, fontWeight: '900' },
    dotsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        marginTop: 2,
        height: 5,
    },
    todayIndicatorDot: {
        width: 4.5,
        height: 4.5,
        borderRadius: 2.25,
        backgroundColor: PALETTE.copper,
    },
    bandIndicatorDot: { width: 4.5, height: 4.5, borderRadius: 2.25 },
    previewGlassCard: {
        backgroundColor: 'rgba(13, 17, 20, 0.56)',
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.18)',
        borderColor: 'rgba(221, 208, 200, 0.1)',
    },
    previewTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    previewDateTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    previewDateLabel: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 1,
    },
    todayTinyBadge: {
        paddingHorizontal: 6,
        paddingVertical: 1.5,
        borderRadius: 6,
        backgroundColor: 'rgba(183, 131, 91, 0.25)',
    },
    todayTinyBadgeText: { fontSize: 8.5, fontWeight: '900', color: PALETTE.copper },
    previewDateVal: {
        fontSize: 16,
        fontWeight: '800',
        color: PALETTE.softSand,
        marginTop: 2,
    },
    previewScorePill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 11,
        backgroundColor: 'rgba(56, 75, 87, 0.42)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    previewScoreText: { fontSize: 11, fontWeight: '700', color: PALETTE.softSand },
    previewMilestoneSub: { fontSize: 11.5, color: PALETTE.warmTaupe, marginBottom: 10 },
    openDateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: PALETTE.copper,
        paddingVertical: 11,
        borderRadius: 13,
        marginTop: 2,
    },
    openDateBtnText: { fontSize: 13, fontWeight: '800', color: PALETTE.obsidian },
});