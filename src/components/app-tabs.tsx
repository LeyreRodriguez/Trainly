import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function AppTabs() {
	const scheme = useColorScheme();
	const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

	return (
		<NativeTabs
			backgroundColor={colors.background}
			indicatorColor={colors.backgroundElement}
			labelStyle={{ selected: { color: colors.text } }}
		>
			<NativeTabs.Trigger name="home">
				<NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'house', selected: 'house.fill' }}
					md="home"
				/>
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="train">
				<NativeTabs.Trigger.Label>Entrenar</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'dumbbell', selected: 'dumbbell.fill' }}
					md="fitness_center"
				/>
			</NativeTabs.Trigger>

			<NativeTabs.Trigger name="planning">
				<NativeTabs.Trigger.Label>Planificar</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'calendar', selected: 'calendar' }}
					md="calendar_month"
				/>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="recovery">
				<NativeTabs.Trigger.Label>Recuperación</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{
						default: 'battery.100percent.bolt',
						selected: 'battery.100percent.bolt',
					}}
					md="battery_charging_full"
				/>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="progress">
				<NativeTabs.Trigger.Label>Progreso</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{
						default: 'chart.line.uptrend.xyaxis',
						selected: 'chart.line.uptrend.xyaxis',
					}}
					md="trending_up"
				/>
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
