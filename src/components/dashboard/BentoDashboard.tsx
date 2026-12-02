import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, {
    Circle,
    Defs,
    LinearGradient as SvgGradient,
    Path,
    Rect,
    Stop,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import {
    DashboardConfig,
    DashboardWidgetType,
    TrackerRoutine,
    TrackerTask,
} from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';

interface Props {
    routine: TrackerRoutine;
    tasks: TrackerTask[];
    earnedPoints: number;
    completionPercent: number;
    completedCount: number;
    realSevenDayTrend: number[];   // Real 7-day percentages from historyByTracker
    realSevenDayLabels: string[];  // Real 7-day labels (e.g. ["Thu", "Fri", ..., "Today"])
    getTaskPoints: (task: TrackerTask) => number;
    onPressUpdate: () => void;
}

const DEFAULT_CONFIG: DashboardConfig = {
    layoutOrder: ['kpi_grid', 'area_overview', 'donut_ring', 'weekly_bars', 'milestone_list'],
    primaryMetricLabel: 'Daily Momentum',
    secondaryMetricLabel: 'Consistency',
    weeklyTrend: [0, 0, 0, 0, 0, 0, 0],
    weeklyLabels: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'Today'],
    ringCenterLabel: 'SCORE',
};

export const BentoDashboard: React.FC<Props> = ({
    routine,
    tasks,
    earnedPoints,
    completionPercent,
    completedCount,
    realSevenDayTrend,
    realSevenDayLabels,
    getTaskPoints,
    onPressUpdate,
}) => {
    const config = routine.dashboardConfig || DEFAULT_CONFIG;

    // Real 7-day data (fallback to zero array if empty)
    const liveTrend =
        realSevenDayTrend.length === 7 ? realSevenDayTrend : [0, 0, 0, 0, 0, 0, completionPercent];
    const liveLabels =
        realSevenDayLabels.length === 7 ? realSevenDayLabels : config.weeklyLabels;

    // 7-day real average nikalna
    const sevenDayAvg = Math.round(
        liveTrend.reduce((sum, val) => sum + val, 0) / liveTrend.length
    );

    // Section-wise aggregation Donut & Bar charts ke liye
    const sectionStats = React.useMemo(() => {
        const map: Record<string, { earned: number; max: number }> = {};
        routine.tasks.forEach((t) => {
            const sec = t.section || 'General';
            if (!map[sec]) map[sec] = { earned: 0, max: 0 };
            map[sec].earned += getTaskPoints(t);
            map[sec].max +=
                t.type === 'choice'
                    ? Math.max(...(t.options?.map((o) => o.points) || [0]))
                    : t.target * t.pointsPerUnit;
        });
        return Object.entries(map).map(([name, val]) => ({
            name,
            earned: Math.round(val.earned),
            max: Math.max(Math.round(val.max), 1),
            pct: Math.min(Math.round((val.earned / Math.max(val.max, 1)) * 100), 100),
        }));
    }, [routine.tasks, getTaskPoints]);

    // Smooth SVG Area Path Generator
    const buildSmoothAreaPaths = (data: number[], w: number, h: number) => {
        const padY = 12;
        const usableH = h - padY * 2;
        const stepX = w / Math.max(data.length - 1, 1);

        const pts = data.map((val, idx) => ({
            x: idx * stepX,
            y: h - padY - (Math.min(Math.max(val, 0), 100) / 100) * usableH,
        }));

        let lineD = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 0; i < pts.length - 1; i++) {
            const xc = (pts[i].x + pts[i + 1].x) / 2;
            const yc = (pts[i].y + pts[i + 1].y) / 2;
            lineD += ` Q ${pts[i].x} ${pts[i].y}, ${xc} ${yc}`;
        }
        const last = pts[pts.length - 1];
        lineD += ` T ${last.x} ${last.y}`;

        const areaD = `${lineD} L ${w} ${h} L 0 ${h} Z`;
        return { lineD, areaD, pts };
    };

    // WIDGET 1: Top 2x2 Bento KPI Cards with Real 7-Day Sparkline & Bars
    const renderKpiGrid = () => {
        const miniSpark = buildSmoothAreaPaths(liveTrend, 110, 38);
        return (
            <View key="kpi_grid" style={styles.bentoGrid}>
                <GlassCard variant="elevated" style={styles.bentoHalfCard}>
                    <Text style={styles.bentoLabel}>{config.primaryMetricLabel}</Text>
                    <View style={styles.bentoStatRow}>
                        <Text style={styles.bentoBigNum}>{earnedPoints}</Text>
                        <Text style={styles.bentoBadge}>/{routine.totalPossiblePoints}</Text>
                    </View>
                    <Svg width="100%" height={38} viewBox="0 0 110 38">
                        <Defs>
                            <SvgGradient id="miniGrad" x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0%" stopColor={PALETTE.copper} stopOpacity="0.45" />
                                <Stop offset="100%" stopColor={PALETTE.copper} stopOpacity="0.0" />
                            </SvgGradient>
                        </Defs>
                        <Path d={miniSpark.areaD} fill="url(#miniGrad)" />
                        <Path
                            d={miniSpark.lineD}
                            stroke={PALETTE.copper}
                            strokeWidth={2}
                            fill="none"
                        />
                    </Svg>
                </GlassCard>

                <GlassCard variant="elevated" style={styles.bentoHalfCard}>
                    <Text style={styles.bentoLabel}>{config.secondaryMetricLabel}</Text>
                    <View style={styles.bentoStatRow}>
                        <Text style={styles.bentoBigNum}>{completionPercent}%</Text>
                        <Text style={styles.bentoBadge}>
                            {completedCount}/{routine.tasks.length}
                        </Text>
                    </View>
                    <Svg width="100%" height={38} viewBox="0 0 110 38">
                        {liveTrend.map((val, i) => {
                            const barH = Math.max((val / 100) * 32, 4);
                            const isSelectedDay = i === liveTrend.length - 1;
                            return (
                                <Rect
                                    key={i}
                                    x={i * 15 + 4}
                                    y={36 - barH}
                                    width={8}
                                    height={barH}
                                    rx={4}
                                    fill={
                                        isSelectedDay
                                            ? PALETTE.copper
                                            : val >= 80
                                                ? '#789E8A'
                                                : PALETTE.steelSlate
                                    }
                                />
                            );
                        })}
                    </Svg>
                </GlassCard>
            </View>
        );
    };

    // WIDGET 2: Real 7-Day Analytics Overview Area Curve
    const renderAreaOverview = () => {
        const w = 290;
        const h = 115;
        const { lineD, areaD, pts } = buildSmoothAreaPaths(liveTrend, w, h);

        return (
            <GlassCard key="area_overview" variant="elevated" style={styles.widgetCard}>
                <View style={styles.widgetHeader}>
                    <View>
                        <Text style={styles.widgetTitle}>7-Day Real Trajectory</Text>
                        <Text style={styles.widgetSub}>7-Day Avg: {sevenDayAvg}%</Text>
                    </View>
                    <View style={styles.pillTag}>
                        <Text style={styles.pillTagText}>HISTORY SYNCED</Text>
                    </View>
                </View>

                <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
                    <Defs>
                        <SvgGradient id="mainAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor={PALETTE.copper} stopOpacity="0.45" />
                            <Stop offset="85%" stopColor={PALETTE.steelSlate} stopOpacity="0.08" />
                            <Stop offset="100%" stopColor={PALETTE.obsidian} stopOpacity="0" />
                        </SvgGradient>
                    </Defs>
                    <Path d={areaD} fill="url(#mainAreaGrad)" />
                    <Path
                        d={lineD}
                        stroke={PALETTE.softSand}
                        strokeWidth={2.5}
                        fill="none"
                    />
                    {pts.map((p, idx) => (
                        <Circle
                            key={idx}
                            cx={p.x}
                            cy={p.y}
                            r={idx === pts.length - 1 ? 4.5 : 2.8}
                            fill={
                                idx === pts.length - 1
                                    ? PALETTE.copper
                                    : liveTrend[idx] >= 80
                                        ? '#789E8A'
                                        : PALETTE.softSand
                            }
                        />
                    ))}
                </Svg>

                <View style={styles.xAxisRow}>
                    {liveLabels.map((lbl, i) => (
                        <Text
                            key={i}
                            style={[
                                styles.xAxisText,
                                i === liveLabels.length - 1 && { color: PALETTE.copper, fontWeight: '800' },
                            ]}
                        >
                            {lbl}
                        </Text>
                    ))}
                </View>
            </GlassCard>
        );
    };

    // WIDGET 3: Donut Ring Gauge + Pillar Breakdown
    const renderDonutRing = () => {
        const size = 112;
        const strokeWidth = 11;
        const radius = (size - strokeWidth) / 2;
        const circumference = 2 * Math.PI * radius;
        const strokeDashoffset =
            circumference - (Math.min(completionPercent, 100) / 100) * circumference;

        return (
            <GlassCard key="donut_ring" variant="elevated" style={styles.widgetCard}>
                <Text style={styles.widgetTitle}>Pillar Distribution</Text>
                <View style={styles.donutContainer}>
                    <View style={styles.donutSvgWrap}>
                        <Svg width={size} height={size}>
                            <Circle
                                cx={size / 2}
                                cy={size / 2}
                                r={radius}
                                stroke="rgba(56, 75, 87, 0.45)"
                                strokeWidth={strokeWidth}
                                fill="none"
                            />
                            <Circle
                                cx={size / 2}
                                cy={size / 2}
                                r={radius}
                                stroke={completionPercent >= 80 ? '#789E8A' : PALETTE.copper}
                                strokeWidth={strokeWidth}
                                strokeDasharray={`${circumference} ${circumference}`}
                                strokeDashoffset={strokeDashoffset}
                                strokeLinecap="round"
                                rotation="-90"
                                origin={`${size / 2}, ${size / 2}`}
                                fill="none"
                            />
                        </Svg>
                        <View style={styles.donutCenter}>
                            <Text style={styles.donutBig}>{earnedPoints}</Text>
                            <Text style={styles.donutSub}>{config.ringCenterLabel}</Text>
                        </View>
                    </View>

                    <View style={styles.legendList}>
                        {sectionStats.map((sec, i) => (
                            <View key={sec.name} style={styles.legendRow}>
                                <View
                                    style={[
                                        styles.legendDot,
                                        {
                                            backgroundColor:
                                                sec.pct >= 80
                                                    ? '#789E8A'
                                                    : i % 2 === 0
                                                        ? PALETTE.copper
                                                        : PALETTE.softSand,
                                        },
                                    ]}
                                />
                                <Text style={styles.legendName} numberOfLines={1}>
                                    {sec.name}
                                </Text>
                                <Text style={styles.legendVal}>{sec.pct}%</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </GlassCard>
        );
    };

    // WIDGET 4: Pillar Activity Vertical Bar Chart
    const renderWeeklyBars = () => {
        return (
            <GlassCard key="weekly_bars" variant="elevated" style={styles.widgetCard}>
                <View style={styles.widgetHeader}>
                    <Text style={styles.widgetTitle}>Section Output</Text>
                    <Text style={styles.widgetSub}>% Target Hit</Text>
                </View>

                <View style={styles.barsWrapper}>
                    {sectionStats.map((sec) => {
                        const barHeight = Math.max((sec.pct / 100) * 85, 8);
                        return (
                            <View key={sec.name} style={styles.barCol}>
                                <Text style={styles.barTopVal}>{sec.pct}%</Text>
                                <View style={styles.barTrack}>
                                    <View
                                        style={[
                                            styles.barFill,
                                            {
                                                height: barHeight,
                                                backgroundColor:
                                                    sec.pct >= 80
                                                        ? '#789E8A'
                                                        : sec.pct > 0
                                                            ? PALETTE.copper
                                                            : PALETTE.steelSlate,
                                            },
                                        ]}
                                    />
                                </View>
                                <Text style={styles.barLabel} numberOfLines={1}>
                                    {sec.name.split(' ')[0]}
                                </Text>
                            </View>
                        );
                    })}
                </View>
            </GlassCard>
        );
    };

    // WIDGET 5: Active Milestones Table
    const renderMilestoneList = () => {
        return (
            <GlassCard key="milestone_list" variant="elevated" style={styles.widgetCard}>
                <View style={styles.widgetHeader}>
                    <Text style={styles.widgetTitle}>Active Milestones</Text>
                    <Text style={styles.widgetSub}>{tasks.length} Items</Text>
                </View>

                {tasks.map((task, idx) => {
                    const isDone = task.current >= task.target;
                    const statusText = isDone
                        ? 'Completed'
                        : task.current > 0
                            ? 'In Progress'
                            : 'Pending';

                    return (
                        <View
                            key={task.id}
                            style={[
                                styles.tableRow,
                                idx === tasks.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
                            ]}
                        >
                            <View style={{ flex: 1, paddingRight: 8 }}>
                                <Text style={styles.tableTaskTitle}>{task.title}</Text>
                                <Text style={styles.tableTaskMeta}>
                                    {task.section || 'General'} •{' '}
                                    {task.type === 'choice'
                                        ? task.options?.find((o) => o.id === task.selectedOptionId)
                                            ?.label || 'Select option'
                                        : task.type === 'note'
                                            ? task.userText?.trim()
                                                ? 'Note logged'
                                                : 'Awaiting note'
                                            : `${task.current}/${task.target} ${task.unit || ''}`}
                                </Text>
                            </View>

                            <View
                                style={[
                                    styles.statusChip,
                                    isDone && styles.statusChipDone,
                                ]}
                            >
                                <View
                                    style={[
                                        styles.statusDot,
                                        { backgroundColor: isDone ? '#8FA89B' : PALETTE.copper },
                                    ]}
                                />
                                <Text style={styles.statusChipText}>{statusText}</Text>
                            </View>
                        </View>
                    );
                })}
            </GlassCard>
        );
    };

    const renderWidgetByType = (type: DashboardWidgetType) => {
        switch (type) {
            case 'kpi_grid':
                return renderKpiGrid();
            case 'area_overview':
                return renderAreaOverview();
            case 'donut_ring':
                return renderDonutRing();
            case 'weekly_bars':
                return renderWeeklyBars();
            case 'milestone_list':
                return renderMilestoneList();
            default:
                return null;
        }
    };

    return (
        <View>
            {config.layoutOrder.map((widgetType) => renderWidgetByType(widgetType))}

            <TouchableOpacity
                activeOpacity={0.85}
                onPress={onPressUpdate}
                style={styles.copperCtaBtn}
            >
                <Ionicons name="create-outline" size={20} color={PALETTE.obsidian} />
                <Text style={styles.copperCtaText}>Update Progress</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    bentoGrid: { flexDirection: 'row', gap: 12, marginBottom: 14 },
    bentoHalfCard: { flex: 1, padding: 0 },
    bentoLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: PALETTE.warmTaupe,
        marginBottom: 4,
    },
    bentoStatRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    bentoBigNum: { fontSize: 22, fontWeight: '800', color: PALETTE.softSand },
    bentoBadge: { fontSize: 11, fontWeight: '700', color: PALETTE.copper },
    widgetCard: { marginBottom: 14 },
    widgetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    widgetTitle: { fontSize: 15, fontWeight: '800', color: PALETTE.softSand },
    widgetSub: { fontSize: 11, color: PALETTE.warmTaupe, marginTop: 1 },
    pillTag: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
        backgroundColor: 'rgba(183, 131, 91, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.4)',
    },
    pillTagText: { fontSize: 9.5, fontWeight: '800', color: PALETTE.copper },
    xAxisRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6,
        paddingHorizontal: 2,
    },
    xAxisText: { fontSize: 10, color: PALETTE.warmTaupe, fontWeight: '600' },
    donutContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 18,
        marginTop: 8,
    },
    donutSvgWrap: {
        width: 112,
        height: 112,
        alignItems: 'center',
        justifyContent: 'center',
    },
    donutCenter: { position: 'absolute', alignItems: 'center' },
    donutBig: { fontSize: 22, fontWeight: '800', color: PALETTE.softSand },
    donutSub: {
        fontSize: 9,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
    },
    legendList: { flex: 1, gap: 9 },
    legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendName: { flex: 1, fontSize: 12, color: PALETTE.softSand, fontWeight: '600' },
    legendVal: { fontSize: 12, fontWeight: '700', color: PALETTE.copper },
    barsWrapper: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: 125,
        paddingTop: 10,
    },
    barCol: { alignItems: 'center', flex: 1 },
    barTopVal: {
        fontSize: 10,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
        marginBottom: 4,
    },
    barTrack: {
        width: 14,
        height: 85,
        borderRadius: 7,
        backgroundColor: 'rgba(13, 17, 20, 0.5)',
        justifyContent: 'flex-end',
        overflow: 'hidden',
    },
    barFill: { width: '100%', borderRadius: 7 },
    barLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: PALETTE.softSand,
        marginTop: 6,
    },
    tableRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(221, 208, 200, 0.08)',
    },
    tableTaskTitle: { fontSize: 13.5, fontWeight: '700', color: PALETTE.softSand },
    tableTaskMeta: { fontSize: 11.5, color: PALETTE.warmTaupe, marginTop: 2 },
    statusChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 10,
        backgroundColor: 'rgba(13, 17, 20, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.12)',
    },
    statusChipDone: { borderColor: 'rgba(143, 168, 155, 0.4)' },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusChipText: { fontSize: 10.5, fontWeight: '700', color: PALETTE.softSand },
    copperCtaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: PALETTE.copper,
        paddingVertical: 15,
        borderRadius: 16,
        marginTop: 6,
    },
    copperCtaText: { fontSize: 15, fontWeight: '800', color: PALETTE.obsidian },
});