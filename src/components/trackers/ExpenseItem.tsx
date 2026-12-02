import React, { useMemo, useState } from 'react';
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
import {
    ExpenseEntry,
    PaymentMode,
    TrackerRoutine,
    TrackerTask,
} from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';
import { ProgressBar } from '../ui/ProgressBar';

interface Props {
    task: TrackerTask;
    activeDate: string; // "YYYY-MM-DD"
    trackerHistoryByDate: Record<string, TrackerRoutine>;
    onAddExpense: (
        taskId: string,
        entry: Omit<ExpenseEntry, 'id' | 'timestamp'>
    ) => void;
    onDeleteExpense: (taskId: string, entryId: string) => void;
}

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

export const ExpenseItem: React.FC<Props> = ({
    task,
    activeDate,
    trackerHistoryByDate,
    onAddExpense,
    onDeleteExpense,
}) => {
    const categories = task.expenseCategories || [
        'Food/Dining',
        'Grocery',
        'Learning/Tools',
        'Travel',
        'Personal',
        'Other/Bills',
    ];
    const modes: PaymentMode[] = task.paymentModes || ['UPI', 'Cash', 'Card'];
    const entries = task.entries || [];

    const [drawerVisible, setDrawerVisible] = useState(false);
    const [rollupVisible, setRollupVisible] = useState(false);
    const [amountInput, setAmountInput] = useState('');
    const [whereInput, setWhereInput] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]);
    const [selectedMode, setSelectedMode] = useState<PaymentMode>(modes[0]);

    // Daily Totals
    const ledgerSummary = useMemo(() => {
        let total = 0;
        let upi = 0;
        let cash = 0;
        let card = 0;

        entries.forEach((e) => {
            total += e.amount;
            if (e.mode === 'UPI') upi += e.amount;
            else if (e.mode === 'Cash') cash += e.amount;
            else card += e.amount;
        });

        const isOverBudget = total > task.target;
        const isLogged = entries.length > 0;
        const earnedPoints = isLogged ? (isOverBudget ? 3 : task.pointsPerUnit) : 0;

        return {
            total: Number(total.toFixed(2)),
            upi: Number(upi.toFixed(2)),
            cash: Number(cash.toFixed(2)),
            card: Number(card.toFixed(2)),
            isOverBudget,
            earnedPoints,
        };
    }, [entries, task.target, task.pointsPerUnit]);

    // Active Month Financial Rollup (Aggregated across all dates in YYYY-MM)
    const monthlyRollup = useMemo(() => {
        const monthPrefix = activeDate.slice(0, 7); // e.g., "2026-12"
        const [yearStr, monthStr] = monthPrefix.split('-');
        const monthTitle = `${MONTH_NAMES[Number(monthStr) - 1]} ${yearStr}`;

        let monthTotal = 0;
        let totalTxns = 0;
        let activeSpendDays = 0;
        const modeTotals: Record<PaymentMode, number> = { UPI: 0, Cash: 0, Card: 0 };
        const categoryTotals: Record<string, { amount: number; count: number }> = {};

        categories.forEach((cat) => {
            categoryTotals[cat] = { amount: 0, count: 0 };
        });

        Object.entries(trackerHistoryByDate).forEach(([dateKey, routine]) => {
            if (!dateKey.startsWith(monthPrefix)) return;
            const matchingTask = routine.tasks.find((t) => t.id === task.id);
            const dayEntries =
                dateKey === activeDate ? entries : matchingTask?.entries || [];

            if (dayEntries.length > 0) {
                activeSpendDays += 1;
            }

            dayEntries.forEach((entry) => {
                monthTotal += entry.amount;
                totalTxns += 1;
                modeTotals[entry.mode] = (modeTotals[entry.mode] || 0) + entry.amount;

                if (!categoryTotals[entry.category]) {
                    categoryTotals[entry.category] = { amount: 0, count: 0 };
                }
                categoryTotals[entry.category].amount += entry.amount;
                categoryTotals[entry.category].count += 1;
            });
        });

        const categoryBreakdown = Object.entries(categoryTotals)
            .map(([name, data]) => ({
                name,
                amount: Number(data.amount.toFixed(2)),
                count: data.count,
                percent:
                    monthTotal > 0 ? Math.round((data.amount / monthTotal) * 100) : 0,
            }))
            .sort((a, b) => b.amount - a.amount);

        return {
            monthTitle,
            monthTotal: Number(monthTotal.toFixed(2)),
            totalTxns,
            activeSpendDays,
            dailyAvg:
                activeSpendDays > 0
                    ? Number((monthTotal / activeSpendDays).toFixed(0))
                    : 0,
            upi: Number(modeTotals.UPI.toFixed(2)),
            cash: Number(modeTotals.Cash.toFixed(2)),
            card: Number(modeTotals.Card.toFixed(2)),
            categoryBreakdown,
        };
    }, [activeDate, trackerHistoryByDate, task.id, entries, categories]);

    const handleSaveEntry = () => {
        const parsedAmt = parseFloat(amountInput);
        const trimmedWhere = whereInput.trim();
        if (isNaN(parsedAmt) || parsedAmt <= 0 || !trimmedWhere) return;

        onAddExpense(task.id, {
            amount: Number(parsedAmt.toFixed(2)),
            where: trimmedWhere,
            category: selectedCategory,
            mode: selectedMode,
        });

        setAmountInput('');
        setWhereInput('');
        setDrawerVisible(false);
    };

    const canSubmit =
        !isNaN(parseFloat(amountInput)) &&
        parseFloat(amountInput) > 0 &&
        whereInput.trim().length > 0;

    return (
        <GlassCard style={styles.card}>
            {/* Top Header */}
            <View style={styles.headerRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.title}>{task.title}</Text>
                    {task.note && <Text style={styles.note}>{task.note}</Text>}
                </View>
                <View style={styles.pointsTag}>
                    <Text style={styles.pointsTagText}>+{ledgerSummary.earnedPoints} pts</Text>
                </View>
            </View>

            {/* Main Spend Metric & Action Buttons */}
            <View style={styles.totalRow}>
                <View>
                    <Text style={styles.totalLabel}>TOTAL SPENT</Text>
                    <Text
                        style={[
                            styles.totalAmount,
                            ledgerSummary.isOverBudget && { color: '#D97B72' },
                        ]}
                    >
                        ₹{ledgerSummary.total.toLocaleString('en-IN')}
                        <Text style={styles.budgetLimit}> / ₹{task.target}</Text>
                    </Text>
                </View>

                <View style={styles.headerActionsGroup}>
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setRollupVisible(true)}
                        style={styles.monthRollupBtn}
                    >
                        <Ionicons
                            name="stats-chart-outline"
                            size={14}
                            color={PALETTE.softSand}
                        />
                        <Text style={styles.monthRollupBtnText}>Month</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setDrawerVisible(true)}
                        style={styles.addSpendBtn}
                    >
                        <Ionicons name="add" size={17} color={PALETTE.obsidian} />
                        <Text style={styles.addSpendBtnText}>Log Spend</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* UPI vs Cash Split Strip */}
            <View style={styles.splitStrip}>
                <View style={styles.splitCell}>
                    <View style={styles.splitTop}>
                        <View style={[styles.modeDot, { backgroundColor: PALETTE.copper }]} />
                        <Text style={styles.splitLabel}>UPI</Text>
                    </View>
                    <Text style={styles.splitValue}>₹{ledgerSummary.upi}</Text>
                </View>

                <View style={styles.splitDivider} />

                <View style={styles.splitCell}>
                    <View style={styles.splitTop}>
                        <View style={[styles.modeDot, { backgroundColor: '#789E8A' }]} />
                        <Text style={styles.splitLabel}>CASH</Text>
                    </View>
                    <Text style={styles.splitValue}>₹{ledgerSummary.cash}</Text>
                </View>

                {ledgerSummary.card > 0 && (
                    <>
                        <View style={styles.splitDivider} />
                        <View style={styles.splitCell}>
                            <View style={styles.splitTop}>
                                <View style={[styles.modeDot, { backgroundColor: PALETTE.softSand }]} />
                                <Text style={styles.splitLabel}>CARD</Text>
                            </View>
                            <Text style={styles.splitValue}>₹{ledgerSummary.card}</Text>
                        </View>
                    </>
                )}
            </View>

            {/* Itemized Expense Entries List */}
            {entries.length === 0 ? (
                <View style={styles.emptyLedgerBox}>
                    <Text style={styles.emptyLedgerText}>
                        No expenses logged for this date. Tap "Log Spend" to record an entry.
                    </Text>
                </View>
            ) : (
                <View style={styles.entriesList}>
                    {entries.map((entry, idx) => (
                        <View
                            key={entry.id}
                            style={[
                                styles.entryRow,
                                idx === entries.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 },
                            ]}
                        >
                            <View style={{ flex: 1, paddingRight: 8 }}>
                                <Text style={styles.entryWhere}>{entry.where}</Text>
                                <View style={styles.entryMetaRow}>
                                    <Text style={styles.entryCategory}>{entry.category}</Text>
                                    <Text style={styles.entryDot}>•</Text>
                                    <Text
                                        style={[
                                            styles.entryModeBadge,
                                            entry.mode === 'Cash' && { color: '#8FA89B' },
                                        ]}
                                    >
                                        {entry.mode}
                                    </Text>
                                    <Text style={styles.entryDot}>•</Text>
                                    <Text style={styles.entryTime}>{entry.timestamp}</Text>
                                </View>
                            </View>

                            <Text style={styles.entryAmount}>₹{entry.amount}</Text>

                            <TouchableOpacity
                                onPress={() => onDeleteExpense(task.id, entry.id)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                style={styles.deleteEntryBtn}
                            >
                                <Ionicons name="close" size={15} color={PALETTE.warmTaupe} />
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>
            )}

            {/* SHEET 1: LOG EXPENSE BOTTOM DRAWER */}
            <Modal
                visible={drawerVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setDrawerVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.drawerOverlay}
                >
                    <Pressable
                        style={styles.drawerBackdrop}
                        onPress={() => setDrawerVisible(false)}
                    />

                    <View style={styles.bottomDrawerSheet}>
                        <View style={styles.grabHandle} />

                        <View style={styles.drawerHeader}>
                            <Text style={styles.drawerTitle}>Log Expense Entry</Text>
                            <TouchableOpacity
                                onPress={() => setDrawerVisible(false)}
                                style={styles.drawerCloseBtn}
                            >
                                <Ionicons name="close" size={18} color={PALETTE.softSand} />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.fieldLabel}>AMOUNT (INR)</Text>
                        <View style={styles.amountInputBox}>
                            <Text style={styles.currencySymbol}>₹</Text>
                            <TextInput
                                value={amountInput}
                                onChangeText={setAmountInput}
                                keyboardType="decimal-pad"
                                placeholder="0"
                                placeholderTextColor="rgba(158, 147, 142, 0.45)"
                                autoFocus
                                style={styles.amountInput}
                            />
                        </View>

                        <Text style={styles.fieldLabel}>SPENT AT / ITEM DESCRIPTION</Text>
                        <TextInput
                            value={whereInput}
                            onChangeText={setWhereInput}
                            placeholder="e.g. Metro Card, Lunch Thali, Notebook..."
                            placeholderTextColor={PALETTE.warmTaupe}
                            style={styles.textInput}
                        />

                        <Text style={styles.fieldLabel}>PAYMENT MODE</Text>
                        <View style={styles.modeSelectorRow}>
                            {modes.map((m) => {
                                const active = selectedMode === m;
                                return (
                                    <TouchableOpacity
                                        key={m}
                                        activeOpacity={0.8}
                                        onPress={() => setSelectedMode(m)}
                                        style={[styles.modeBtn, active && styles.modeBtnActive]}
                                    >
                                        <Ionicons
                                            name={
                                                m === 'UPI'
                                                    ? 'qr-code-outline'
                                                    : m === 'Cash'
                                                        ? 'cash-outline'
                                                        : 'card-outline'
                                            }
                                            size={15}
                                            color={active ? PALETTE.obsidian : PALETTE.softSand}
                                        />
                                        <Text
                                            style={[
                                                styles.modeBtnText,
                                                active && styles.modeBtnTextActive,
                                            ]}
                                        >
                                            {m}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <Text style={styles.fieldLabel}>CATEGORY</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.catChipsRow}
                        >
                            {categories.map((cat) => {
                                const active = selectedCategory === cat;
                                return (
                                    <TouchableOpacity
                                        key={cat}
                                        activeOpacity={0.8}
                                        onPress={() => setSelectedCategory(cat)}
                                        style={[styles.catChip, active && styles.catChipActive]}
                                    >
                                        <Text
                                            style={[
                                                styles.catChipText,
                                                active && styles.catChipTextActive,
                                            ]}
                                        >
                                            {cat}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        <TouchableOpacity
                            activeOpacity={0.85}
                            disabled={!canSubmit}
                            onPress={handleSaveEntry}
                            style={[
                                styles.saveDrawerBtn,
                                !canSubmit && styles.saveDrawerBtnDisabled,
                            ]}
                        >
                            <Text style={styles.saveDrawerBtnText}>
                                Add ₹{amountInput || '0'} ({selectedMode})
                            </Text>
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* SHEET 2: MONTHLY FINANCIAL ROLLUP BOTTOM DRAWER */}
            <Modal
                visible={rollupVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setRollupVisible(false)}
            >
                <View style={styles.drawerOverlay}>
                    <Pressable
                        style={styles.drawerBackdrop}
                        onPress={() => setRollupVisible(false)}
                    />

                    <View style={[styles.bottomDrawerSheet, { maxHeight: '85%' }]}>
                        <View style={styles.grabHandle} />

                        <View style={styles.drawerHeader}>
                            <View>
                                <Text style={styles.rollupEyebrow}>MONTHLY FINANCIAL ROLLUP</Text>
                                <Text style={styles.drawerTitle}>{monthlyRollup.monthTitle}</Text>
                            </View>
                            <TouchableOpacity
                                onPress={() => setRollupVisible(false)}
                                style={styles.drawerCloseBtn}
                            >
                                <Ionicons name="close" size={18} color={PALETTE.softSand} />
                            </TouchableOpacity>
                        </View>

                        {/* Monthly Total & Key Metrics */}
                        <View style={styles.rollupHeroBox}>
                            <View>
                                <Text style={styles.totalLabel}>CUMULATIVE MONTHLY SPEND</Text>
                                <Text style={styles.rollupBigTotal}>
                                    ₹{monthlyRollup.monthTotal.toLocaleString('en-IN')}
                                </Text>
                            </View>
                            <View style={styles.rollupMetaRight}>
                                <Text style={styles.rollupMetaVal}>
                                    {monthlyRollup.totalTxns} entries
                                </Text>
                                <Text style={styles.rollupMetaSub}>
                                    Avg ₹{monthlyRollup.dailyAvg}/active day
                                </Text>
                            </View>
                        </View>

                        {/* Payment Mode Breakdown */}
                        <Text style={styles.fieldLabel}>PAYMENT MODE BREAKDOWN</Text>
                        <View style={styles.splitStrip}>
                            <View style={styles.splitCell}>
                                <View style={styles.splitTop}>
                                    <View
                                        style={[styles.modeDot, { backgroundColor: PALETTE.copper }]}
                                    />
                                    <Text style={styles.splitLabel}>UPI</Text>
                                </View>
                                <Text style={styles.splitValue}>
                                    ₹{monthlyRollup.upi.toLocaleString('en-IN')}
                                </Text>
                            </View>

                            <View style={styles.splitDivider} />

                            <View style={styles.splitCell}>
                                <View style={styles.splitTop}>
                                    <View style={[styles.modeDot, { backgroundColor: '#789E8A' }]} />
                                    <Text style={styles.splitLabel}>CASH</Text>
                                </View>
                                <Text style={styles.splitValue}>
                                    ₹{monthlyRollup.cash.toLocaleString('en-IN')}
                                </Text>
                            </View>

                            <View style={styles.splitDivider} />

                            <View style={styles.splitCell}>
                                <View style={styles.splitTop}>
                                    <View
                                        style={[styles.modeDot, { backgroundColor: PALETTE.softSand }]}
                                    />
                                    <Text style={styles.splitLabel}>CARD</Text>
                                </View>
                                <Text style={styles.splitValue}>
                                    ₹{monthlyRollup.card.toLocaleString('en-IN')}
                                </Text>
                            </View>
                        </View>

                        {/* Category Breakdown List */}
                        <Text style={[styles.fieldLabel, { marginTop: 6 }]}>
                            SPEND BY CATEGORY
                        </Text>
                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            style={styles.rollupCatScroll}
                        >
                            {monthlyRollup.categoryBreakdown.map((cat) => (
                                <View key={cat.name} style={styles.rollupCatRow}>
                                    <View style={styles.rollupCatTop}>
                                        <View style={styles.rollupCatLeft}>
                                            <Text style={styles.rollupCatName}>{cat.name}</Text>
                                            <Text style={styles.rollupCatCount}>
                                                ({cat.count} {cat.count === 1 ? 'item' : 'items'})
                                            </Text>
                                        </View>
                                        <Text style={styles.rollupCatAmt}>
                                            ₹{cat.amount.toLocaleString('en-IN')}{' '}
                                            <Text style={styles.rollupCatPct}>({cat.percent}%)</Text>
                                        </Text>
                                    </View>
                                    <ProgressBar
                                        progress={cat.percent}
                                        height={5}
                                        color={cat.amount > 0 ? PALETTE.copper : PALETTE.steelSlate}
                                    />
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </GlassCard>
    );
};

const styles = StyleSheet.create({
    card: { marginBottom: 14 },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 14,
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
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    totalLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.9,
    },
    totalAmount: {
        fontSize: 24,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginTop: 2,
    },
    budgetLimit: {
        fontSize: 13,
        fontWeight: '500',
        color: PALETTE.warmTaupe,
    },
    headerActionsGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    monthRollupBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#0F1519',
        paddingVertical: 9,
        paddingHorizontal: 11,
        borderRadius: 11,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
    },
    monthRollupBtnText: {
        fontSize: 12.5,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    addSpendBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: PALETTE.copper,
        paddingVertical: 9,
        paddingHorizontal: 13,
        borderRadius: 11,
    },
    addSpendBtnText: {
        fontSize: 13,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
    splitStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0F1519',
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 12,
    },
    splitCell: { flex: 1 },
    splitTop: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    modeDot: { width: 6, height: 6, borderRadius: 3 },
    splitLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.7,
    },
    splitValue: {
        fontSize: 15,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginTop: 2,
    },
    splitDivider: {
        width: 1,
        height: 26,
        backgroundColor: 'rgba(221, 208, 200, 0.1)',
        marginHorizontal: 10,
    },
    emptyLedgerBox: {
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: 'rgba(13, 17, 20, 0.4)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.06)',
    },
    emptyLedgerText: {
        fontSize: 12,
        color: PALETTE.warmTaupe,
    },
    entriesList: {
        marginTop: 2,
    },
    entryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(221, 208, 200, 0.08)',
    },
    entryWhere: {
        fontSize: 13.5,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    entryMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        marginTop: 2,
    },
    entryCategory: { fontSize: 11, color: PALETTE.warmTaupe, fontWeight: '600' },
    entryDot: { fontSize: 10, color: PALETTE.warmTaupe },
    entryModeBadge: { fontSize: 11, color: PALETTE.copper, fontWeight: '700' },
    entryTime: { fontSize: 11, color: PALETTE.warmTaupe },
    entryAmount: {
        fontSize: 14,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginRight: 10,
    },
    deleteEntryBtn: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(221, 208, 200, 0.07)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    drawerOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    drawerBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(5, 8, 10, 0.72)',
    },
    bottomDrawerSheet: {
        backgroundColor: '#131A1F',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: Platform.OS === 'ios' ? 34 : 22,
        borderTopWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
    },
    grabHandle: {
        alignSelf: 'center',
        width: 38,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(221, 208, 200, 0.25)',
        marginBottom: 14,
    },
    drawerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    drawerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: PALETTE.softSand,
    },
    drawerCloseBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(221, 208, 200, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    fieldLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.9,
        marginBottom: 7,
    },
    amountInputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0B0F12',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.45)',
        marginBottom: 14,
    },
    currencySymbol: {
        fontSize: 22,
        fontWeight: '800',
        color: PALETTE.copper,
        marginRight: 6,
    },
    amountInput: {
        flex: 1,
        fontSize: 24,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        paddingVertical: 0,
    },
    textInput: {
        backgroundColor: '#0B0F12',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 11,
        fontSize: 14,
        color: PALETTE.softSand,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
        marginBottom: 14,
    },
    modeSelectorRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 14,
    },
    modeBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 11,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    modeBtnActive: {
        backgroundColor: PALETTE.copper,
        borderColor: PALETTE.copper,
    },
    modeBtnText: {
        fontSize: 13,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    modeBtnTextActive: {
        color: PALETTE.obsidian,
        fontWeight: '800',
    },
    catChipsRow: {
        gap: 8,
        paddingBottom: 18,
    },
    catChip: {
        paddingVertical: 7,
        paddingHorizontal: 13,
        borderRadius: 10,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    catChipActive: {
        backgroundColor: PALETTE.softSand,
        borderColor: PALETTE.softSand,
    },
    catChipText: {
        fontSize: 12,
        fontWeight: '600',
        color: PALETTE.warmTaupe,
    },
    catChipTextActive: {
        color: PALETTE.obsidian,
        fontWeight: '800',
    },
    saveDrawerBtn: {
        backgroundColor: PALETTE.copper,
        paddingVertical: 14,
        borderRadius: 13,
        alignItems: 'center',
    },
    saveDrawerBtnDisabled: {
        opacity: 0.4,
    },
    saveDrawerBtnText: {
        fontSize: 14.5,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
    // Monthly Rollup Sheet Styles
    rollupEyebrow: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 0.9,
        marginBottom: 2,
    },
    rollupHeroBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#0B0F12',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.3)',
        marginBottom: 14,
    },
    rollupBigTotal: {
        fontSize: 26,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
        marginTop: 2,
    },
    rollupMetaRight: {
        alignItems: 'flex-end',
    },
    rollupMetaVal: {
        fontSize: 13,
        fontWeight: '700',
        color: PALETTE.copper,
    },
    rollupMetaSub: {
        fontSize: 11,
        color: PALETTE.warmTaupe,
        marginTop: 2,
    },
    rollupCatScroll: {
        maxHeight: 230,
    },
    rollupCatRow: {
        marginBottom: 12,
    },
    rollupCatTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    rollupCatLeft: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 6,
    },
    rollupCatName: {
        fontSize: 13,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    rollupCatCount: {
        fontSize: 11,
        color: PALETTE.warmTaupe,
    },
    rollupCatAmt: {
        fontSize: 13,
        fontWeight: '800',
        color: PALETTE.softSand,
        fontVariant: ['tabular-nums'],
    },
    rollupCatPct: {
        fontSize: 11,
        fontWeight: '600',
        color: PALETTE.warmTaupe,
    },
});