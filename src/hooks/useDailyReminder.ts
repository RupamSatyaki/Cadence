import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_REMINDER_KEY = '@cadence_cutoff_cadence_v2';
const STORAGE_MORNING_ALARM_KEY = '@cadence_morning_alarm_0400_v1';
const CHANNEL_ID = 'cadence-cutoff-alerts';
const MORNING_ALARM_ID = 'morning-alarm-0400';

export interface CutoffStage {
    id: string;
    hour: number;
    minute: number;
    timeLabel: string;
    title: string;
    body: string;
}

export const CUTOFF_STAGES: CutoffStage[] = [
    {
        id: 'cutoff-1000',
        hour: 22,
        minute: 0,
        timeLabel: '10:00 PM',
        title: '10:00 PM • Evening Wind-Down Begins',
        body: 'Wrap up deep work & coding commits. Review today’s tracker logs before night mode kicks in.',
    },
    {
        id: 'cutoff-1030',
        hour: 22,
        minute: 30,
        timeLabel: '10:30 PM',
        title: '10:30 PM • 1 Hour to Screen Cutoff',
        body: 'Close social feeds & OTT tabs. Finalize your daily expense ledger and tomorrow’s #1 priority.',
    },
    {
        id: 'cutoff-1100',
        hour: 23,
        minute: 0,
        timeLabel: '11:00 PM',
        title: '11:00 PM • 30-Minute Warning',
        body: 'Dim displays and finish your final habit check-in. Protect tonight’s sleep recovery target.',
    },
    {
        id: 'cutoff-1115',
        hour: 23,
        minute: 15,
        timeLabel: '11:15 PM',
        title: '11:15 PM • Final 15 Minutes Left',
        body: 'Last call to lock in your 11:30 PM Screen Cutoff milestone. Put devices on charger soon.',
    },
    {
        id: 'cutoff-1130',
        hour: 23,
        minute: 30,
        timeLabel: '11:30 PM',
        title: '11:30 PM • HARD SCREEN CUTOFF',
        body: 'Screens off now. Protect your streak and recovery—see you at tomorrow’s morning block.',
    },
];

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export const useDailyReminder = () => {
    const [reminderEnabled, setReminderEnabled] = useState(false);
    const [morningAlarmEnabled, setMorningAlarmEnabled] = useState(false);

    useEffect(() => {
        if (Platform.OS === 'android') {
            Notifications.setNotificationChannelAsync(CHANNEL_ID, {
                name: 'Cadence Daily Schedule & Alarms',
                importance: Notifications.AndroidImportance.HIGH,
                vibrationPattern: [0, 250, 150, 250],
                lightColor: '#B7835B',
                sound: 'default',
            }).catch(() => { });
        }

        Promise.all([
            AsyncStorage.getItem(STORAGE_REMINDER_KEY),
            AsyncStorage.getItem(STORAGE_MORNING_ALARM_KEY),
        ])
            .then(([cutoffVal, alarmVal]) => {
                if (cutoffVal === 'true') setReminderEnabled(true);
                if (alarmVal === 'true') setMorningAlarmEnabled(true);
            })
            .catch(() => { });
    }, []);

    const ensurePermission = async (): Promise<boolean> => {
        const { status: existingStatus } =
            await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            Alert.alert(
                'Permission Required',
                'Enable notifications in your device settings to receive scheduled alerts and alarms.'
            );
            return false;
        }

        return true;
    };

    const toggleDailyReminder = useCallback(async () => {
        if (Platform.OS === 'web') {
            Alert.alert(
                'Mobile Only',
                'Scheduled alerts work on Android & iOS builds.'
            );
            return;
        }

        const nextState = !reminderEnabled;

        // Cancel only the 5 evening cutoff notifications
        for (const stage of CUTOFF_STAGES) {
            await Notifications.cancelScheduledNotificationAsync(stage.id).catch(
                () => { }
            );
        }

        if (!nextState) {
            setReminderEnabled(false);
            await AsyncStorage.setItem(STORAGE_REMINDER_KEY, 'false');
            return;
        }

        const granted = await ensurePermission();
        if (!granted) return;

        for (const stage of CUTOFF_STAGES) {
            await Notifications.scheduleNotificationAsync({
                identifier: stage.id,
                content: {
                    title: stage.title,
                    body: stage.body,
                    subtitle: 'Cadence • Screen Discipline',
                    color: '#B7835B',
                    sound: true,
                    ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DAILY,
                    hour: stage.hour,
                    minute: stage.minute,
                },
            });
        }

        setReminderEnabled(true);
        await AsyncStorage.setItem(STORAGE_REMINDER_KEY, 'true');
    }, [reminderEnabled]);

    const toggleMorningAlarm = useCallback(async () => {
        if (Platform.OS === 'web') {
            Alert.alert(
                'Mobile Only',
                'Scheduled alarms work on Android & iOS builds.'
            );
            return;
        }

        const nextState = !morningAlarmEnabled;

        await Notifications.cancelScheduledNotificationAsync(MORNING_ALARM_ID).catch(
            () => { }
        );

        if (!nextState) {
            setMorningAlarmEnabled(false);
            await AsyncStorage.setItem(STORAGE_MORNING_ALARM_KEY, 'false');
            return;
        }

        const granted = await ensurePermission();
        if (!granted) return;

        await Notifications.scheduleNotificationAsync({
            identifier: MORNING_ALARM_ID,
            content: {
                title: '4:00 AM • Morning Wake-Up Alarm',
                body: 'Rise and execute. Hydrate (4L target), hit your morning workout & lock in deep work.',
                subtitle: 'Cadence • Early Start',
                color: '#B7835B',
                sound: true,
                ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: 4,
                minute: 0,
            },
        });

        setMorningAlarmEnabled(true);
        await AsyncStorage.setItem(STORAGE_MORNING_ALARM_KEY, 'true');
    }, [morningAlarmEnabled]);

    return {
        reminderEnabled,
        reminderTimeLabel: '10:00 PM – 11:30 PM (5 Alerts)',
        toggleDailyReminder,
        morningAlarmEnabled,
        morningAlarmLabel: '4:00 AM Daily Wake-Up',
        toggleMorningAlarm,
    };
};