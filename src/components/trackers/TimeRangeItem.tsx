import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';
import { ProgressBar } from '../ui/ProgressBar';

interface Props {
    task: TrackerTask;
    onUpdateTimeRange: (
        taskId: string,
        startTime: string,
        endTime: string,
        computedHours: number
    ) => void;
}

// Auto-formats raw digits like "0600" -> "06:00" while typing
const autoFormatTimeInput = (raw: string): string => {
    const cleaned = raw.replace(/[^0-9:aApPmM\s]/g, '');
    if (!cleaned.includes(':') && /^\d{3,4}$/.test(cleaned)) {
        const padded = cleaned.length === 3 ? `0${cleaned}` : cleaned;
        return `${padded.slice(0, 2)}:${padded.slice(2, 4)}`;
    }
    return cleaned;
};

// Parses 24h ("06:00", "9:35", "18:30") and 12h ("6:00 AM", "9:35 PM") into total minutes
const parseFlexibleTimeToMinutes = (raw: string): number | null => {
    const str = raw.trim().toUpperCase();
    if (!str) return null;

    const match = str.match(/^(\d{1,2}):(\d{1,2})\s*(AM|PM)?$/);
    if (!match) return null;

    let hours = Number(match[1]);
    const mins = Number(match[2]);
    const meridiem = match[3];

    if (mins < 0 || mins > 59) return null;

    if (meridiem) {
        if (hours < 1 || hours > 12) return null;
        if (meridiem === 'AM' && hours === 12) hours = 0;
        if (meridiem === 'PM' && hours !== 12) hours += 12;
    } else {
        if (hours < 0 || hours > 23) return null;
    }

    return hours * 60 + mins;
};

// Converts total minutes from midnight (0-1439) into "HH:MM" 24-hour format
const formatMinutesTo24h = (totalMins: number): string => {
    const normalized = ((totalMins % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const getCurrentHHMM = (): string => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
    ).padStart(2, '0')}`;
};

export const TimeRangeItem: React.FC<Props> = ({ task, onUpdateTimeRange }) => {
    const [startStr, setStartStr] = useState(task.startTime || '');
    const [endStr, setEndStr] = useState(task.endTime || '');

    useEffect(() => {
        setStartStr(task.startTime || '');
        setEndStr(task.endTime || '');
    }, [task.startTime, task.endTime]);

    const recalcAndEmit = (nextStart: string, nextEnd: string) => {
        const sMins = parseFlexibleTimeToMinutes(nextStart);
        const eMins = parseFlexibleTimeToMinutes(nextEnd);

        if (sMins === null || eMins === null) {
            onUpdateTimeRange(task.id, nextStart, nextEnd, 0);
            return;
        }

        let diffMins = eMins - sMins;
        if (diffMins < 0) {
            diffMins += 24 * 60; // Handles overnight sessions
        }

        const computedHours = Number((diffMins / 60).toFixed(2));
        onUpdateTimeRange(task.id, nextStart, nextEnd, computedHours);
    };

    const handleStartChange = (raw: string) => {
        const formatted = autoFormatTimeInput(raw);
        setStartStr(formatted);
        recalcAndEmit(formatted, endStr);
    };

    const handleEndChange = (raw: string) => {
        const formatted = autoFormatTimeInput(raw);
        setEndStr(formatted);
        recalcAndEmit(startStr, formatted);
    };

    // Quick Start Preset Handler
    const applyStartPreset = (presetTime: string) => {
        setStartStr(presetTime);
        recalcAndEmit(presetTime, endStr);
    };

    // Quick Duration Extension Handler (+1h, +2h, +3.5h from Start Time or current End Time)
    const applyAddDuration = (deltaHours: number) => {
        let baseStart = startStr;
        let sMins = parseFlexibleTimeToMinutes(baseStart);

        // Default start to 06:00 if empty so one-tap duration works immediately
        if (sMins === null) {
            baseStart = '06:00';
            sMins = 360;
            setStartStr(baseStart);
        }

        const existingEndMins = parseFlexibleTimeToMinutes(endStr);
        const anchorMins = existingEndMins !== null ? existingEndMins : sMins;
        const nextEndMins = anchorMins + Math.round(deltaHours * 60);
        const nextEndStr = formatMinutesTo24h(nextEndMins);

        setEndStr(nextEndStr);
        recalcAndEmit(baseStart, nextEndStr);
    };

    const totalMinutes = Math.round(task.current * 60);
    const displayHrs = Math.floor(totalMinutes / 60);
    const displayMins = totalMinutes % 60;

    const progressPct = Math.min(Math.round((task.current / task.target) * 100), 100);
    const earnedPts = Math.round(
        Math.min(task.current, task.target) * task.pointsPerUnit
    );
    const maxPts = Math.round(task.target * task.pointsPerUnit);

    return (
        <GlassCard style={styles.card}>
            <View style={styles.headerRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.title}>{task.title}</Text>
                    {task.note && <Text style={styles.note}>{task.note}</Text>}
                </View>
                <View style={styles.pointsTag}>
                    <Text style={styles.pointsTagText}>
                        +{earnedPts}/{maxPts} pts
                    </Text>
                </View>
            </View>

            {/* Auto-Calculated Duration Display */}
            <View style={styles.valueRow}>
                <View style={styles.durationGroup}>
                    <Text style={styles.valueText}>{task.current.toFixed(2)} hrs</Text>
                    {task.current > 0 && (
                        <Text style={styles.hhmmBadge}>
                            ({displayHrs}h {String(displayMins).padStart(2, '0')}m)
                        </Text>
                    )}
                    <Text style={styles.targetText}>/ {task.target} hrs</Text>
                </View>
                <Text style={styles.percentText}>{progressPct}%</Text>
            </View>

            <ProgressBar
                progress={progressPct}
                height={6}
                color={progressPct >= 100 ? '#789E8A' : PALETTE.copper}
            />

            {/* Quick Preset Pills Row */}
            <View style={styles.presetsContainer}>
                <View style={styles.presetGroup}>
                    <Text style={styles.presetGroupLabel}>START</Text>
                    <View style={styles.presetPillsRow}>
                        {['06:00', '09:00'].map((preset) => {
                            const isActive = startStr === preset;
                            return (
                                <TouchableOpacity
                                    key={preset}
                                    activeOpacity={0.8}
                                    onPress={() => applyStartPreset(preset)}
                                    style={[styles.presetPill, isActive && styles.presetPillActive]}
                                >
                                    <Text
                                        style={[
                                            styles.presetPillText,
                                            isActive && styles.presetPillTextActive,
                                        ]}
                                    >
                                        {preset}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => applyStartPreset(getCurrentHHMM())}
                            style={styles.presetPill}
                        >
                            <Text style={styles.presetPillText}>Now</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.presetGroup}>
                    <Text style={styles.presetGroupLabel}>ADD DURATION</Text>
                    <View style={styles.presetPillsRow}>
                        {[1, 2, 3.5].map((hrs) => (
                            <TouchableOpacity
                                key={hrs}
                                activeOpacity={0.8}
                                onPress={() => applyAddDuration(hrs)}
                                style={styles.durationPill}
                            >
                                <Text style={styles.durationPillText}>+{hrs}h</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>

            {/* Start & End Time Inputs */}
            <View style={styles.inputsRow}>
                <View style={styles.timeBox}>
                    <Text style={styles.boxLabel}>START TIME</Text>
                    <TextInput
                        value={startStr}
                        onChangeText={handleStartChange}
                        placeholder="06:00"
                        placeholderTextColor={PALETTE.warmTaupe}
                        maxLength={8}
                        autoCapitalize="characters"
                        style={styles.timeInput}
                    />
                </View>

                <View style={styles.timeBox}>
                    <Text style={styles.boxLabel}>END TIME</Text>
                    <TextInput
                        value={endStr}
                        onChangeText={handleEndChange}
                        placeholder="09:35"
                        placeholderTextColor={PALETTE.warmTaupe}
                        maxLength={8}
                        autoCapitalize="characters"
                        style={styles.timeInput}
                    />
                </View>

                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                        setStartStr('');
                        setEndStr('');
                        onUpdateTimeRange(task.id, '', '', 0);
                    }}
                    style={styles.clearBtn}
                >
                    <Text style={styles.clearBtnText}>Reset</Text>
                </TouchableOpacity>
            </View>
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
    valueRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 8,
    },
    durationGroup: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 6,
    },
    valueText: {
        fontSize: 22,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
    },
    hhmmBadge: {
        fontSize: 12.5,
        fontWeight: '700',
        color: PALETTE.copper,
        fontVariant: ['tabular-nums'],
    },
    targetText: { fontSize: 13, fontWeight: '500', color: PALETTE.warmTaupe },
    percentText: { fontSize: 13, fontWeight: '700', color: PALETTE.copper },
    presetsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10,
        marginTop: 14,
    },
    presetGroup: {
        flex: 1,
    },
    presetGroupLabel: {
        fontSize: 9,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
        marginBottom: 5,
    },
    presetPillsRow: {
        flexDirection: 'row',
        gap: 6,
    },
    presetPill: {
        paddingVertical: 5,
        paddingHorizontal: 9,
        borderRadius: 8,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    presetPillActive: {
        backgroundColor: PALETTE.softSand,
        borderColor: PALETTE.softSand,
    },
    presetPillText: {
        fontSize: 11,
        fontWeight: '700',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
    },
    presetPillTextActive: {
        color: PALETTE.obsidian,
        fontWeight: '800',
    },
    durationPill: {
        paddingVertical: 5,
        paddingHorizontal: 9,
        borderRadius: 8,
        backgroundColor: 'rgba(183, 131, 91, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.4)',
    },
    durationPillText: {
        fontSize: 11,
        fontWeight: '800',
        color: PALETTE.copper,
        fontVariant: ['tabular-nums'],
    },
    inputsRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        marginTop: 12,
    },
    timeBox: { flex: 1 },
    boxLabel: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
        marginBottom: 5,
    },
    timeInput: {
        backgroundColor: '#0B0F12',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 9,
        fontSize: 15,
        fontWeight: '700',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
    },
    clearBtn: {
        paddingVertical: 11,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: 'rgba(13, 17, 20, 0.6)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    clearBtnText: { fontSize: 12, fontWeight: '700', color: PALETTE.warmTaupe },
});