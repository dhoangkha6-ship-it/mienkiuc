import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8')) as {
  firestore: Record<string, unknown>;
};

test('firestore.rules starts with rules_version 2 and default-deny safety net', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection declared in firebase-blueprint.json has an explicit match block in firestore.rules', () => {
  for (const collectionPath of Object.keys(blueprint.firestore)) {
    assert.ok(
      rulesText.includes(`match ${collectionPath}`),
      `Missing match block for ${collectionPath}`
    );
  }
});

test('RBAC prevents privilege escalation and email spoofing', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)/);
  assert.match(rulesText, /incoming\(\)\.role == 'PLAYER' \|\| isAdmin\(\)/);
  assert.match(rulesText, /incoming\(\)\.role == existing\(\)\.role/);
});

test('no blanket signed-in reads or unbounded writes exist', () => {
  assert.doesNotMatch(rulesText, /allow\s+(read|list)\s*:\s*if\s+isSignedIn\(\)\s*;/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /isValidPlayerProfile\(incoming\(\)/);
  assert.match(rulesText, /isValidQuestRecord\(incoming\(\)/);
  assert.match(rulesText, /isValidNpcRecord\(incoming\(\)/);
});

test('activityLogs are strictly append-only and completed questProgress is locked for players', () => {
  assert.match(rulesText, /match \/activityLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesText, /existing\(\)\.status != 'completed'/);
});
