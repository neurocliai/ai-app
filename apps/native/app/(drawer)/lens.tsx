import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import * as SecureStore from "expo-secure-store";
import {
	Button,
	Input,
	Spinner,
	Surface,
	TextField,
	useThemeColor,
} from "heroui-native";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";

import { Container } from "@/components/container";
import { client } from "@/utils/orpc";

const KEY_NAME = "orbit-mistral-key";

export default function LensScreen() {
	const muted = useThemeColor("muted");
	const foreground = useThemeColor("foreground");
	const [apiKey, setApiKey] = useState("");
	const [preview, setPreview] = useState<string | null>(null);
	const [image, setImage] = useState<{
		imageBase64: string;
		mimeType: string;
	} | null>(null);
	const [query, setQuery] = useState("");
	const [answer, setAnswer] = useState("");
	const [sightingId, setSightingId] = useState<string | undefined>();

	useEffect(() => {
		void SecureStore.getItemAsync(KEY_NAME).then((value) => {
			if (value) setApiKey(value);
		});
	}, []);

	const generate = useMutation({
		mutationFn: (input: {
			imageBase64: string;
			mimeType: string;
			apiKey?: string;
		}) => client.orbit.generateQuery(input),
		onSuccess: (data) => {
			setQuery(data.query);
			setSightingId(data.id);
			setAnswer("");
		},
	});

	const ask = useMutation({
		mutationFn: (input: {
			imageBase64: string;
			mimeType: string;
			query: string;
			sightingId?: string;
			apiKey?: string;
		}) => client.orbit.ask(input),
		onSuccess: (data) => {
			setAnswer(data.answer);
			setSightingId(data.id);
		},
	});

	const pick = async (camera: boolean) => {
		const permission = camera
			? await ImagePicker.requestCameraPermissionsAsync()
			: await ImagePicker.requestMediaLibraryPermissionsAsync();
		if (!permission.granted) return;

		const result = camera
			? await ImagePicker.launchCameraAsync({
					base64: true,
					quality: 0.65,
					mediaTypes: ["images"],
				})
			: await ImagePicker.launchImageLibraryAsync({
					base64: true,
					quality: 0.65,
					mediaTypes: ["images"],
				});

		const asset = result.assets?.[0];
		if (!asset?.base64) return;
		const mimeType = asset.mimeType ?? "image/jpeg";
		setPreview(asset.uri);
		setImage({ imageBase64: asset.base64, mimeType });
		setQuery("");
		setAnswer("");
	};

	const keyPayload = apiKey.trim() ? { apiKey: apiKey.trim() } : {};
	const busy = generate.isPending || ask.isPending;
	const error = generate.error ?? ask.error;

	return (
		<Container isScrollable={false}>
			<ScrollView
				className="flex-1 px-4"
				contentContainerStyle={{ paddingBottom: 32 }}
			>
				<Text className="mt-2 text-muted text-xs uppercase tracking-[3px]">
					Lens
				</Text>
				<Text className="mt-1 font-semibold text-2xl text-foreground">
					Photograph the question
				</Text>
				<Text className="mt-2 text-muted text-sm leading-5">
					Paste a Mistral key or keep it in .env. Orbit writes the query from
					the image.
				</Text>

				<TextField className="mt-4">
					<Input
						value={apiKey}
						onChangeText={(value) => {
							setApiKey(value);
							void SecureStore.setItemAsync(KEY_NAME, value);
						}}
						placeholder="MISTRAL_API_KEY (optional BYOK)"
						autoCapitalize="none"
						secureTextEntry
					/>
				</TextField>

				<View className="mt-4 flex-row gap-2">
					<Button className="flex-1" onPress={() => void pick(true)}>
						<Ionicons name="camera-outline" size={16} color={foreground} />
						<Text className="font-medium text-foreground text-sm">Camera</Text>
					</Button>
					<Button
						className="flex-1"
						variant="secondary"
						onPress={() => void pick(false)}
					>
						<Ionicons name="images-outline" size={16} color={foreground} />
						<Text className="font-medium text-foreground text-sm">Library</Text>
					</Button>
				</View>

				{preview ? (
					<Image
						source={{ uri: preview }}
						className="mt-4 h-64 w-full rounded-3xl"
						resizeMode="cover"
					/>
				) : (
					<Surface
						variant="secondary"
						className="mt-4 h-64 items-center justify-center rounded-3xl"
					>
						<Ionicons name="planet-outline" size={36} color={muted} />
						<Text className="mt-2 text-muted text-sm">No sighting yet</Text>
					</Surface>
				)}

				<View className="mt-4 flex-row gap-2">
					<Button
						className="flex-1"
						isDisabled={!image || busy}
						onPress={() =>
							image && generate.mutate({ ...image, ...keyPayload })
						}
					>
						{generate.isPending ? (
							<Spinner size="sm" />
						) : (
							<Ionicons name="sparkles-outline" size={16} color={foreground} />
						)}
						<Text className="font-medium text-foreground text-sm">
							Generate query
						</Text>
					</Button>
				</View>

				<TextField className="mt-4">
					<Input
						value={query}
						onChangeText={setQuery}
						placeholder="Generated query appears here"
						multiline
					/>
				</TextField>

				<Button
					className="mt-3"
					variant="secondary"
					isDisabled={!image || !query.trim() || busy}
					onPress={() =>
						image && ask.mutate({ ...image, query, sightingId, ...keyPayload })
					}
				>
					{ask.isPending ? <Spinner size="sm" /> : null}
					<Text className="font-medium text-foreground text-sm">Ask Orbit</Text>
				</Button>

				{error ? (
					<Text selectable className="mt-3 text-danger text-sm">
						{error.message}
					</Text>
				) : null}

				{answer ? (
					<Pressable>
						<Surface variant="secondary" className="mt-4 rounded-3xl p-4">
							<Text className="text-muted text-xs uppercase tracking-[2px]">
								Answer
							</Text>
							<Text
								selectable
								className="mt-2 text-foreground text-sm leading-6"
							>
								{answer}
							</Text>
						</Surface>
					</Pressable>
				) : null}
			</ScrollView>
		</Container>
	);
}
