import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';

interface Props {
    task: TrackerTask;
    onSelectOption: (taskId: string, optionId: string) => void;
}

export const ChoiceItem: React.FC<Props> = ({ task, onSelectOption }) => {
    const selectedOpt = task.options?.find((o) => o.id === task.selectedOptionId);

    return (
        <GlassCard style={styles.card}>
            <View style={styles.topRow}>
                <View style={styles.info}>
                    <Text style={styles.title}>{task.title}</Text>
                    {task.note && <Text style={styles.note}>{task.note}</Text>}
                </View>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                        +{selectedOpt ? selectedOpt.points : 0} pts
                    </Text>
                </View>
            </View>

            <View style={styles.optionsList}>
                {task.options?.map((opt) => {
                    const isSelected = task.selectedOptionId === opt.id;
                    return (
                        <TouchableOpacity
                            key={opt.id}
                            activeOpacity={0.8}
                            onPress={() => onSelectOption(task.id, opt.id)}
                            style={[styles.optionPill, isSelected && styles.optionPillSelected]}
                        >
                            <View style={styles.optionLeft}>
                                <Ionicons
                                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                                    size={18}
                                    color={isSelected ? PALETTE.obsidian : PALETTE.warmTaupe}
                                />
                                <Text
                                    style={[
                                        styles.optionLabel,
                                        isSelected && styles.optionLabelSelected,
                                    ]}
                                >
                                    {opt.label}
                                </Text>
                            </View>
                            <Text
                                style={[
                                    styles.optionPts,
                                    isSelected && styles.optionPtsSelected,
                                ]}
                            >
                                +{opt.points} pts
                            </Text>
                        </TouchableOpacity>
                    );
                })}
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
        marginBottom: 12,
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
    optionsList: { gap: 8 },
    optionPill: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 11,
        paddingHorizontal: 14,
        borderRadius: 12,
        backgroundColor: 'rgba(13, 17, 20, 0.45)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.12)',
    },
    optionPillSelected: {
        backgroundColor: PALETTE.copper,
        borderColor: PALETTE.softSand,
    },
    optionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    optionLabel: { fontSize: 13, fontWeight: '600', color: PALETTE.softSand },
    optionLabelSelected: { color: PALETTE.obsidian, fontWeight: '700' },
    optionPts: { fontSize: 12, fontWeight: '600', color: PALETTE.warmTaupe },
    optionPtsSelected: { color: PALETTE.obsidian, fontWeight: '800' },
});