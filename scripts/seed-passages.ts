/**
 * One-time seed: pushes the bundled passages + questions into the Firestore
 * `passages` and `questions` collections, so the app loads its library from
 * Firestore instead of the bundle.
 *
 * The Admin SDK bypasses security rules, so this works despite the client-write
 * lockdown in firestore.rules.
 *
 * Run (see docs/BACKEND_SETUP.md for full setup):
 *   cd scripts && npm install
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npx ts-node seed-passages.ts
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
// Single source of truth — reuse the bundled content so Firestore + app never drift.
import { SAMPLE_PASSAGES, SAMPLE_QUESTIONS } from "../mobile/src/constants/passages";

initializeApp({ credential: applicationDefault() });
const db = getFirestore();

async function seed(): Promise<void> {
  let batch = db.batch();
  let ops = 0;
  const flush = async () => {
    if (ops > 0) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  };

  for (const passage of SAMPLE_PASSAGES) {
    const { id, ...data } = passage;
    batch.set(db.collection("passages").doc(id), data);
    if (++ops >= 400) await flush();
  }

  let questionCount = 0;
  for (const questions of Object.values(SAMPLE_QUESTIONS)) {
    for (const question of questions) {
      const { id, ...data } = question;
      batch.set(db.collection("questions").doc(id), data);
      questionCount++;
      if (++ops >= 400) await flush();
    }
  }

  await flush();
  console.log(`✓ Seeded ${SAMPLE_PASSAGES.length} passages and ${questionCount} questions.`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
