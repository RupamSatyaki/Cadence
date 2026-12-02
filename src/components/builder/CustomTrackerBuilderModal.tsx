import React, { useEffect, useMemo, useState } from 'react';
import {
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TaskType, TrackerRoutine, TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';

interface Props {
    visible: boolean;
    onClose: () => void;
    editingTracker?: TrackerRoutine | null;
    onSaveTracker: (tracker: TrackerRoutine) => void;
}

interface DraftTask {
    id: string;
    section: string;
    title: string;
    type: TaskType;
    target: string;
    unit: string;
    maxPoints: string;
    choiceOptionsRaw?: string;
}

const ALL_TASK_TYPE_OPTIONS: Array<{ type: TaskType; label: string }> = [
    { type: 'checklist', label: 'Checklist' },
    { type: 'counter', label: 'Counter (Sets)' },
    { type: 'timer', label: 'Timer (Mins/Hrs)' },
    { type: 'meter', label: 'Meter (Qty)' },
    { type: 'time_range', label: 'Time Window' },
    { type: 'choice', label: 'Choice (Options)' },
    { type: 'expense', label: 'Expense Ledger' },
    { type: 'screen_audit', label: 'Screen Audit' },
    { type: 'note', label: 'Log / Note' },
];

export const CustomTrackerBuilderModal: React.FC<Props> = ({
    visible,
    onClose,
    editingTracker = null,
    onSaveTracker,
}) => {
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Custom');
    const [description, setDescription] = useState('');

    // Task Composer State
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
    const [taskSection, setTaskSection] = useState('Core');
    const [taskTitle, setTaskTitle] = useState('');
    const [taskType, setTaskType] = useState<TaskType>('checklist');
    const [taskTarget, setTaskTarget] = useState('1');
    const [taskUnit, setTaskUnit] = useState('');
    const [taskMaxPoints, setTaskMaxPoints] = useState('15');
    const [choiceOptionsRaw, setChoiceOptionsRaw] = useState(
        'Optimal Completion, Partial Completion, Reviewed Only'
    );

    const [draftTasks, setDraftTasks] = useState<DraftTask[]>([]);

    // Populate form when creating or editing an existing custom tracker
    useEffect(() => {
        if (!visible) return;
        setEditingTaskId(null);

        if (editingTracker) {
            setTitle(editingTracker.title);
            setCategory(editingTracker.category);
            setDescription(editingTracker.description);
            const mapped: DraftTask[] = editingTracker.tasks.map((t) => {
                const maxPts =
                    t.type === 'choice' || t.type === 'expense' || t.type === 'screen_audit'
                        ? t.pointsPerUnit
                        : Math.round(t.target * t.pointsPerUnit);
                return {
                    id: t.id,
                    section: t.section || 'General',
                    title: t.title,
                    type: t.type,
                    target: String(t.target),
                    unit: t.unit || '',
                    maxPoints: String(maxPts),
                    choiceOptionsRaw: t.options
                        ? t.options.map((o) => o.label).join(', ')
                        : undefined,
                };
            });
            setDraftTasks(mapped);
        } else {
            setTitle('');
            setCategory('Custom');
            setDescription('');
            setDraftTasks([]);
            setTaskSection('Core');
            setTaskTitle('');
            setTaskType('checklist');
            setTaskTarget('1');
            setTaskUnit('');
            setTaskMaxPoints('15');
        }
    }, [visible, editingTracker]);

    const allocatedPoints = useMemo(() => {
        return draftTasks.reduce((sum, t) => {
            const pts = parseFloat(t.maxPoints);
            return sum + (isNaN(pts) ? 0 : pts);
        }, 0);
    }, [draftTasks]);

    const remainingPoints = Math.max(0, 100 - Math.round(allocatedPoints));

    const resetComposerFields = (nextSuggestedPts?: number) => {
        setEditingTaskId(null);
        setTaskTitle('');
        if (nextSuggestedPts !== undefined) {
            setTaskMaxPoints(String(nextSuggestedPts > 0 ? nextSuggestedPts : 10));
        }
    };

    const handleSelectTaskType = (nextType: TaskType) => {
        setTaskType(nextType);
        switch (nextType) {
            case 'checklist':
            case 'note':
            case 'choice':
            case 'screen_audit':
                setTaskTarget('1');
                setTaskUnit('');
                break;
            case 'counter':
                setTaskTarget('3');
                setTaskUnit('sets');
                break;
            case 'timer':
                setTaskTarget('45');
                setTaskUnit('mins');
                break;
            case 'meter':
                setTaskTarget('4');
                setTaskUnit('L');
                break;
            case 'time_range':
                setTaskTarget('2');
                setTaskUnit('hrs');
                break;
            case 'expense':
                setTaskTarget('300');
                setTaskUnit('INR');
                break;
        }
    };

    // Load tapped task from list back into composer
    const handleLoadTaskForEdit = (dt: DraftTask) => {
        setEditingTaskId(dt.id);
        setTaskSection(dt.section);
        setTaskTitle(dt.title);
        setTaskType(dt.type);
        setTaskTarget(dt.target);
        setTaskUnit(dt.unit);
        setTaskMaxPoints(dt.maxPoints);
        if (dt.choiceOptionsRaw) {
            setChoiceOptionsRaw(dt.choiceOptionsRaw);
        }
    };

    const handleSaveOrAddDraftTask = () => {
        const cleanTitle = taskTitle.trim();
        const cleanSection = taskSection.trim() || 'General';
        const parsedPts = parseFloat(taskMaxPoints);
        const isSingleUnitType =
            taskType === 'checklist' ||
            taskType === 'note' ||
            taskType === 'choice' ||
            taskType === 'screen_audit';
        const parsedTarget = isSingleUnitType
            ? 1
            : Math.max(0.1, parseFloat(taskTarget) || 1);

        if (!cleanTitle || isNaN(parsedPts) || parsedPts <= 0) return;

        const draftPayload: DraftTask = {
            id:
                editingTaskId ||
                `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            section: cleanSection,
            title: cleanTitle,
            type: taskType,
            target: String(parsedTarget),
            unit: taskUnit.trim(),
            maxPoints: String(parsedPts),
            choiceOptionsRaw: taskType === 'choice' ? choiceOptionsRaw : undefined,
        };

        if (editingTaskId) {
            setDraftTasks((prev) =>
                prev.map((item) => (item.id === editingTaskId ? draftPayload : item))
            );
            resetComposerFields(15);
        } else {
            setDraftTasks((prev) => [...prev, draftPayload]);
            const nextSuggested = Math.max(
                5,
                Math.min(20, remainingPoints - parsedPts)
            );
            resetComposerFields(nextSuggested);
        }
    };

    const handleRemoveDraftTask = (id: string) => {
        if (editingTaskId === id) {
            resetComposerFields(15);
        }
        setDraftTasks((prev) => prev.filter((t) => t.id !== id));
    };

    const handleCommitRoutine = () => {
        const cleanTitle = title.trim();
        if (!cleanTitle || draftTasks.length === 0) return;

        const slug = cleanTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
        const trackerId = editingTracker
            ? editingTracker.id
            : `custom-${slug || 'tracker'}-${Date.now().toString().slice(-4)}`;

        const compiledTasks: TrackerTask[] = draftTasks.map((dt) => {
            const isSingleUnit =
                dt.type === 'checklist' ||
                dt.type === 'note' ||
                dt.type === 'choice' ||
                dt.type === 'screen_audit';

            const targetNum = isSingleUnit
                ? 1
                : Math.max(0.1, parseFloat(dt.target) || 1);
            const maxPtsNum = Math.max(1, parseFloat(dt.maxPoints) || 10);

            const pointsPerUnit =
                dt.type === 'choice' ||
                    dt.type === 'expense' ||
                    dt.type === 'screen_audit'
                    ? maxPtsNum
                    : Number((maxPtsNum / targetNum).toFixed(4));

            const base: TrackerTask = {
                id: dt.id,
                section: dt.section,
                title: dt.title,
                type: dt.type,
                target: targetNum,
                current: 0,
                pointsPerUnit,
                note:
                    dt.type === 'expense'
                        ? `Daily budget limit: ₹${targetNum} (${maxPtsNum} pts)`
                        : dt.type === 'screen_audit'
                            ? `Keep leisure screen <= 2.5 hrs (${maxPtsNum} pts)`
                            : `Target: ${targetNum}${dt.unit ? ` ${dt.unit}` : ''} (${maxPtsNum} pts)`,
            };

            if (dt.unit) base.unit = dt.unit;

            if (dt.type === 'meter' || dt.type === 'timer') {
                base.stepOptions = [
                    Number((targetNum * 0.25).toFixed(2)),
                    Number((targetNum * 0.5).toFixed(2)),
                    targetNum,
                ];
            }

            if (dt.type === 'time_range') {
                base.startTime = '';
                base.endTime = '';
            }

            if (dt.type === 'note') {
                base.placeholder = `Log details for ${dt.title}...`;
            }

            if (dt.type === 'choice') {
                const labels = (dt.choiceOptionsRaw || 'Completed, Partial')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                const safeLabels = labels.length > 0 ? labels : ['Completed'];
                base.options = safeLabels.map((lbl, i) => {
                    const ratio = Math.max(0.2, (safeLabels.length - i) / safeLabels.length);
                    return {
                        id: `${dt.id}-opt-${i + 1}`,
                        label: lbl,
                        points: i === 0 ? maxPtsNum : Math.round(maxPtsNum * ratio),
                    };
                });
            }

            if (dt.type === 'expense') {
                base.entries = [];
                base.expenseCategories = [
                    'Food/Dining',
                    'Grocery',
                    'Learning/Tools',
                    'Travel',
                    'Personal',
                    'Other/Bills',
                ];
                base.paymentModes = ['UPI', 'Cash', 'Card'];
            }

            if (dt.type === 'screen_audit') {
                base.subMetrics = [
                    { id: 'scr-learning', label: 'Learning', minutes: 0, productive: true },
                    { id: 'scr-coding', label: 'Coding/Dev', minutes: 0, productive: true },
                    { id: 'scr-social', label: 'Social Media', minutes: 0, productive: false },
                    { id: 'scr-ott', label: 'OTT/Chilling', minutes: 0, productive: false },
                ];
            }

            return base;
        });

        const totalPossiblePoints = Math.max(1, Math.round(allocatedPoints));

        const routine: TrackerRoutine = {
            id: trackerId,
            schemaVersion: 2,
            title: cleanTitle,
            category: category.trim() || 'Custom',
            description:
                description.trim() ||
                `Custom ${compiledTasks.length}-milestone execution tracker.`,
            totalPossiblePoints,
            dashboardConfig: editingTracker?.dashboardConfig || {
                layoutOrder: [
                    'kpi_grid',
                    'area_overview',
                    'donut_ring',
                    'weekly_bars',
                    'milestone_list',
                ],
                primaryMetricLabel: 'Daily Score',
                secondaryMetricLabel: 'Milestones',
                weeklyTrend: [0, 0, 0, 0, 0, 0, 0],
                weeklyLabels: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'Today'],
                ringCenterLabel: 'PTS',
            },
            tasks: compiledTasks,
        };

        onSaveTracker(routine);
        onClose();
    };

    const canSaveTask =
        taskTitle.trim().length > 0 &&
        !isNaN(parseFloat(taskMaxPoints)) &&
        parseFloat(taskMaxPoints) > 0;

    const canCreate = title.trim().length > 0 && draftTasks.length > 0;

    const showTargetFields =
        taskType === 'counter' ||
        taskType === 'timer' ||
        taskType === 'meter' ||
        taskType === 'time_range' ||
        taskType === 'expense';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <Pressable style={styles.backdrop} onPress={onClose} />

                <View style={styles.sheet}>
                    <View style={styles.grabHandle} />

                    <View style={styles.headerRow}>
                        <View>
                            <Text style={styles.eyebrow}>
                                {editingTracker ? 'EDIT CUSTOM SCHEMA' : 'JSON SCHEMA GENERATOR'}
                            </Text>
                            <Text style={styles.sheetTitle}>
                                {editingTracker ? 'Edit Custom Tracker' : 'Create Custom Tracker'}
                            </Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={18} color={PALETTE.softSand} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.pointsBanner}>
                        <View>
                            <Text style={styles.pointsBannerLbl}>ALLOCATED WEIGHT</Text>
                            <Text style={styles.pointsBannerVal}>
                                {Math.round(allocatedPoints)} / 100 pts
                            </Text>
                        </View>
                        <View
                            style={[
                                styles.pointsPill,
                                Math.round(allocatedPoints) === 100 && styles.pointsPillExact,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.pointsPillText,
                                    Math.round(allocatedPoints) === 100 && { color: '#789E8A' },
                                ]}
                            >
                                {Math.round(allocatedPoints) === 100
                                    ? '100-PT BALANCED'
                                    : `${remainingPoints} pts remaining`}
                            </Text>
                        </View>
                    </View>

                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollBody}
                    >
                        <Text style={styles.sectionHeading}>1. TRACKER DETAILS</Text>
                        <TextInput
                            value={title}
                            onChangeText={setTitle}
                            placeholder="Tracker Name (e.g. Gate 2027 Sprint)"
                            placeholderTextColor={PALETTE.warmTaupe}
                            style={styles.input}
                        />

                        <View style={styles.twoColRow}>
                            <TextInput
                                value={category}
                                onChangeText={setCategory}
                                placeholder="Category"
                                placeholderTextColor={PALETTE.warmTaupe}
                                style={[styles.input, { flex: 1 }]}
                            />
                            <TextInput
                                value={description}
                                onChangeText={setDescription}
                                placeholder="Short description..."
                                placeholderTextColor={PALETTE.warmTaupe}
                                style={[styles.input, { flex: 1.6 }]}
                            />
                        </View>

                        {/* Task Composer Header */}
                        <View style={styles.composerHeaderRow}>
                            <Text
                                style={[
                                    styles.sectionHeading,
                                    { marginBottom: 0 },
                                    editingTaskId && { color: PALETTE.copper },
                                ]}
                            >
                                {editingTaskId
                                    ? '2. EDITING SELECTED TASK'
                                    : '2. ADD MILESTONE TASK (ALL 9 TYPES)'}
                            </Text>
                            {editingTaskId && (
                                <TouchableOpacity
                                    onPress={() => resetComposerFields(15)}
                                    style={styles.cancelEditPill}
                                >
                                    <Text style={styles.cancelEditText}>Cancel Edit</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <View
                            style={[
                                styles.composerBox,
                                editingTaskId && styles.composerBoxEditing,
                            ]}
                        >
                            <View style={styles.twoColRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.miniLbl}>SECTION</Text>
                                    <TextInput
                                        value={taskSection}
                                        onChangeText={setTaskSection}
                                        placeholder="Core"
                                        placeholderTextColor={PALETTE.warmTaupe}
                                        style={styles.inputCompact}
                                    />
                                </View>
                                <View style={{ flex: 2 }}>
                                    <Text style={styles.miniLbl}>TASK TITLE</Text>
                                    <TextInput
                                        value={taskTitle}
                                        onChangeText={setTaskTitle}
                                        placeholder="e.g. Daily Spend Limit / Study Window"
                                        placeholderTextColor={PALETTE.warmTaupe}
                                        style={styles.inputCompact}
                                    />
                                </View>
                            </View>

                            <Text style={styles.miniLbl}>INPUT TYPE</Text>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.typeChipsRow}
                            >
                                {ALL_TASK_TYPE_OPTIONS.map((opt) => {
                                    const active = taskType === opt.type;
                                    return (
                                        <TouchableOpacity
                                            key={opt.type}
                                            activeOpacity={0.8}
                                            onPress={() => handleSelectTaskType(opt.type)}
                                            style={[styles.typeChip, active && styles.typeChipActive]}
                                        >
                                            <Text
                                                style={[
                                                    styles.typeChipText,
                                                    active && styles.typeChipTextActive,
                                                ]}
                                            >
                                                {opt.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>

                            {taskType === 'choice' && (
                                <View>
                                    <Text style={styles.miniLbl}>
                                        CHOICE OPTIONS (COMMA-SEPARATED, HIGHEST POINTS FIRST)
                                    </Text>
                                    <TextInput
                                        value={choiceOptionsRaw}
                                        onChangeText={setChoiceOptionsRaw}
                                        placeholder="Option 1, Option 2, Option 3"
                                        placeholderTextColor={PALETTE.warmTaupe}
                                        style={styles.inputCompact}
                                    />
                                </View>
                            )}

                            <View style={styles.threeColRow}>
                                {showTargetFields && (
                                    <>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.miniLbl}>
                                                {taskType === 'expense' ? 'BUDGET (₹)' : 'TARGET'}
                                            </Text>
                                            <TextInput
                                                value={taskTarget}
                                                onChangeText={setTaskTarget}
                                                keyboardType="decimal-pad"
                                                placeholder="3"
                                                placeholderTextColor={PALETTE.warmTaupe}
                                                style={styles.inputCompact}
                                            />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.miniLbl}>UNIT</Text>
                                            <TextInput
                                                value={taskUnit}
                                                onChangeText={setTaskUnit}
                                                placeholder="hrs / sets"
                                                placeholderTextColor={PALETTE.warmTaupe}
                                                style={styles.inputCompact}
                                            />
                                        </View>
                                    </>
                                )}

                                <View style={{ flex: 1 }}>
                                    <Text style={styles.miniLbl}>POINT WEIGHT</Text>
                                    <TextInput
                                        value={taskMaxPoints}
                                        onChangeText={setTaskMaxPoints}
                                        keyboardType="decimal-pad"
                                        placeholder="15"
                                        placeholderTextColor={PALETTE.warmTaupe}
                                        style={styles.inputCompact}
                                    />
                                </View>
                            </View>

                            <TouchableOpacity
                                activeOpacity={0.85}
                                disabled={!canSaveTask}
                                onPress={handleSaveOrAddDraftTask}
                                style={[
                                    styles.addTaskBtn,
                                    editingTaskId && styles.updateTaskBtn,
                                    !canSaveTask && { opacity: 0.45 },
                                ]}
                            >
                                <Ionicons
                                    name={editingTaskId ? 'checkmark-done' : 'add'}
                                    size={16}
                                    color={editingTaskId ? PALETTE.obsidian : PALETTE.softSand}
                                />
                                <Text
                                    style={[
                                        styles.addTaskBtnText,
                                        editingTaskId && {
                                            color: PALETTE.obsidian,
                                            fontWeight: '800',
                                        },
                                    ]}
                                >
                                    {editingTaskId ? 'Update Task' : 'Add Task to Routine'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {draftTasks.length > 0 && (
                            <View style={styles.draftListSection}>
                                <View style={styles.draftListHeader}>
                                    <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
                                        3. ROUTINE TASKS ({draftTasks.length})
                                    </Text>
                                    <Text style={styles.tapHintText}>Tap task to edit</Text>
                                </View>

                                {draftTasks.map((dt) => {
                                    const isBeingEdited = editingTaskId === dt.id;
                                    return (
                                        <TouchableOpacity
                                            key={dt.id}
                                            activeOpacity={0.82}
                                            onPress={() => handleLoadTaskForEdit(dt)}
                                            style={[
                                                styles.draftRow,
                                                isBeingEdited && styles.draftRowEditing,
                                            ]}
                                        >
                                            <View style={{ flex: 1, paddingRight: 8 }}>
                                                <View style={styles.draftTitleRow}>
                                                    <Text style={styles.draftTitle}>{dt.title}</Text>
                                                    {isBeingEdited && (
                                                        <View style={styles.editingBadge}>
                                                            <Text style={styles.editingBadgeText}>
                                                                EDITING
                                                            </Text>
                                                        </View>
                                                    )}
                                                </View>
                                                <Text style={styles.draftMeta}>
                                                    {dt.section} • {dt.type.toUpperCase()} • Target:{' '}
                                                    {dt.target}
                                                    {dt.unit ? ` ${dt.unit}` : ''}
                                                </Text>
                                            </View>

                                            <Text style={styles.draftPts}>{dt.maxPoints} pts</Text>

                                            <TouchableOpacity
                                                onPress={() => handleRemoveDraftTask(dt.id)}
                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                style={styles.removeDraftBtn}
                                            >
                                                <Ionicons
                                                    name="trash-outline"
                                                    size={14}
                                                    color="#E08E85"
                                                />
                                            </TouchableOpacity>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    </ScrollView>

                    <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={!canCreate}
                        onPress={handleCommitRoutine}
                        style={[styles.createBtn, !canCreate && { opacity: 0.4 }]}
                    >
                        <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={PALETTE.obsidian}
                        />
                        <Text style={styles.createBtnText}>
                            {editingTracker
                                ? `Save Changes (${draftTasks.length} Tasks)`
                                : `Generate & Join Tracker (${draftTasks.length} Tasks)`}
                        </Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(5, 8, 10, 0.74)',
    },
    sheet: {
        backgroundColor: '#131A1F',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: Platform.OS === 'ios' ? 34 : 22,
        maxHeight: '90%',
        borderTopWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
    },
    grabHandle: {
        alignSelf: 'center',
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(221, 208, 200, 0.25)',
        marginBottom: 12,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    eyebrow: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 0.9,
    },
    sheetTitle: {
        fontSize: 19,
        fontWeight: '800',
        color: PALETTE.softSand,
        marginTop: 1,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(221, 208, 200, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    pointsBanner: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#0B0F12',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 12,
    },
    pointsBannerLbl: {
        fontSize: 9,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
    },
    pointsBannerVal: {
        fontSize: 16,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginTop: 1,
    },
    pointsPill: {
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: 'rgba(183, 131, 91, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.38)',
    },
    pointsPillExact: {
        backgroundColor: 'rgba(120, 158, 138, 0.16)',
        borderColor: 'rgba(120, 158, 138, 0.4)',
    },
    pointsPillText: {
        fontSize: 10.5,
        fontWeight: '800',
        color: PALETTE.copper,
    },
    scrollBody: { paddingBottom: 14 },
    sectionHeading: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.9,
        marginBottom: 7,
    },
    composerHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 7,
    },
    cancelEditPill: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 7,
        backgroundColor: 'rgba(221, 208, 200, 0.08)',
    },
    cancelEditText: {
        fontSize: 10.5,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
    },
    input: {
        backgroundColor: '#0B0F12',
        borderRadius: 11,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 13.5,
        color: PALETTE.softSand,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
        marginBottom: 9,
    },
    twoColRow: {
        flexDirection: 'row',
        gap: 8,
    },
    threeColRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    composerBox: {
        backgroundColor: '#0F1519',
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 14,
    },
    composerBoxEditing: {
        borderColor: 'rgba(183, 131, 91, 0.55)',
    },
    miniLbl: {
        fontSize: 9,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
        marginBottom: 4,
    },
    inputCompact: {
        backgroundColor: '#0B0F12',
        borderRadius: 9,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 13,
        color: PALETTE.softSand,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
        marginBottom: 9,
    },
    typeChipsRow: {
        gap: 6,
        paddingBottom: 10,
    },
    typeChip: {
        paddingVertical: 6,
        paddingHorizontal: 11,
        borderRadius: 9,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    typeChipActive: {
        backgroundColor: PALETTE.softSand,
        borderColor: PALETTE.softSand,
    },
    typeChipText: {
        fontSize: 11.5,
        fontWeight: '600',
        color: PALETTE.warmTaupe,
    },
    typeChipTextActive: {
        color: PALETTE.obsidian,
        fontWeight: '800',
    },
    addTaskBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: 'rgba(56, 75, 87, 0.45)',
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.2)',
        marginTop: 4,
    },
    updateTaskBtn: {
        backgroundColor: PALETTE.softSand,
        borderColor: PALETTE.softSand,
    },
    addTaskBtnText: {
        fontSize: 12.5,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    draftListSection: {
        marginBottom: 8,
    },
    draftListHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 7,
    },
    tapHintText: {
        fontSize: 10.5,
        color: PALETTE.warmTaupe,
    },
    draftRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 9,
        paddingHorizontal: 11,
        borderRadius: 10,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 7,
    },
    draftRowEditing: {
        borderColor: PALETTE.copper,
        backgroundColor: 'rgba(183, 131, 91, 0.08)',
    },
    draftTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    draftTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    editingBadge: {
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 5,
        backgroundColor: 'rgba(183, 131, 91, 0.2)',
    },
    editingBadgeText: {
        fontSize: 8.5,
        fontWeight: '800',
        color: PALETTE.copper,
    },
    draftMeta: {
        fontSize: 11,
        color: PALETTE.warmTaupe,
        marginTop: 2,
    },
    draftPts: {
        fontSize: 12.5,
        fontWeight: '800',
        color: PALETTE.copper,
        fontVariant: ['tabular-nums'],
        marginRight: 10,
    },
    removeDraftBtn: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: 'rgba(200, 109, 99, 0.14)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    createBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        backgroundColor: PALETTE.copper,
        paddingVertical: 13,
        borderRadius: 13,
        marginTop: 6,
    },
    createBtnText: {
        fontSize: 14,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
});