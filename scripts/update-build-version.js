#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const versionFile = path.join(__dirname, '..', 'build-version.json');

// Read current version
let version;
try {
  version = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
} catch {
  version = { year: 0, month: 0, build: 0 };
}

// Get current date
const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth() + 1; // 1-indexed

// Check if we need to reset the build number (new year or month)
if (version.year !== currentYear || version.month !== currentMonth) {
  version.year = currentYear;
  version.month = currentMonth;
  version.build = 1;
} else {
  version.build += 1;
}

// Write updated version
fs.writeFileSync(versionFile, JSON.stringify(version, null, 2) + '\n');

console.log(`Build version updated to: Build-${version.year}-${String(version.month).padStart(2, '0')}-${version.build}`);
