import { devToolsMiddleware } from "@ai-sdk/devtools";
import { createMistral } from "@ai-sdk/mistral";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { createContext } from "@workspace/api/context";
import { appRouter } from "@workspace/api/routers/index";
import { auth } from "@workspace/auth";
import { db, sighting } from "@workspace/db";
import { env } from "@workspace/env/server";
import {
	convertToModelMessages,
	createUIMessageStreamResponse,
	streamText,
	toUIMessageStream,
	wrapLanguageModel,
} from "ai";
import { desc } from "drizzle-orm";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { streamSSE } from "hono/streaming";

const app = new Hono();

app.use(logger());
app.use(
	"/*",
	cors({
		origin: env.CORS_ORIGIN,
		allowMethods: ["GET", "POST", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "x-orbit-api-key"],
		credentials: true,
	}),
);

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

export const apiHandler = new OpenAPIHandler(appRouter, {
	plugins: [
		new OpenAPIReferencePlugin({
			schemaConverters: [new ZodToJsonSchemaConverter()],
		}),
	],
	interceptors: [
		onError((error) => {
			console.error(error);
		}),
	],
});

export const rpcHandler = new RPCHandler(appRouter, {
	interceptors: [
		onError((error) => {
			console.error(error);
		}),
	],
});

app.use("/*", async (c, next) => {
	const context = await createContext({ context: c });

	const rpcResult = await rpcHandler.handle(c.req.raw, {
		prefix: "/rpc",
		context: context,
	});

	if (rpcResult.matched) {
		return c.newResponse(rpcResult.response.body, rpcResult.response);
	}

	const apiResult = await apiHandler.handle(c.req.raw, {
		prefix: "/api-reference",
		context: context,
	});

	if (apiResult.matched) {
		return c.newResponse(apiResult.response.body, apiResult.response);
	}

	await next();
});

app.post("/ai", async (c) => {
	const apiKey = c.req.header("x-orbit-api-key") || env.MISTRAL_API_KEY;
	if (!apiKey) {
		return c.json(
			{
				error:
					"Add MISTRAL_API_KEY to apps/server/.env or send x-orbit-api-key.",
			},
			401,
		);
	}

	const body = await c.req.json();
	const uiMessages = body.messages || [];
	const mistral = createMistral({ apiKey });
	const model = wrapLanguageModel({
		model: mistral(env.MISTRAL_CHAT_MODEL),
		middleware: devToolsMiddleware(),
	});
	const result = streamText({
		model,
		messages: await convertToModelMessages(uiMessages),
	});

	return createUIMessageStreamResponse({
		stream: toUIMessageStream({ stream: result.stream }),
	});
});

app.get("/orbit/live", (c) => {
	return streamSSE(c, async (stream) => {
		let last = "";
		for (let i = 0; i < 600; i += 1) {
			try {
				const rows = await db
					.select()
					.from(sighting)
					.orderBy(desc(sighting.createdAt))
					.limit(24);
				const payload = JSON.stringify(rows);
				if (payload !== last) {
					last = payload;
					await stream.writeSSE({ event: "sightings", data: payload });
				}
			} catch (error) {
				await stream.writeSSE({
					event: "error",
					data: JSON.stringify({
						message: error instanceof Error ? error.message : "live failed",
					}),
				});
			}
			await stream.sleep(1500);
		}
	});
});

app.get("/", (c) => {
	return c.text("OK");
});

import { serve } from "@hono/node-server";

serve(
	{
		fetch: app.fetch,
		port: 3000,
	},
	(info) => {
		console.log(`Orbit server running on http://localhost:${info.port}`);
	},
);
