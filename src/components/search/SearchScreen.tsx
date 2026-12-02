import React, { useMemo, useState } from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { TrackerRoutine, TrackerTask } from '../../types/tracker';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';

interface SearchScreenProps {
    allAvailableTrackers: TrackerRoutine[];
    joinedTrackerIds: string[];
    onJoinTracker: (trackerId: string) => void;
    onOpenJoinedTracker: (trackerId: string, initialSection?: string) => void;
}

const QUICK_KEYWORDS = ['365', 'Workout', 'Python', 'Hydration', 'Aptitude', 'Fullstack'];

export const SearchScreen: React.FC<SearchScreenProps> = ({
    allAvailableTrackers,
    joinedTrackerIds,
    onJoinTracker,
    onOpenJoinedTracker,
}) => {
    const [query, setQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [previewTracker, setPreviewTracker] = useState<TrackerRoutine | null>(null);

    const categories = useMemo(() => {
        const uniqueCats = Array.from(
            new Set(allAvailableTrackers.map((t) => t.category))
        );
        return ['All', ...uniqueCats];
    }, [allAvailableTrackers]);

    const searchResults = useMemo(() => {
        const trimmed = query.trim().toLowerCase();

        return allAvailableTrackers
            .filter((tracker) => {
                if (selectedCategory !== 'All' && tracker.category !== selectedCategory) {
                    return false;
                }
                if (!trimmed) return true;

                const inTitle = tracker.title.toLowerCase().includes(trimmed);
                const inDesc = tracker.description.toLowerCase().includes(trimmed);
                const inCat = tracker.category.toLowerCase().includes(trimmed);
                const inTasks = tracker.tasks.some(
                    (t) =>
                        t.title.toLowerCase().includes(trimmed) ||
                        (t.section && t.section.toLowerCase().includes(trimmed)) ||
                        (t.unit && t.unit.toLowerCase().includes(trimmed)) ||
                        (t.note && t.note.toLowerCase().includes(trimmed))
                );

                return inTitle || inDesc || inCat || inTasks;
            })
            .map((tracker) => {
                const matchedTasks: TrackerTask[] = trimmed
                    ? tracker.tasks.filter(
                        (t) =>
                            t.title.toLowerCase().includes(trimmed) ||
                            (t.section && t.section.toLowerCase().includes(trimmed)) ||
                            (t.unit && t.unit.toLowerCase().includes(trimmed)) ||
                            (t.note && t.note.toLowerCase().includes(trimmed))
                    )
                    : [];
                return { tracker, matchedTasks };
            });
    }, [allAvailableTrackers, query, selectedCategory]);

    const isPreviewJoined = previewTracker
        ? joinedTrackerIds.includes(previewTracker.id)
        : false;

    const handleJoinAction = () => {
        if (!previewTracker) return;
        if (!isPreviewJoined) {
            onJoinTracker(previewTracker.id);
        }
        const targetId = previewTracker.id;
        setPreviewTracker(null);
        onOpenJoinedTracker(targetId);
    };

    return (
        <View style={styles.wrapper}>
            {/* Header */}
            <View style={styles.headerBlock}>
                <Text style={styles.pageTitle}>Discover & Join</Text>
                <Text style={styles.pageSub}>
                    Tap any tracker to preview details and download to your Home screen
                </Text>
            </View>

            {/* Glassmorphic Search Input */}
            <View style={styles.searchOuterShell}>
                <BlurView intensity={45} tint="dark" style={styles.searchBlur}>
                    <View style={styles.searchInner}>
                        <Ionicons name="search" size={19} color={PALETTE.copper} />
                        <TextInput
                            value={query}
                            onChangeText={setQuery}
                            placeholder="Search trackers, tasks, units (e.g. Python, km)..."
                            placeholderTextColor={PALETTE.warmTaupe}
                            style={styles.searchInput}
                            returnKeyType="search"
                        />
                        {query.length > 0 && (
                            <TouchableOpacity
                                onPress={() => setQuery('')}
                                style={styles.clearCircle}
                            >
                                <Ionicons name="close" size={14} color={PALETTE.obsidian} />
                            </TouchableOpacity>
                        )}
                    </View>
                </BlurView>
            </View>

            {/* Category Pills */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScroll}
            >
                {categories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                        <TouchableOpacity
                            key={cat}
                            activeOpacity={0.8}
                            onPress={() => setSelectedCategory(cat)}
                            style={[styles.catPill, active && styles.catPillActive]}
                        >
                            <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                                {cat}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* Quick Discovery Keywords */}
            {query.trim().length === 0 && (
                <View style={styles.quickTagsSection}>
                    <Text style={styles.quickLabel}>POPULAR TEMPLATES</Text>
                    <View style={styles.quickTagsWrap}>
                        {QUICK_KEYWORDS.map((kw) => (
                            <TouchableOpacity
                                key={kw}
                                activeOpacity={0.8}
                                onPress={() => setQuery(kw)}
                                style={styles.quickChip}
                            >
                                <Ionicons name="sparkles-outline" size={12} color={PALETTE.copper} />
                                <Text style={styles.quickChipText}>{kw}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            )}

            {/* Results Count */}
            <View style={styles.resultsMetaRow}>
                <Text style={styles.resultsMetaTitle}>Available Trackers</Text>
                <Text style={styles.resultsCountBadge}>{searchResults.length} JSON Files</Text>
            </View>

            {/* Search Results List */}
            {searchResults.length === 0 ? (
                <GlassCard style={styles.emptyCard}>
                    <Ionicons name="file-tray-outline" size={38} color={PALETTE.warmTaupe} />
                    <Text style={styles.emptyTitle}>No Matching Tracker</Text>
                    <Text style={styles.emptySub}>
                        "{query}" se koi JSON file match nahi hui.
                    </Text>
                </GlassCard>
            ) : (
                searchResults.map(({ tracker, matchedTasks }) => {
                    const alreadyJoined = joinedTrackerIds.includes(tracker.id);
                    return (
                        <TouchableOpacity
                            key={tracker.id}
                            activeOpacity={0.88}
                            onPress={() => setPreviewTracker(tracker)}
                        >
                            <GlassCard variant="elevated" style={styles.resultCard}>
                                <View style={styles.resultTopRow}>
                                    <View style={styles.resultMeta}>
                                        <View style={styles.tagRow}>
                                            <Text style={styles.categoryTag}>
                                                {tracker.category.toUpperCase()}
                                            </Text>
                                            <Text style={styles.taskCountDot}>
                                                • {tracker.tasks.length} tasks
                                            </Text>
                                        </View>
                                        <Text style={styles.resultTitle}>{tracker.title}</Text>
                                        <Text style={styles.resultDesc} numberOfLines={2}>
                                            {tracker.description}
                                        </Text>
                                    </View>

                                    <View
                                        style={[
                                            styles.statusBadgePill,
                                            alreadyJoined && styles.statusBadgeJoined,
                                        ]}
                                    >
                                        <Ionicons
                                            name={alreadyJoined ? 'checkmark-circle' : 'add-circle-outline'}
                                            size={15}
                                            color={alreadyJoined ? '#789E8A' : PALETTE.copper}
                                        />
                                        <Text
                                            style={[
                                                styles.statusBadgeText,
                                                alreadyJoined && { color: '#789E8A' },
                                            ]}
                                        >
                                            {alreadyJoined ? 'Joined' : 'Preview'}
                                        </Text>
                                    </View>
                                </View>

                                {matchedTasks.length > 0 && (
                                    <View style={styles.matchedTasksBox}>
                                        <Text style={styles.matchedHeading}>
                                            MATCHED TASKS ({matchedTasks.length}):
                                        </Text>
                                        <View style={styles.matchedChipsRow}>
                                            {matchedTasks.map((mt) => (
                                                <View key={mt.id} style={styles.matchedTaskChip}>
                                                    <Text style={styles.matchedTaskText}>{mt.title}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}
                            </GlassCard>
                        </TouchableOpacity>
                    );
                })
            )}

            {/* FLOATING GLASS PREVIEW & JOIN MODAL */}
            <Modal
                visible={!!previewTracker}
                transparent
                animationType="fade"
                onRequestClose={() => setPreviewTracker(null)}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={() => setPreviewTracker(null)}
                >
                    <Pressable style={styles.modalGlassShell} onPress={() => { }}>
                        <View style={styles.modalOrbCopper} />
                        <View style={styles.modalOrbSlate} />

                        <BlurView intensity={65} tint="dark" style={styles.modalBlur}>
                            <LinearGradient
                                colors={[
                                    'rgba(56, 75, 87, 0.36)',
                                    'rgba(18, 32, 41, 0.78)',
                                    'rgba(13, 17, 20, 0.92)',
                                ]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.modalGradient}
                            >
                                {previewTracker && (
                                    <>
                                        {/* Top Row: Category Pill + Top-Right Close (×) Icon */}
                                        <View style={styles.modalHeaderRow}>
                                            <View style={styles.modalCategoryBadge}>
                                                <Text style={styles.modalCategoryText}>
                                                    {previewTracker.category.toUpperCase()}
                                                </Text>
                                            </View>

                                            <TouchableOpacity
                                                activeOpacity={0.8}
                                                onPress={() => setPreviewTracker(null)}
                                                style={styles.closeIconBtn}
                                            >
                                                <Ionicons
                                                    name="close"
                                                    size={20}
                                                    color={PALETTE.softSand}
                                                />
                                            </TouchableOpacity>
                                        </View>

                                        {/* Tracker Title & Description */}
                                        <Text style={styles.modalTitle}>{previewTracker.title}</Text>
                                        <Text style={styles.modalDesc}>
                                            {previewTracker.description}
                                        </Text>

                                        {/* Quick Stats Bar */}
                                        <View style={styles.modalStatsStrip}>
                                            <View style={styles.modalStatItem}>
                                                <Text style={styles.modalStatVal}>
                                                    {previewTracker.tasks.length}
                                                </Text>
                                                <Text style={styles.modalStatLbl}>Tasks</Text>
                                            </View>
                                            <View style={styles.modalStatDivider} />
                                            <View style={styles.modalStatItem}>
                                                <Text style={styles.modalStatVal}>
                                                    {previewTracker.totalPossiblePoints}
                                                </Text>
                                                <Text style={styles.modalStatLbl}>Max Pts</Text>
                                            </View>
                                            <View style={styles.modalStatDivider} />
                                            <View style={styles.modalStatItem}>
                                                <Text style={styles.modalStatVal}>JSON</Text>
                                                <Text style={styles.modalStatLbl}>Offline Ready</Text>
                                            </View>
                                        </View>

                                        {/* Included Tasks Scrollable List */}
                                        <Text style={styles.modalTasksHeading}>
                                            INCLUDED MILESTONES
                                        </Text>
                                        <ScrollView
                                            style={styles.modalTasksScroll}
                                            showsVerticalScrollIndicator={false}
                                        >
                                            {previewTracker.tasks.map((t) => (
                                                <View key={t.id} style={styles.modalTaskRow}>
                                                    <View style={styles.modalTaskDot} />
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.modalTaskTitle}>{t.title}</Text>
                                                        <Text style={styles.modalTaskSub}>
                                                            {t.section ? `${t.section} • ` : ''}
                                                            Target: {t.target} {t.unit || 'done'}
                                                        </Text>
                                                    </View>
                                                    <Text style={styles.modalTaskType}>
                                                        {t.type.toUpperCase()}
                                                    </Text>
                                                </View>
                                            ))}
                                        </ScrollView>

                                        {/* Join & Download CTA Button */}
                                        <TouchableOpacity
                                            activeOpacity={0.85}
                                            onPress={handleJoinAction}
                                            style={[
                                                styles.joinCtaBtn,
                                                isPreviewJoined && styles.joinCtaBtnJoined,
                                            ]}
                                        >
                                            <Ionicons
                                                name={
                                                    isPreviewJoined
                                                        ? 'checkmark-done-circle'
                                                        : 'download-outline'
                                                }
                                                size={20}
                                                color={PALETTE.obsidian}
                                            />
                                            <Text style={styles.joinCtaText}>
                                                {isPreviewJoined
                                                    ? 'Joined ✓ • Open Tracker'
                                                    : 'Join & Download to Home'}
                                            </Text>
                                        </TouchableOpacity>
                                    </>
                                )}
                            </LinearGradient>
                        </BlurView>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: { flex: 1 },
    headerBlock: { marginBottom: 14 },
    pageTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: PALETTE.softSand,
        letterSpacing: -0.4,
    },
    pageSub: { fontSize: 12, color: PALETTE.warmTaupe, marginTop: 2 },
    searchOuterShell: {
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.28)',
        borderColor: 'rgba(221, 208, 200, 0.12)',
        marginBottom: 14,
    },
    searchBlur: { width: '100%' },
    searchInner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 11,
        backgroundColor: 'rgba(18, 32, 41, 0.65)',
        gap: 10,
    },
    searchInput: { flex: 1, fontSize: 14, color: PALETTE.softSand, paddingVertical: 0 },
    clearCircle: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: PALETTE.warmTaupe,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryScroll: { gap: 8, paddingBottom: 14 },
    catPill: {
        paddingVertical: 7,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: 'rgba(18, 32, 41, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    catPillActive: { backgroundColor: PALETTE.copper, borderColor: PALETTE.copper },
    catPillText: { fontSize: 12, fontWeight: '600', color: PALETTE.warmTaupe },
    catPillTextActive: { color: PALETTE.obsidian, fontWeight: '800' },
    quickTagsSection: { marginBottom: 18 },
    quickLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 1,
        marginBottom: 8,
    },
    quickTagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    quickChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 6,
        paddingHorizontal: 11,
        borderRadius: 12,
        backgroundColor: 'rgba(13, 17, 20, 0.5)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.28)',
    },
    quickChipText: { fontSize: 12, fontWeight: '600', color: PALETTE.softSand },
    resultsMetaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    resultsMetaTitle: { fontSize: 15, fontWeight: '700', color: PALETTE.softSand },
    resultsCountBadge: { fontSize: 11.5, fontWeight: '700', color: PALETTE.copper },
    resultCard: { marginBottom: 14 },
    resultTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    resultMeta: { flex: 1, paddingRight: 10 },
    tagRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    categoryTag: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 1.1,
    },
    taskCountDot: { fontSize: 11, color: PALETTE.warmTaupe, fontWeight: '600' },
    resultTitle: {
        fontSize: 17.5,
        fontWeight: '800',
        color: PALETTE.softSand,
        marginTop: 4,
    },
    resultDesc: {
        fontSize: 12.5,
        color: PALETTE.warmTaupe,
        marginTop: 3,
        lineHeight: 18,
    },
    statusBadgePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 12,
        backgroundColor: 'rgba(13, 17, 20, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.35)',
    },
    statusBadgeJoined: {
        borderColor: 'rgba(120, 158, 138, 0.45)',
        backgroundColor: 'rgba(120, 158, 138, 0.14)',
    },
    statusBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: PALETTE.copper,
    },
    matchedTasksBox: {
        backgroundColor: 'rgba(13, 17, 20, 0.48)',
        borderRadius: 12,
        padding: 10,
        marginTop: 12,
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.25)',
    },
    matchedHeading: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 0.8,
        marginBottom: 6,
    },
    matchedChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    matchedTaskChip: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 8,
        backgroundColor: 'rgba(56, 75, 87, 0.45)',
    },
    matchedTaskText: { fontSize: 11, fontWeight: '600', color: PALETTE.softSand },
    emptyCard: { alignItems: 'center', paddingVertical: 40 },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: PALETTE.softSand,
        marginTop: 12,
    },
    emptySub: {
        fontSize: 12.5,
        color: PALETTE.warmTaupe,
        textAlign: 'center',
        marginTop: 5,
    },
    // Floating Join Modal
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(5, 8, 10, 0.78)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 18,
    },
    modalGlassShell: {
        width: '100%',
        maxWidth: 400,
        maxHeight: '82%',
        borderRadius: 28,
        overflow: 'hidden',
        borderWidth: 1,
        borderTopColor: 'rgba(221, 208, 200, 0.35)',
        borderLeftColor: 'rgba(221, 208, 200, 0.2)',
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    modalOrbCopper: {
        position: 'absolute',
        top: -40,
        right: -30,
        width: 170,
        height: 170,
        borderRadius: 85,
        backgroundColor: 'rgba(183, 131, 91, 0.24)',
    },
    modalOrbSlate: {
        position: 'absolute',
        bottom: -40,
        left: -30,
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: 'rgba(56, 75, 87, 0.35)',
    },
    modalBlur: { width: '100%' },
    modalGradient: { padding: 20 },
    modalHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    modalCategoryBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
        backgroundColor: 'rgba(183, 131, 91, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.45)',
    },
    modalCategoryText: {
        fontSize: 10.5,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 1,
    },
    closeIconBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: 'rgba(221, 208, 200, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: PALETTE.softSand,
    },
    modalDesc: {
        fontSize: 13,
        color: PALETTE.warmTaupe,
        marginTop: 4,
        lineHeight: 19,
        marginBottom: 14,
    },
    modalStatsStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(13, 17, 20, 0.52)',
        borderRadius: 14,
        paddingVertical: 10,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
    },
    modalStatItem: { flex: 1, alignItems: 'center' },
    modalStatDivider: {
        width: 1,
        height: 22,
        backgroundColor: 'rgba(221, 208, 200, 0.14)',
    },
    modalStatVal: { fontSize: 15, fontWeight: '800', color: PALETTE.softSand },
    modalStatLbl: { fontSize: 10.5, color: PALETTE.warmTaupe, marginTop: 1 },
    modalTasksHeading: {
        fontSize: 10.5,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 1,
        marginBottom: 8,
    },
    modalTasksScroll: {
        maxHeight: 200,
        marginBottom: 16,
    },
    modalTaskRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(13, 17, 20, 0.45)',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.08)',
        marginBottom: 7,
    },
    modalTaskDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: PALETTE.copper,
    },
    modalTaskTitle: { fontSize: 13.5, fontWeight: '700', color: PALETTE.softSand },
    modalTaskSub: { fontSize: 11, color: PALETTE.warmTaupe, marginTop: 1 },
    modalTaskType: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.copper,
        backgroundColor: 'rgba(183, 131, 91, 0.14)',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
    },
    joinCtaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: PALETTE.copper,
        paddingVertical: 14,
        borderRadius: 15,
    },
    joinCtaBtnJoined: {
        backgroundColor: '#789E8A',
    },
    joinCtaText: {
        fontSize: 14.5,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
});