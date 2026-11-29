import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Build a deploy-only secrets file from .env.local plus production overrides. */
function parseEnv(file) {
	const values = {};
	if (!existsSync(file)) return values;
	for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		const separator = trimmed.indexOf("=");
		if (separator === -1) continue;
		const key = trimmed.slice(0, separator).trim();
		let value = trimmed.slice(separator + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		values[key] = value;
	}
	return values;
}

const root = process.cwd();
const local = parseEnv(path.join(root, ".env.local"));
const overrides = parseEnv(path.join(root, ".env.production.local"));
const merged = { ...local, ...overrides };

const outputDir = path.join(root, ".cloudflare");
mkdirSync(outputDir, { recursive: true });
const outputFile = path.join(outputDir, "secrets.env");
writeFileSync(
	outputFile,
	Object.entries(merged)
		.map(([key, value]) => `${key}=${value}`)
		.join("\n") + "\n",
	{ mode: 0o600 },
);
console.log(`Prepared ${Object.keys(merged).length} secrets for deploy at .cloudflare/secrets.env`);
