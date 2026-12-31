import fs from 'node:fs';
import path from 'node:path';
import { validateCustomCityDef } from '../src/sim/customMaps';
import { auditMapStyle } from '../src/sim/mapStyleCheck';

function auditMapFile(filePath: string): { errors: string[]; warnings: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return { errors: [`Invalid JSON in ${filePath}: ${(e as Error).message}`], warnings: [] };
  }

  const base = validateCustomCityDef(raw);
  if (!base.ok || !base.cityDef) {
    return { errors: base.errors.map((m) => `${path.basename(filePath)}: ${m}`), warnings: [] };
  }
  const result = auditMapStyle(base.cityDef);
  return { errors: result.errors, warnings: result.warnings };
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.log('Usage: validate-map <path/to/map.json> [...]');
  process.exit(0);
}

let failed = false;
for (const file of files) {
  const { errors, warnings } = auditMapFile(file);
  if (errors.length > 0) {
    failed = true;
    console.error(`FAIL ${file}:`);
    for (const issue of errors) console.error(`  - ${issue}`);
  } else {
    console.log(`OK   ${file}`);
  }
  for (const warn of warnings) {
    console.warn(`WARN ${file}: ${warn}`);
  }
}
process.exit(failed ? 1 : 0);
