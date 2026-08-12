import { relations } from "drizzle-orm";
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { user } from "./auth";

export const sighting = pgTable(
	"sighting",
	{
		id: text("id").primaryKey(),
		userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
		mimeType: text("mime_type").notNull().default("image/jpeg"),
		generatedQuery: text("generated_query").notNull(),
		rationale: text("rationale"),
		facets: text("facets").notNull().default("[]"),
		answer: text("answer"),
		chromaId: text("chroma_id"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => /* @__PURE__ */ new Date())
			.notNull(),
	},
	(table) => [index("sighting_createdAt_idx").on(table.createdAt)],
);

export const memory = pgTable(
	"memory",
	{
		id: text("id").primaryKey(),
		sightingId: text("sighting_id").references(() => sighting.id, {
			onDelete: "cascade",
		}),
		userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
		kind: text("kind").notNull(),
		content: text("content").notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [index("memory_sightingId_idx").on(table.sightingId)],
);

export const sightingRelations = relations(sighting, ({ many, one }) => ({
	memories: many(memory),
	user: one(user, {
		fields: [sighting.userId],
		references: [user.id],
	}),
}));

export const memoryRelations = relations(memory, ({ one }) => ({
	sighting: one(sighting, {
		fields: [memory.sightingId],
		references: [sighting.id],
	}),
}));
