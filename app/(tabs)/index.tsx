import React, { useState } from 'react';
import {
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
    Platform,
} from 'react-native';
import dailyWorkoutData from '../../src/data/dailyWorkout.json';
import { TrackerRoutine, TrackerTask } from '../../src/types/tracker';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { Button } from '../../src/components/ui/Button';
import { CounterItem } from '../../src/components/trackers/CounterItem';
import { TimerItem } from '../../src/components/trackers/TimerItem';
import { ChecklistItem } from '../../src/components/trackers/ChecklistItem';

export default function HomeScreen() {
    const [routine, setRoutine] = useState<TrackerRoutine>(
        dailyWorkoutData as TrackerRoutine
    );

    // Counter (+1 set) update
    const handleIncrement = (id: string) => {
        setRoutine((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
                t.id === id && t.current < t.target
                    ? { ...t, current: t.current + 1 }
                    : t
            ),
        }));
    };

    // Counter (-1 set) update
    const handleDecrement = (id: string) => {
        setRoutine((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
                t.id === id && t.current > 0 ? { ...t, current: t.current - 1 } : t
            ),
        }));
    };

    // Timer (+5 mins ya complete) update
    const handleAddStep = (id: string, step: number) => {
        setRoutine((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
                t.id === id
                    ? { ...t, current: Math.min(t.current + step, t.target) }
                    : t
            ),
        }));
    };

    // Checklist toggle
    const handleToggle = (id: string) => {
        setRoutine((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
                t.id === id ? { ...t, current: t.current >= t.target ? 0 : t.target } : t
            ),
        }));
    };

    // Reset all progress
    const handleReset = () => {
        setRoutine((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) => ({ ...t, current: 0 })),
        }));
    };

    // Live Points Calculation
    const currentPoints = Math.round(
        routine.tasks.reduce(
            (sum, task) => sum + task.current * task.pointsPerUnit,
            0
        )
    );
    const overallPercent = Math.round(
        (currentPoints / routine.totalPossiblePoints) * 100
    );

    // Adaptive Renderer: JSON type ke hisaab se component chunega
    const renderAdaptiveTask = (task: TrackerTask) => {
        switch (task.type) {
            case 'counter':
                return (
                    <CounterItem
                        key={task.id}
                        task={task}
                        onIncrement={handleIncrement}
                        onDecrement={handleDecrement}
                    />
                );
            case 'timer':
                return (
                    <TimerItem
                        key={task.id}
                        task={task}
                        onAddStep={handleAddStep}
                    />
                );
            case 'checklist':
                return (
                    <ChecklistItem
                        key={task.id}
                        task={task}
                        onToggle={handleToggle}
                    />
                );
            default:
                return null;
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#000000" />
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.category}>{routine.category.toUpperCase()}</Text>
                        <Text style={styles.title}>{routine.title}</Text>
                    </View>
                    <Button
                        title="Reset"
                        variant="outline"
                        size="sm"
                        onPress={handleReset}
                    />
                </View>

                {/* Points Summary Card */}
                <View style={styles.summaryCard}>
                    <View style={styles.summaryTop}>
                        <Text style={styles.summaryLabel}>Daily Score</Text>
                        <Text style={styles.pointsValue}>
                            {currentPoints}{' '}
                            <Text style={styles.pointsTotal}>
                                / {routine.totalPossiblePoints} pts
                            </Text>
                        </Text>
                    </View>
                    <ProgressBar progress={overallPercent} height={10} />
                    <Text style={styles.summarySubtext}>
                        {overallPercent}% target achieved today
                    </Text>
                </View>

                {/* Adaptive Tasks List */}
                <Text style={styles.sectionTitle}>Today's Targets</Text>
                {routine.tasks.map((task) => renderAdaptiveTask(task))}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000', // Pure Instagram Dark Black
    },
    scrollContent: {
        padding: 20,
        paddingTop: Platform.OS === 'android' ? 45 : 15,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    category: {
        fontSize: 11,
        fontWeight: '700',
        color: '#0095F6',
        letterSpacing: 1.2,
        marginBottom: 4,
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    summaryCard: {
        backgroundColor: '#121212',
        borderRadius: 16,
        padding: 18,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#262626',
    },
    summaryTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#A8A8A8',
    },
    pointsValue: {
        fontSize: 24,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    pointsTotal: {
        fontSize: 14,
        fontWeight: '500',
        color: '#737373',
    },
    summarySubtext: {
        fontSize: 12,
        color: '#737373',
        marginTop: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#F5F5F5',
        marginBottom: 12,
    },
});