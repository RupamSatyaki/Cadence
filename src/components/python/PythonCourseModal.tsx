import React, { useEffect, useMemo, useState } from 'react';
import {
    Linking,
    Modal,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { PythonDayModule, PythonMCQ } from '../../types/pythonCourse';
import { PALETTE } from '../../constants/theme';
import { GlassCard } from '../ui/GlassCard';
import { ProgressBar } from '../ui/ProgressBar';

export interface PythonDayProgress {
    day: number;
    videoWatched: boolean;
    mcqAnswers: Record<string, number>;
    mcqScoreCount: number;
    codingScore: 0 | 10 | 18 | 25;
    userCodeDraft: string;
}

interface Props {
    visible: boolean;
    onClose: () => void;
    curriculum: PythonDayModule[];
    progressByDay: Record<number, PythonDayProgress>;
    onSaveDayProgress: (day: number, nextProgress: PythonDayProgress) => void;
}

const seededShuffle = <T,>(items: T[], seed: number): T[] => {
    const arr = [...items];
    let s = seed;
    for (let i = arr.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = Math.floor((s / 233280) * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};

export const PythonCourseModal: React.FC<Props> = ({
    visible,
    onClose,
    curriculum,
    progressByDay,
    onSaveDayProgress,
}) => {
    const [selectedWeek, setSelectedWeek] = useState<number>(1);
    const [selectedDayNum, setSelectedDayNum] = useState<number>(1);
    const [activeStage, setActiveStage] = useState<'video' | 'mcq' | 'code'>(
        'video'
    );
    const [showSolution, setShowSolution] = useState<boolean>(false);

    const weekModules = useMemo(() => {
        const startDay = (selectedWeek - 1) * 7 + 1;
        const endDay = selectedWeek * 7;
        const filtered = curriculum.filter(
            (m) => m.day >= startDay && m.day <= endDay
        );
        return filtered.length > 0 ? filtered : curriculum;
    }, [curriculum, selectedWeek]);

    const currentModule = useMemo(
        () =>
            curriculum.find((m) => m.day === selectedDayNum) ||
            weekModules[0] ||
            curriculum[0],
        [curriculum, selectedDayNum, weekModules]
    );

    const dayState: PythonDayProgress = useMemo(() => {
        return (
            progressByDay[currentModule.day] || {
                day: currentModule.day,
                videoWatched: false,
                mcqAnswers: {},
                mcqScoreCount: 0,
                codingScore: 0,
                userCodeDraft: currentModule.codingChallenge.starterCode,
            }
        );
    }, [progressByDay, currentModule]);

    useEffect(() => {
        setShowSolution(false);
    }, [selectedDayNum, activeStage]);

    // Cumulative 20-MCQ Mixer: Up to 12 from Today + 8 from Previous Days (1 .. day-1)
    const cumulativeQuizSet: PythonMCQ[] = useMemo(() => {
        const todayPool = currentModule.mcqs || [];
        const previousPool: PythonMCQ[] = [];

        curriculum.forEach((mod) => {
            if (mod.day < currentModule.day) {
                previousPool.push(...mod.mcqs);
            }
        });

        if (previousPool.length === 0) {
            return todayPool.slice(0, 20);
        }

        const shuffledToday = seededShuffle(todayPool, currentModule.day * 17);
        const shuffledPrev = seededShuffle(previousPool, currentModule.day * 31);

        const todayTake = shuffledToday.slice(0, 12);
        const prevNeeded = Math.max(0, 20 - todayTake.length);
        const prevTake = shuffledPrev.slice(0, prevNeeded);

        const combined = [...todayTake, ...prevTake];
        if (combined.length < 20 && shuffledToday.length > todayTake.length) {
            combined.push(
                ...shuffledToday.slice(
                    todayTake.length,
                    todayTake.length + (20 - combined.length)
                )
            );
        }

        return combined;
    }, [curriculum, currentModule]);

    const computedTotalScore = useMemo(() => {
        const videoPts = dayState.videoWatched ? 25 : 0;
        const perMcqPts =
            cumulativeQuizSet.length > 0 ? 40 / cumulativeQuizSet.length : 0;
        const mcqPts = Math.round(dayState.mcqScoreCount * perMcqPts);
        return Math.min(100, videoPts + mcqPts + dayState.codingScore);
    }, [dayState, cumulativeQuizSet.length]);

    const handleToggleVideoWatched = () => {
        onSaveDayProgress(currentModule.day, {
            ...dayState,
            videoWatched: !dayState.videoWatched,
        });
    };

    const handleSelectMcqOption = (question: PythonMCQ, optionIdx: number) => {
        if (dayState.mcqAnswers[question.id] !== undefined) return;

        const nextAnswers = {
            ...dayState.mcqAnswers,
            [question.id]: optionIdx,
        };

        let correctCount = 0;
        cumulativeQuizSet.forEach((q) => {
            if (nextAnswers[q.id] === q.correctIndex) {
                correctCount += 1;
            }
        });

        onSaveDayProgress(currentModule.day, {
            ...dayState,
            mcqAnswers: nextAnswers,
            mcqScoreCount: correctCount,
        });
    };

    const handleResetQuiz = () => {
        onSaveDayProgress(currentModule.day, {
            ...dayState,
            mcqAnswers: {},
            mcqScoreCount: 0,
        });
    };

    const handleSetCodingScore = (score: 0 | 10 | 18 | 25) => {
        onSaveDayProgress(currentModule.day, {
            ...dayState,
            codingScore: score,
        });
    };

    // Valid Referer/Origin wrapper to eliminate YouTube Error 153 / Configuration Error
    const embedHtml = useMemo(() => {
        const vid = currentModule.youtubeVideoId;
        return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; background: #000; }
            html, body, iframe { width: 100%; height: 100%; border: 0; }
          </style>
        </head>
        <body>
          <iframe
            src="https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1&playsinline=1&origin=https://www.youtube-nocookie.com"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen
          ></iframe>
        </body>
      </html>
    `;
    }, [currentModule.youtubeVideoId]);

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView style={styles.container}>
                {/* Top Bar */}
                <View style={styles.topBar}>
                    <TouchableOpacity onPress={onClose} style={styles.closePill}>
                        <Ionicons name="chevron-back" size={18} color={PALETTE.softSand} />
                        <Text style={styles.closePillText}>Tracker</Text>
                    </TouchableOpacity>

                    <View style={styles.scoreBadge}>
                        <Text style={styles.scoreBadgeText}>
                            Day {currentModule.day} Score: {computedTotalScore}/100
                        </Text>
                    </View>
                </View>

                {/* 4-Week Phase Switcher */}
                <View style={styles.weeksRow}>
                    {[
                        { wk: 1, label: 'W1: Basics' },
                        { wk: 2, label: 'W2: Data Structs' },
                        { wk: 3, label: 'W3: OOP' },
                        { wk: 4, label: 'W4: Production' },
                    ].map((item) => {
                        const active = selectedWeek === item.wk;
                        return (
                            <TouchableOpacity
                                key={item.wk}
                                activeOpacity={0.8}
                                onPress={() => {
                                    setSelectedWeek(item.wk);
                                    const firstDayOfWeek = (item.wk - 1) * 7 + 1;
                                    if (curriculum.some((m) => m.day === firstDayOfWeek)) {
                                        setSelectedDayNum(firstDayOfWeek);
                                    }
                                }}
                                style={[styles.weekPill, active && styles.weekPillActive]}
                            >
                                <Text
                                    style={[
                                        styles.weekPillText,
                                        active && styles.weekPillTextActive,
                                    ]}
                                >
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Horizontal Day Selector within Active Week */}
                <View style={styles.daysStripWrapper}>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.daysStripScroll}
                    >
                        {weekModules.map((mod) => {
                            const active = mod.day === currentModule.day;
                            const st = progressByDay[mod.day];
                            const isDone = Boolean(st && st.videoWatched && st.codingScore > 0);

                            return (
                                <TouchableOpacity
                                    key={mod.day}
                                    activeOpacity={0.8}
                                    onPress={() => setSelectedDayNum(mod.day)}
                                    style={[
                                        styles.dayChip,
                                        active && styles.dayChipActive,
                                        !active && isDone && styles.dayChipDone,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.dayChipText,
                                            active && styles.dayChipTextActive,
                                        ]}
                                    >
                                        Day {mod.day}
                                    </Text>
                                    {isDone && !active && <View style={styles.doneDot} />}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* Stage Switcher: 1. Video Lecture | 2. 20 MCQs | 3. 1 Coding Q */}
                <View style={styles.stageTabsRow}>
                    {[
                        {
                            key: 'video',
                            label: `1. Lecture (${dayState.videoWatched ? '25' : '0'}/25)`,
                            icon: 'play-circle-outline',
                        },
                        {
                            key: 'mcq',
                            label: `2. MCQs (${dayState.mcqScoreCount}/${cumulativeQuizSet.length})`,
                            icon: 'help-circle-outline',
                        },
                        {
                            key: 'code',
                            label: `3. Code (${dayState.codingScore}/25)`,
                            icon: 'code-slash-outline',
                        },
                    ].map((tab) => {
                        const isTabActive = activeStage === tab.key;
                        return (
                            <TouchableOpacity
                                key={tab.key}
                                activeOpacity={0.85}
                                onPress={() =>
                                    setActiveStage(tab.key as 'video' | 'mcq' | 'code')
                                }
                                style={[styles.stageTab, isTabActive && styles.stageTabActive]}
                            >
                                <Ionicons
                                    name={tab.icon as any}
                                    size={14}
                                    color={isTabActive ? PALETTE.obsidian : PALETTE.warmTaupe}
                                />
                                <Text
                                    style={[
                                        styles.stageTabText,
                                        isTabActive && styles.stageTabTextActive,
                                    ]}
                                >
                                    {tab.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.bodyScroll}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Module Header */}
                    <View style={styles.moduleHeader}>
                        <Text style={styles.phaseEyebrow}>
                            {currentModule.phase.toUpperCase()} • {currentModule.youtubeChannel} (
                            {currentModule.durationLabel})
                        </Text>
                        <Text style={styles.moduleTitle}>{currentModule.topicTitle}</Text>
                        <Text style={styles.moduleSummary}>{currentModule.summary}</Text>
                    </View>

                    {/* STAGE 1: IN-APP YOUTUBE PLAYER */}
                    {activeStage === 'video' && (
                        <View>
                            <View style={styles.videoFrame}>
                                {Platform.OS === 'web' ? (
                                    <iframe
                                        src={`https://www.youtube-nocookie.com/embed/${currentModule.youtubeVideoId}?rel=0&modestbranding=1`}
                                        style={{ width: '100%', height: '100%', border: 'none' }}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                ) : (
                                    <WebView
                                        source={{
                                            html: embedHtml,
                                            baseUrl: 'https://www.youtube-nocookie.com',
                                        }}
                                        style={styles.webview}
                                        originWhitelist={['*']}
                                        allowsFullscreenVideo
                                        allowsInlineMediaPlayback
                                        mediaPlaybackRequiresUserAction={false}
                                        javaScriptEnabled
                                        domStorageEnabled
                                    />
                                )}
                            </View>

                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() =>
                                    Linking.openURL(
                                        `https://www.youtube.com/watch?v=${currentModule.youtubeVideoId}`
                                    )
                                }
                                style={styles.externalYtBtn}
                            >
                                <Ionicons name="open-outline" size={14} color={PALETTE.copper} />
                                <Text style={styles.externalYtText}>
                                    Open in YouTube App if playback is restricted
                                </Text>
                            </TouchableOpacity>

                            <GlassCard style={styles.takeawaysCard}>
                                <Text style={styles.cardSubHeading}>CORE CONCEPTS TO MASTER</Text>
                                {currentModule.keyTakeaways.map((point, idx) => (
                                    <View key={idx} style={styles.takeawayRow}>
                                        <View style={styles.bulletDot} />
                                        <Text style={styles.takeawayText}>{point}</Text>
                                    </View>
                                ))}
                            </GlassCard>

                            <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={() => {
                                    if (!dayState.videoWatched) {
                                        handleToggleVideoWatched();
                                    }
                                    setActiveStage('mcq');
                                }}
                                style={[
                                    styles.primaryActionBtn,
                                    dayState.videoWatched && { backgroundColor: '#789E8A' },
                                ]}
                            >
                                <Ionicons
                                    name={
                                        dayState.videoWatched
                                            ? 'checkmark-circle'
                                            : 'play-done-outline'
                                    }
                                    size={18}
                                    color={PALETTE.obsidian}
                                />
                                <Text style={styles.primaryActionBtnText}>
                                    {dayState.videoWatched
                                        ? 'Lecture Completed (+25 pts) → Start 20 MCQs'
                                        : 'Complete Lecture (+25 pts) & Start MCQs'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* STAGE 2: CUMULATIVE 20-MCQ QUIZ ENGINE */}
                    {activeStage === 'mcq' && (
                        <View>
                            <GlassCard variant="accent" style={styles.quizSummaryCard}>
                                <View style={styles.quizSummaryTop}>
                                    <View>
                                        <Text style={styles.cardSubHeading}>
                                            CUMULATIVE ASSESSMENT (TODAY + REVISION)
                                        </Text>
                                        <Text style={styles.quizScoreHeadline}>
                                            {dayState.mcqScoreCount} / {cumulativeQuizSet.length} Correct
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={handleResetQuiz}
                                        style={styles.resetQuizBtn}
                                    >
                                        <Text style={styles.resetQuizText}>Retake</Text>
                                    </TouchableOpacity>
                                </View>

                                <ProgressBar
                                    progress={
                                        cumulativeQuizSet.length > 0
                                            ? Math.round(
                                                (Object.keys(dayState.mcqAnswers).length /
                                                    cumulativeQuizSet.length) *
                                                100
                                            )
                                            : 0
                                    }
                                    height={6}
                                    color={PALETTE.copper}
                                />
                            </GlassCard>

                            {cumulativeQuizSet.map((q, qIdx) => {
                                const chosenIdx = dayState.mcqAnswers[q.id];
                                const isAnswered = chosenIdx !== undefined;
                                const isRevision = q.dayNumber < currentModule.day;

                                return (
                                    <GlassCard key={q.id} style={styles.questionCard}>
                                        <View style={styles.qHeaderRow}>
                                            <Text style={styles.qNumber}>
                                                Q{qIdx + 1} • {q.topicTag}
                                            </Text>
                                            <View
                                                style={[
                                                    styles.sourceTag,
                                                    isRevision && styles.sourceTagRevision,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.sourceTagText,
                                                        isRevision && { color: PALETTE.copper },
                                                    ]}
                                                >
                                                    {isRevision
                                                        ? `Revision (Day ${q.dayNumber})`
                                                        : 'Today’s Topic'}
                                                </Text>
                                            </View>
                                        </View>

                                        <Text style={styles.questionText}>{q.question}</Text>

                                        {q.codeSnippet && (
                                            <View style={styles.codeBlock}>
                                                <Text style={styles.codeBlockText}>
                                                    {q.codeSnippet}
                                                </Text>
                                            </View>
                                        )}

                                        {q.options.map((opt, optIdx) => {
                                            const isThisChosen = chosenIdx === optIdx;
                                            const isThisCorrect = q.correctIndex === optIdx;

                                            let btnStyle: any = styles.optionBtn;
                                            if (isAnswered) {
                                                if (isThisCorrect) {
                                                    btnStyle = [styles.optionBtn, styles.optionCorrect];
                                                } else if (isThisChosen && !isThisCorrect) {
                                                    btnStyle = [styles.optionBtn, styles.optionWrong];
                                                }
                                            }

                                            return (
                                                <TouchableOpacity
                                                    key={optIdx}
                                                    activeOpacity={0.82}
                                                    disabled={isAnswered}
                                                    onPress={() => handleSelectMcqOption(q, optIdx)}
                                                    style={btnStyle}
                                                >
                                                    <Text style={styles.optionText}>
                                                        {String.fromCharCode(65 + optIdx)}. {opt}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}

                                        {isAnswered && (
                                            <View style={styles.explanationBox}>
                                                <Text style={styles.explanationText}>
                                                    {q.explanation}
                                                </Text>
                                            </View>
                                        )}
                                    </GlassCard>
                                );
                            })}

                            <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={() => setActiveStage('code')}
                                style={styles.primaryActionBtn}
                            >
                                <Text style={styles.primaryActionBtnText}>
                                    Proceed to Daily Coding Problem →
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* STAGE 3: DAILY 1 CODING CHALLENGE */}
                    {activeStage === 'code' && (
                        <View>
                            <GlassCard style={styles.codingCard}>
                                <View style={styles.codingTopRow}>
                                    <Text style={styles.codingTitle}>
                                        {currentModule.codingChallenge.title}
                                    </Text>
                                    <View style={styles.diffPill}>
                                        <Text style={styles.diffPillText}>
                                            {currentModule.codingChallenge.difficulty.toUpperCase()}
                                        </Text>
                                    </View>
                                </View>

                                <Text style={styles.problemDesc}>
                                    {currentModule.codingChallenge.problemStatement}
                                </Text>

                                <View style={styles.ioBox}>
                                    <Text style={styles.ioLabel}>SAMPLE INPUT</Text>
                                    <Text style={styles.ioValue}>
                                        {currentModule.codingChallenge.exampleInput}
                                    </Text>
                                    <Text style={[styles.ioLabel, { marginTop: 8 }]}>
                                        EXPECTED OUTPUT
                                    </Text>
                                    <Text style={styles.ioValue}>
                                        {currentModule.codingChallenge.exampleOutput}
                                    </Text>
                                </View>

                                <Text style={styles.cardSubHeading}>YOUR IMPLEMENTATION</Text>
                                <TextInput
                                    value={dayState.userCodeDraft}
                                    onChangeText={(code) =>
                                        onSaveDayProgress(currentModule.day, {
                                            ...dayState,
                                            userCodeDraft: code,
                                        })
                                    }
                                    multiline
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    style={styles.codeEditor}
                                />

                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() => setShowSolution((prev) => !prev)}
                                    style={styles.solutionToggleBtn}
                                >
                                    <Ionicons
                                        name={showSolution ? 'eye-off-outline' : 'eye-outline'}
                                        size={15}
                                        color={PALETTE.copper}
                                    />
                                    <Text style={styles.solutionToggleText}>
                                        {showSolution
                                            ? 'Hide Reference Solution'
                                            : 'Reveal Reference Solution & Complexity'}
                                    </Text>
                                </TouchableOpacity>

                                {showSolution && (
                                    <View style={styles.solutionBox}>
                                        <Text style={styles.complexityTag}>
                                            Target: {currentModule.codingChallenge.expectedComplexity}
                                        </Text>
                                        <Text style={styles.codeBlockText}>
                                            {currentModule.codingChallenge.referenceSolution}
                                        </Text>
                                    </View>
                                )}

                                <Text style={[styles.cardSubHeading, { marginTop: 14 }]}>
                                    VERIFY SOLUTION & CLAIM POINTS
                                </Text>
                                {[
                                    {
                                        score: 25 as const,
                                        label: 'All Test Cases Passed + Optimal Complexity (25 pts)',
                                    },
                                    {
                                        score: 18 as const,
                                        label: 'All Test Cases Passed — Brute Force (18 pts)',
                                    },
                                    {
                                        score: 10 as const,
                                        label: 'Partial Solution / Needed Editorial Hint (10 pts)',
                                    },
                                ].map((tier) => {
                                    const active = dayState.codingScore === tier.score;
                                    return (
                                        <TouchableOpacity
                                            key={tier.score}
                                            activeOpacity={0.82}
                                            onPress={() => handleSetCodingScore(tier.score)}
                                            style={[
                                                styles.rubricBtn,
                                                active && styles.rubricBtnActive,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.rubricBtnText,
                                                    active && styles.rubricBtnTextActive,
                                                ]}
                                            >
                                                {tier.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </GlassCard>
                        </View>
                    )}
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0D1114',
        paddingTop: Platform.OS === 'android' ? 36 : 0,
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(221, 208, 200, 0.08)',
    },
    closePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 6,
        paddingHorizontal: 11,
        borderRadius: 16,
        backgroundColor: '#131A1F',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
    },
    closePillText: { fontSize: 12.5, fontWeight: '700', color: PALETTE.softSand },
    scoreBadge: {
        paddingHorizontal: 11,
        paddingVertical: 5,
        borderRadius: 10,
        backgroundColor: 'rgba(183, 131, 91, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.4)',
    },
    scoreBadgeText: {
        fontSize: 12,
        fontWeight: '800',
        color: PALETTE.copper,
        fontVariant: ['tabular-nums'],
    },
    weeksRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingTop: 10,
        gap: 6,
    },
    weekPill: {
        flex: 1,
        paddingVertical: 6,
        borderRadius: 9,
        backgroundColor: '#131A1F',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        alignItems: 'center',
    },
    weekPillActive: {
        backgroundColor: 'rgba(183, 131, 91, 0.2)',
        borderColor: PALETTE.copper,
    },
    weekPillText: {
        fontSize: 10.5,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
    },
    weekPillTextActive: {
        color: PALETTE.copper,
        fontWeight: '800',
    },
    daysStripWrapper: {
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(221, 208, 200, 0.06)',
    },
    daysStripScroll: {
        paddingHorizontal: 16,
        paddingVertical: 9,
        gap: 8,
    },
    dayChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: '#131A1F',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.12)',
    },
    dayChipActive: {
        backgroundColor: PALETTE.copper,
        borderColor: PALETTE.copper,
    },
    dayChipDone: {
        borderColor: 'rgba(120, 158, 138, 0.45)',
    },
    dayChipText: {
        fontSize: 12,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
    },
    dayChipTextActive: {
        color: PALETTE.obsidian,
        fontWeight: '800',
    },
    doneDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#789E8A',
    },
    stageTabsRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 8,
    },
    stageTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        paddingVertical: 8,
        borderRadius: 11,
        backgroundColor: '#131A1F',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.12)',
    },
    stageTabActive: {
        backgroundColor: PALETTE.softSand,
        borderColor: PALETTE.softSand,
    },
    stageTabText: {
        fontSize: 11,
        fontWeight: '700',
        color: PALETTE.warmTaupe,
    },
    stageTabTextActive: {
        color: PALETTE.obsidian,
        fontWeight: '800',
    },
    bodyScroll: {
        padding: 16,
        paddingBottom: 60,
    },
    moduleHeader: {
        marginBottom: 14,
    },
    phaseEyebrow: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.copper,
        letterSpacing: 0.9,
    },
    moduleTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: PALETTE.softSand,
        marginTop: 3,
    },
    moduleSummary: {
        fontSize: 13,
        color: PALETTE.warmTaupe,
        marginTop: 4,
        lineHeight: 19,
    },
    videoFrame: {
        height: 215,
        borderRadius: 14,
        overflow: 'hidden',
        backgroundColor: '#000',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.15)',
        marginBottom: 10,
    },
    webview: {
        flex: 1,
        backgroundColor: '#000',
    },
    externalYtBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 5,
        marginBottom: 12,
    },
    externalYtText: {
        fontSize: 11.5,
        fontWeight: '600',
        color: PALETTE.copper,
    },
    takeawaysCard: {
        marginBottom: 14,
    },
    cardSubHeading: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.9,
        marginBottom: 8,
    },
    takeawayRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginBottom: 7,
    },
    bulletDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: PALETTE.copper,
        marginTop: 6,
    },
    takeawayText: {
        flex: 1,
        fontSize: 13,
        color: PALETTE.softSand,
        lineHeight: 18,
    },
    primaryActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: PALETTE.copper,
        paddingVertical: 14,
        borderRadius: 13,
    },
    primaryActionBtnText: {
        fontSize: 13.5,
        fontWeight: '800',
        color: PALETTE.obsidian,
    },
    quizSummaryCard: {
        marginBottom: 14,
    },
    quizSummaryTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    quizScoreHeadline: {
        fontSize: 20,
        fontWeight: '800',
        color: PALETTE.softSand,
        marginTop: 2,
    },
    resetQuizBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 9,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.16)',
    },
    resetQuizText: {
        fontSize: 12,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    questionCard: {
        marginBottom: 12,
    },
    qHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    qNumber: {
        fontSize: 11,
        fontWeight: '800',
        color: PALETTE.copper,
    },
    sourceTag: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
        backgroundColor: 'rgba(120, 158, 138, 0.15)',
    },
    sourceTagRevision: {
        backgroundColor: 'rgba(183, 131, 91, 0.15)',
    },
    sourceTagText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#789E8A',
    },
    questionText: {
        fontSize: 14,
        fontWeight: '700',
        color: PALETTE.softSand,
        lineHeight: 20,
        marginBottom: 10,
    },
    codeBlock: {
        backgroundColor: '#090C0E',
        padding: 11,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 10,
    },
    codeBlockText: {
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 12,
        color: PALETTE.softSand,
        lineHeight: 17,
    },
    optionBtn: {
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
        marginBottom: 7,
    },
    optionCorrect: {
        backgroundColor: 'rgba(120, 158, 138, 0.18)',
        borderColor: '#789E8A',
    },
    optionWrong: {
        backgroundColor: 'rgba(217, 123, 114, 0.18)',
        borderColor: '#D97B72',
    },
    optionText: {
        fontSize: 13,
        fontWeight: '600',
        color: PALETTE.softSand,
    },
    explanationBox: {
        marginTop: 4,
        padding: 10,
        borderRadius: 9,
        backgroundColor: 'rgba(183, 131, 91, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(183, 131, 91, 0.25)',
    },
    explanationText: {
        fontSize: 12,
        color: PALETTE.softSand,
        lineHeight: 17,
    },
    codingCard: {
        marginBottom: 16,
    },
    codingTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    codingTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: PALETTE.softSand,
        flex: 1,
        paddingRight: 8,
    },
    diffPill: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 7,
        backgroundColor: 'rgba(183, 131, 91, 0.16)',
    },
    diffPillText: {
        fontSize: 10,
        fontWeight: '800',
        color: PALETTE.copper,
    },
    problemDesc: {
        fontSize: 13.5,
        color: PALETTE.softSand,
        lineHeight: 20,
        marginBottom: 12,
    },
    ioBox: {
        backgroundColor: '#090C0E',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.1)',
        marginBottom: 14,
    },
    ioLabel: {
        fontSize: 9.5,
        fontWeight: '800',
        color: PALETTE.warmTaupe,
        letterSpacing: 0.8,
    },
    ioValue: {
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 12,
        color: PALETTE.copper,
        marginTop: 2,
    },
    codeEditor: {
        backgroundColor: '#090C0E',
        borderRadius: 11,
        padding: 12,
        minHeight: 140,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        fontSize: 12.5,
        color: PALETTE.softSand,
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
        marginBottom: 10,
        textAlignVertical: 'top',
    },
    solutionToggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
    },
    solutionToggleText: {
        fontSize: 12.5,
        fontWeight: '700',
        color: PALETTE.copper,
    },
    solutionBox: {
        backgroundColor: '#090C0E',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(120, 158, 138, 0.35)',
        marginTop: 4,
    },
    complexityTag: {
        fontSize: 11,
        fontWeight: '800',
        color: '#789E8A',
        marginBottom: 6,
    },
    rubricBtn: {
        paddingVertical: 11,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: '#0B0F12',
        borderWidth: 1,
        borderColor: 'rgba(221, 208, 200, 0.14)',
        marginBottom: 8,
    },
    rubricBtnActive: {
        backgroundColor: 'rgba(183, 131, 91, 0.2)',
        borderColor: PALETTE.copper,
    },
    rubricBtnText: {
        fontSize: 12.5,
        fontWeight: '700',
        color: PALETTE.softSand,
    },
    rubricBtnTextActive: {
        color: PALETTE.copper,
        fontWeight: '800',
    },
});