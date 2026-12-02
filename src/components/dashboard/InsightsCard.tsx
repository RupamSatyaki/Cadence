import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OfflineAnalyticsReport } from '../../utils/analyticsEngine';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';
import { ProgressBar } from '../ui/ProgressBar';

interface Props {
    report: OfflineAnalyticsReport;
}

export const InsightsCard: React.FC<Props> = ({ report }) => {
    const { dipRisk, topCorrelations, spendAnomaly, analyzedDays } = report;

    const riskColor =
        dipRisk.level === 'HIGH'
            ? '#D97B72'
            : dipRisk.level === 'ELEVATED'
                ? PALETTE.copper
                : '#789E8A';

    return (
        <GlassCard variant="elevated" style={styles.card}>
            {/* Header */}
            <View style={styles.headerRow}>
                <View>
                    <Text style={styles.eyebrow}>
                        ON-DEVICE ANALYTICS • {analyzedDays} ACTIVE DAYS
                    </Text>
                    <Text style={styles.title}>Momentum & Correlation Diagnostics</Text>
                </View>
                <View style={[styles.riskBadge, { borderColor: riskColor }]}>
                    <Text style={[styles.riskBadgeText, { color: riskColor }]}>
                        {dipRisk.level} RISK
                    </Text>
                </View>
            </View>

            {/* 1. Streak Dip Risk Meter */}
            <View style={styles.sectionBox}>
                <View style={styles.riskHeader}>
                    <Text style={styles.riskHeadline}>{dipRisk.headline}</Text>
                    <Text style={[styles.riskPct, { color: riskColor }]}>
                        {dipRisk.riskScore}%
                    </Text>
                </View>

                <ProgressBar
                    progress={dipRisk.riskScore}
                    height={6}
                    color={riskColor}
                />

                {dipRisk.drivers.map((drv, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                        <View style={[styles.bulletDot, { backgroundColor: riskColor }]} />
                        <Text style={styles.bulletText}>{drv}</Text>
                    </View>
                ))}

                <View style={styles.actionCallout}>
                    <Ionicons name="compass-outline" size={14} color={PALETTE.copper} />
                    <Text style={styles.actionCalloutText}>
                        {dipRisk.recommendedAdjustment}
                    </Text>
                </View>
            </View>

            {/* 2. Cross-Habit Correlations */}
            <Text style={styles.subHeader}>CROSS-HABIT LIFT DRIVERS</Text>
            {topCorrelations.length === 0 ? (
                <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>
                        Log at least 3–5 days with varied habit completion to compute statistically significant cross-habit lift.
                    </Text>
                </View>
            ) : (
                topCorrelations.map((corr) => (
                    <View key={corr.sourceTaskId} style={styles.corrRow}>
                        <View style={styles.corrTop}>
                            <Text style={styles.corrTitle}>{corr.sourceTitle}</Text>
                            <View style={styles.liftPill}>
                                <Text style={styles.liftText}>
                                    {corr.liftPercent > 0
                                        ? `+${corr.liftPercent}% LIFT`
                                        : `${corr.liftPercent}% IMPACT`}
                                </Text>
                            </View>
                        </View>
                        <Text style={styles.corrSummary}>{corr.summary}</Text>
                    </View>
                ))
            )}

            {/* 3. Spend Anomaly Check */}
            {spendAnomaly && (
                <View
                    style={[
                        styles.spendBox,
                        spendAnomaly.isAnomaly && styles.spendBoxAlert,
                    ]}
                >
                    <Ionicons
                        name={
                            spendAnomaly.isAnomaly
                                ? 'alert-circle-outline'
                                : 'checkmark-circle-outline'
                        }
                        size={16}
                        color={spendAnomaly.isAnomaly ? '#D97B72' : '#789E8A'}
                    />
                    <Text style={styles.spendText}>{spendAnomaly.summary}</Text>
                </View>
            )}
        </GlassCard>
    );
};

const styles = StyleSheet.create({
    card: { marginTop: 14, marginBottom: 18 },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 14,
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
    riskBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 7,
        borderWidth: 1,
        backgroundColor: 'rgba(13, 17, 20, 0.55)',
    },
    riskBadgeText: {
        fontSize: 9.5,
        fontWeight: '800',
        letterSpacing: 0.7,
    },
    sectionBox: {
        backgroundColor: '#0F1519',
        borderRadius: 13,
        padding: 13,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 14,
    },
    riskHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    riskHeadline: {
        fontSize: 13,
        fontWeight: '700',
        color: PALETTE.softSand,
        flex: 1,
        paddingRight: 8,
    },
    riskPct: {
        fontSize: 14,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    bulletRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginTop: 9,
    },
    bulletDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        marginTop: 6,
    },
    bulletText: {
        flex: 1,
        fontSize: 12,
        color: PALETTE.warmTaupe,
        lineHeight: 17,
    },
    actionCallout: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 7,
        marginTop: 11,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.08)',
    },
    actionCalloutText: {
        flex: 1,
        fontSize: 12,
        fontWeight: '600',
        color: PALETTE.softSand,
        lineHeight: 17,
    },
    subHeader: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.9,
        marginBottom: 8,
    },
    emptyBox: {
        padding: 12,
        borderRadius: 10,
        backgroundColor: 'rgba(13, 17, 20, 0.45)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.07)',
    },
    emptyText: {
        fontSize: 12,
        color: PALETTE.warmTaupe,
        lineHeight: 17,
    },
    corrRow: {
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(221, 208, 200, 0.08)',
    },
    corrTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    corrTitle: {
        fontSize: 13.5,
        fontWeight: '700',
        color: PALETTE.softSand,
        flex: 1,
        paddingRight: 8,
    },
    liftPill: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        backgroundColor: 'rgba(120, 158, 138, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(120, 158, 138, 0.35)',
    },
    liftText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#789E8A',
    },
    corrSummary: {
        fontSize: 12,
        color: PALETTE.warmTaupe,
        lineHeight: 17,
    },
    spendBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
        padding: 10,
        borderRadius: 10,
        backgroundColor: 'rgba(120, 158, 138, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(120, 158, 138, 0.25)',
    },
    spendBoxAlert: {
        backgroundColor: 'rgba(217, 123, 114, 0.12)',
        borderColor: 'rgba(217, 123, 114, 0.35)',
    },
    spendText: {
        flex: 1,
        fontSize: 12,
        color: PALETTE.softSand,
        lineHeight: 17,
    },
});