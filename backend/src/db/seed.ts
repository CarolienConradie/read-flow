import { pool } from './client';

const passages = [
  {
    title: 'The Deep Ocean',
    word_count: 198,
    difficulty_level: 'beginner',
    topic: 'Science',
    text: `The deep ocean is one of Earth's last unexplored frontiers. More than 80 percent of our ocean is unmapped, unobserved, and unexplored. This vast underwater world covers over 361 million square kilometers and reaches depths exceeding 11,000 meters in the Mariana Trench.

Despite its remoteness, the deep ocean teems with life. Scientists have discovered thousands of species adapted to survive in complete darkness, near-freezing temperatures, and crushing pressures. Bioluminescence — the ability to produce light — is remarkably common in the deep sea, used for attracting prey, finding mates, and confusing predators.

The deep ocean also plays a critical role in regulating Earth's climate. Cold, dense water sinks at the poles and flows slowly along the ocean floor toward the equator, a process known as thermohaline circulation. This global conveyor belt distributes heat around the planet and stores vast amounts of carbon dioxide.

Recent technological advances have made deep-sea exploration more accessible. Remotely operated vehicles and autonomous underwater robots now allow scientists to observe environments that would have been impossible to reach just decades ago.`,
    questions: [
      { question: 'What percentage of the ocean remains unexplored?', options: ['More than 80%', 'About 50%', 'Less than 30%', 'Roughly 65%'], correct_answer: 0 },
      { question: 'What is bioluminescence primarily used for in the deep sea?', options: ['Navigation', 'Attracting prey, finding mates, and confusing predators', 'Communicating', 'Regulating body temperature'], correct_answer: 1 },
      { question: 'What is thermohaline circulation?', options: ['Movement of tectonic plates', 'A bioluminescent system', 'The global conveyor belt of sinking cold water distributing heat', 'An exploration technique'], correct_answer: 2 },
    ],
  },
  {
    title: 'The Stoic Philosophy of Marcus Aurelius',
    word_count: 210,
    difficulty_level: 'intermediate',
    topic: 'Philosophy',
    text: `Marcus Aurelius ruled the Roman Empire from 161 to 180 AD, during a period of almost continuous warfare. Yet despite his military obligations, he spent his private hours writing philosophical reflections that would eventually be compiled as the Meditations — a work he never intended for publication.

The Meditations represent the personal practice of Stoic philosophy, a school of thought founded in Athens around 300 BC. At its core, Stoicism teaches that virtue is the only true good, that we should accept what we cannot control, and that reason is the guide to a flourishing life. Marcus returned to these principles repeatedly, using writing as a tool to reinforce his own discipline and clarity.

What makes the Meditations remarkable is its honesty. Marcus does not present himself as a perfected sage but as a student constantly working to overcome his impulses, frustration, and the distractions of power.

Stoicism experienced a major revival in the twenty-first century as readers discovered that its teachings address universal challenges: how to stay focused amid distraction, how to face adversity without despair, and how to act well when the outcome is uncertain.`,
    questions: [
      { question: 'When did Marcus Aurelius rule the Roman Empire?', options: ['121 to 161 AD', '161 to 180 AD', '100 to 150 AD', '180 to 220 AD'], correct_answer: 1 },
      { question: 'What is the central teaching of Stoicism regarding virtue?', options: ['One of many goods', 'Balance with pleasure', 'Virtue is the only true good', 'Achieved through suffering'], correct_answer: 2 },
    ],
  },
];

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Seeding database...');
    for (const p of passages) {
      const { questions, ...passageData } = p;
      const { rows } = await client.query(
        `INSERT INTO passages (title, text, word_count, difficulty_level, topic)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [passageData.title, passageData.text, passageData.word_count, passageData.difficulty_level, passageData.topic]
      );
      if (rows.length > 0) {
        for (const q of questions) {
          await client.query(
            `INSERT INTO questions (passage_id, question, options, correct_answer)
             VALUES ($1, $2, $3, $4)`,
            [rows[0].id, q.question, JSON.stringify(q.options), q.correct_answer]
          );
        }
      }
    }
    console.log('Seed complete.');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
