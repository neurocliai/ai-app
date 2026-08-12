import assert from "node:assert/strict";
import { test } from "node:test";

import { cosineSimilarity, parseGeneratedQuery, toDataUrl } from "./parse";

test("parses fenced JSON queries", () => {
	const result = parseGeneratedQuery(`
Here you go:
\`\`\`json
{"query":"Why is this succulent turning yellow?","rationale":"Leaf chlorosis","facets":["care","botany"]}
\`\`\`
`);
	assert.equal(result.query, "Why is this succulent turning yellow?");
	assert.equal(result.rationale, "Leaf chlorosis");
	assert.deepEqual(result.facets, ["care", "botany"]);
});

test("falls back to first meaningful line", () => {
	const result = parseGeneratedQuery("What material is this hinge made of?");
	assert.equal(result.query, "What material is this hinge made of?");
});

test("builds a data URL from raw base64", () => {
	assert.equal(toDataUrl("abcd", "image/png"), "data:image/png;base64,abcd");
});

test("computes cosine similarity", () => {
	assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
	assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
});
