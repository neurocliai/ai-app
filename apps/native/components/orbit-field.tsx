import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withTiming,
} from "react-native-reanimated";

function Ring({
	size,
	duration,
	color,
	reverse,
}: {
	size: number;
	duration: number;
	color: string;
	reverse?: boolean;
}) {
	const spin = useSharedValue(0);

	useEffect(() => {
		spin.value = withRepeat(
			withTiming(reverse ? -360 : 360, { duration, easing: Easing.linear }),
			-1,
			false,
		);
	}, [duration, reverse, spin]);

	const style = useAnimatedStyle(() => ({
		transform: [{ rotate: `${spin.value}deg` }],
	}));

	return (
		<Animated.View
			style={[
				{
					position: "absolute",
					width: size,
					height: size,
					borderRadius: size / 2,
					borderWidth: 1,
					borderColor: color,
				},
				style,
			]}
		/>
	);
}

export function OrbitField() {
	const pulse = useSharedValue(0.92);

	useEffect(() => {
		pulse.value = withRepeat(
			withTiming(1.08, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
			-1,
			true,
		);
	}, [pulse]);

	const coreStyle = useAnimatedStyle(() => ({
		transform: [{ scale: pulse.value }],
	}));

	return (
		<View className="h-72 items-center justify-center">
			<Ring size={220} duration={18000} color="rgba(124,240,255,0.35)" />
			<Ring
				size={168}
				duration={12000}
				color="rgba(167,139,250,0.45)"
				reverse
			/>
			<Ring size={118} duration={9000} color="rgba(240,171,252,0.35)" />
			<Animated.View
				style={[
					{
						width: 64,
						height: 64,
						borderRadius: 32,
						backgroundColor: "#8b7cff",
						shadowColor: "#8b7cff",
						shadowOpacity: 0.8,
						shadowRadius: 18,
					},
					coreStyle,
				]}
			/>
		</View>
	);
}
