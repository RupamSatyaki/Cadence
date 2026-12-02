import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TrackerTask } from '../../types/tracker';
import { Button } from '../ui/Button';

interface Props {
    task: TrackerTask;
    onToggle: (id: string) => void;
}

export const ChecklistItem: React.FC<Props> = ({ task, onToggle }) => {
    const isCompleted = task.current >= task.target;
    const earnedPoints = isCompleted ? Math.round(task.target * task.pointsPerUnit) : 0;

    return (
        <View style={[styles.card, isCompleted && styles.cardCompleted]}>
            <View style={styles.info}>
                <Text style={[styles.title, isCompleted && styles.titleDone]}>
                    {task.title}
                </Text>
                {task.note && <Text style={styles.note}>{task.note}</Text>}
                <Text style={styles.points}>
                    {isCompleted ? `Earned +${earnedPoints} pts` : `Worth ${task.pointsPerUnit} pts`}
                </Text>
            </View>

            <Button
                title={isCompleted ? 'Done ✓' : 'Mark Done'}
                variant={isCompleted ? 'success' : 'secondary'}
                size="sm"
                onPress={() => onToggle(task.id)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#121212',
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#262626',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    cardCompleted: {
        borderColor: '#10B98144',
    },
    info: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#F5F5F5',
    },
    titleDone: {
        textDecorationLine: 'line-through',
        color: '#737373',
    },
    note: {
        fontSize: 13,
        color: '#A8A8A8',
        marginTop: 2,
    },
    points: {
        fontSize: 12,
        color: '#38BDF8',
        fontWeight: '600',
        marginTop: 6,
    },
});