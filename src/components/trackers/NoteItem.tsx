import React, { useEffect, useState } from 'react';
import {
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';

interface Props {
    task: TrackerTask;
    onSaveNote: (taskId: string, text: string) => void;
}

export const NoteItem: React.FC<Props> = ({ task, onSaveNote }) => {
    const [text, setText] = useState<string>(task.userText || '');
    const [justSaved, setJustSaved] = useState<boolean>(false);

    // Sync local input whenever selected date or task changes
    useEffect(() => {
        setText(task.userText || '');
        setJustSaved(false);
    }, [task.id, task.userText]);

    const trimmed = text.trim();
    const isCompleted = trimmed.length >= 2;
    const hasUnsavedChanges = trimmed !== (task.userText || '').trim();
    const earnedPoints = task.current >= task.target ? task.pointsPerUnit : 0;

    const handleCommitSave = () => {
        onSaveNote(task.id, text);
        setJustSaved(true);
    };

    const handleClear = () => {
        setText('');
        onSaveNote(task.id, '');
        setJustSaved(false);
    };

    return (
        <GlassCard style={styles.card}>
            {/* Top Header */}
            <View style={styles.headerRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.title}>{task.title}</Text>
                    {task.note && <Text style={styles.note}>{task.note}</Text>}
                </View>
                <View
                    style={[
                        styles.pointsTag,
                        earnedPoints > 0 && styles.pointsTagEarned,
                    ]}
                >
                    <Text
                        style={[
                            styles.pointsTagText,
                            earnedPoints > 0 && { color: '#789E8A' },
                        ]}
                    >
                        +{earnedPoints}/{task.pointsPerUnit} pts
                    </Text>
                </View>
            </View>

            {/* Text Input Box */}
            <TextInput
                value={text}
                onChangeText={(val) => {
                    setText(val);
                    setJustSaved(false);
                }}
                onBlur={handleCommitSave}
                placeholder={task.placeholder || 'Enter details here...'}
                placeholderTextColor={PALETTE.warmTaupe}
                multiline
                textAlignVertical="top"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.textArea}
            />

            {/* Bottom Action Bar */}
            <View style={styles.footerRow}>
                <View style={styles.statusGroup}>
                    {isCompleted && !hasUnsavedChanges ? (
                        <View style={styles.savedBadge}>
                            <Ionicons name="checkmark-circle" size={14} color="#789E8A" />
                            <Text style={styles.savedBadgeText}>
                                {justSaved ? 'Saved' : 'Logged'}
                            </Text>
                        </View>
                    ) : (
                        <Text style={styles.charHint}>
                            {trimmed.length === 0
                                ? 'Type & tap Save'
                                : 'Unsaved changes'}
                        </Text>
                    )}
                </View>

                <View style={styles.btnGroup}>
                    {text.length > 0 && (
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={handleClear}
                            style={styles.clearBtn}
                        >
                            <Text style={styles.clearBtnText}>Clear</Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={trimmed.length < 2}
                        onPress={handleCommitSave}
                        style={[
                            styles.saveBtn,
                            trimmed.length < 2 && styles.saveBtnDisabled,
                            !hasUnsavedChanges && isCompleted && styles.saveBtnSaved,
                        ]}
                    >
                        <Text style={styles.saveBtnText}>
                            {!hasUnsavedChanges && isCompleted ? 'Saved' : 'Save'}
                        </Text>
                    </TouchableOpacity>
                </View>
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
    pointsTagEarned: {
        backgroundColor: 'rgba(120, 158, 138, 0.16)',
        borderColor: 'rgba(120, 158, 138, 0.4)',
    },
    pointsTagText: { color: PALETTE.copper, fontSize: 12, fontWeight: '700' },
    textArea: {
        backgroundColor: '#0B0F12',
        borderRadius: 12,
        paddingHorizontal: 13,
        paddingVertical: 11,
        minHeight: 74,
        fontSize: 13.5,
        color: PALETTE.softSand,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
        marginBottom: 10,
        lineHeight: 19,
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    savedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    savedBadgeText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#789E8A',
    },
    charHint: {
        fontSize: 11.5,
        color: PALETTE.warmTaupe,
    },
    btnGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    clearBtn: {
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 9,
        backgroundColor: 'rgba(13, 17, 20, 0.6)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    clearBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
    },
    saveBtn: {
        backgroundColor: PALETTE.copper,
        paddingVertical: 7,
        paddingHorizontal: 16,
        borderRadius: 9,
    },
    saveBtnDisabled: {
        opacity: 0.4,
    },
    saveBtnSaved: {
        backgroundColor: '#789E8A',
    },
    saveBtnText: {
        fontSize: 12.5,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
});