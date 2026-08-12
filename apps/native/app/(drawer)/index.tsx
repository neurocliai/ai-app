import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Button, Chip, useThemeColor } from "heroui-native";
import { Text, View } from "react-native";

import { Container } from "@/components/container";
import { OrbitField } from "@/components/orbit-field";
import { orpc } from "@/utils/orpc";

export default function Home() {
	const router = useRouter();
	const healthCheck = useQuery(orpc.healthCheck.queryOptions());
	const isConnected = healthCheck?.data === "OK";
	const foregroundColor = useThemeColor("foreground");

	return (
		<Container className="px-6">
			<OrbitField />
			<Text className="text-center text-muted text-xs uppercase tracking-[4px]">
				Orbit
			</Text>
			<Text className="mt-2 text-center font-semibold text-4xl text-foreground">
				Don't type it.{"\n"}Photograph it.
			</Text>
			<Text className="mt-3 text-center text-muted text-sm leading-5">
				Your Mistral key lives in .env. The camera writes the query. Memory
				lives in Postgres and Chroma.
			</Text>
			<View className="mt-6 items-center">
				<Chip
					variant="secondary"
					color={isConnected ? "success" : "danger"}
					size="sm"
				>
					<Chip.Label>{isConnected ? "ORBIT LIVE" : "API OFFLINE"}</Chip.Label>
				</Chip>
			</View>
			<View className="mt-6 gap-3">
				<Button onPress={() => router.push("/(drawer)/lens")}>
					<Ionicons name="camera-outline" size={18} color={foregroundColor} />
					<Text className="font-medium text-foreground text-sm">
						Open the Lens
					</Text>
				</Button>
				<Button variant="secondary" onPress={() => router.push("/(drawer)/ai")}>
					<Ionicons
						name="chatbubble-ellipses-outline"
						size={18}
						color={foregroundColor}
					/>
					<Text className="font-medium text-foreground text-sm">Text chat</Text>
				</Button>
			</View>
		</Container>
	);
}
