import { Passage, Question } from '../types';

export const SAMPLE_PASSAGES: Passage[] = [
  // ── BEGINNER ──────────────────────────────────────────────────────────────
  {
    id: 'p1',
    title: 'The Deep Ocean',
    wordCount: 198,
    difficultyLevel: 'beginner',
    topic: 'Science',
    category: 'science',
    estimatedMinutes: 1,
    text: `The deep ocean is one of Earth's last unexplored frontiers. More than 80 percent of our ocean is unmapped, unobserved, and unexplored. This vast underwater world covers over 361 million square kilometers and reaches depths exceeding 11,000 meters in the Mariana Trench.

Despite its remoteness, the deep ocean teems with life. Scientists have discovered thousands of species adapted to survive in complete darkness, near-freezing temperatures, and crushing pressures. Bioluminescence — the ability to produce light — is remarkably common in the deep sea, used for attracting prey, finding mates, and confusing predators.

The deep ocean also plays a critical role in regulating Earth's climate. Cold, dense water sinks at the poles and flows slowly along the ocean floor toward the equator, a process known as thermohaline circulation. This global conveyor belt distributes heat around the planet and stores vast amounts of carbon dioxide.

Recent technological advances have made deep-sea exploration more accessible. Remotely operated vehicles and autonomous underwater robots now allow scientists to observe environments that would have been impossible to reach just decades ago.`,
  },
  {
    id: 'p2',
    title: 'Why We Sleep',
    wordCount: 192,
    difficultyLevel: 'beginner',
    topic: 'Health',
    category: 'lifestyle',
    estimatedMinutes: 1,
    text: `Sleep is one of the most important activities your body performs every night, yet it remains one of the most misunderstood. Most adults need between seven and nine hours of sleep per night, yet surveys consistently show that a large portion of the population gets far less.

During sleep, the brain cycles through distinct stages. In deep slow-wave sleep, the body repairs tissue, strengthens the immune system, and consolidates memories formed during the day. During REM sleep — the stage associated with vivid dreams — the brain processes emotions and reinforces learning.

Chronic sleep deprivation has serious consequences. It impairs decision-making, reaction time, and emotional regulation. Studies have linked persistent poor sleep to increased risks of heart disease, diabetes, obesity, and depression. Even a single night of inadequate sleep reduces cognitive performance by a measurable amount.

Simple habits can improve sleep quality significantly. Keeping a consistent sleep schedule, avoiding screens before bed, and limiting caffeine after noon are among the most evidence-based recommendations. Sleep is not wasted time — it is the foundation on which every other health behaviour rests.`,
  },
  {
    id: 'p3',
    title: 'The Power of Habits',
    wordCount: 205,
    difficultyLevel: 'beginner',
    topic: 'Psychology',
    category: 'psychology',
    estimatedMinutes: 1,
    text: `Habits shape nearly half of everything we do each day. Research by Duke University found that over 40 percent of daily actions are not conscious decisions but habitual behaviours performed automatically. Understanding how habits work gives us the ability to build better ones and break harmful ones.

Every habit follows the same three-part loop: a cue that triggers the behaviour, the routine itself, and a reward that reinforces it. The brain encodes this loop so that over time, the cue alone can trigger the entire sequence without conscious thought. This is why habits feel effortless once established — the brain is running a programme it has rehearsed hundreds of times.

To build a new habit, attach it to an existing one. This technique, known as habit stacking, uses an established cue to trigger the new behaviour. For example: "After I pour my morning coffee, I will write three sentences in my journal." The existing habit provides the cue automatically.

Breaking an unwanted habit requires disrupting the loop, not fighting willpower. Identifying the cue and replacing the routine while keeping the same reward is far more effective than simply trying to stop. The brain does not delete old habits — it writes new ones over them through repetition.`,
  },

  // ── INTERMEDIATE ──────────────────────────────────────────────────────────
  {
    id: 'p4',
    title: 'The Stoic Philosophy of Marcus Aurelius',
    wordCount: 210,
    difficultyLevel: 'intermediate',
    topic: 'Philosophy',
    category: 'general',
    estimatedMinutes: 2,
    text: `Marcus Aurelius ruled the Roman Empire from 161 to 180 AD, during a period of almost continuous warfare. Yet despite his military obligations, he spent his private hours writing philosophical reflections that would eventually be compiled as the Meditations — a work he never intended for publication.

The Meditations represent the personal practice of Stoic philosophy, a school of thought founded in Athens around 300 BC. At its core, Stoicism teaches that virtue is the only true good, that we should accept what we cannot control, and that reason is the guide to a flourishing life. Marcus returned to these principles repeatedly, using writing as a tool to reinforce his own discipline and clarity.

What makes the Meditations remarkable is its honesty. Marcus does not present himself as a perfected sage but as a student constantly working to overcome his impulses, frustration, and the distractions of power. He reminds himself, over and over, that anger is a choice, that time is fleeting, and that the opinions of others hold no genuine power over the prepared mind.

Stoicism experienced a major revival in the twenty-first century as readers discovered that its teachings address universal challenges: how to stay focused amid distraction, how to face adversity without despair, and how to act well when the outcome is uncertain.`,
  },
  {
    id: 'p5',
    title: 'How Memory Works',
    wordCount: 224,
    difficultyLevel: 'intermediate',
    topic: 'Neuroscience',
    category: 'science',
    estimatedMinutes: 2,
    text: `Memory is not a single system but a collection of processes distributed across the brain. When we experience something, the brain encodes information through the coordinated activity of neurons forming new synaptic connections — a process called long-term potentiation. This physical change in neural circuitry is what makes a memory persist.

There are several distinct types of memory. Explicit memory involves consciously recalled facts and events, and depends heavily on the hippocampus, a seahorse-shaped structure deep in the temporal lobe. Implicit memory, by contrast, includes skills and habits that operate without conscious awareness, relying instead on the basal ganglia and cerebellum.

Sleep plays a surprisingly important role in memory consolidation. During the night, the brain replays experiences from the day, transferring information from the hippocampus to the cortex for long-term storage. This is why studying before sleep tends to improve retention compared to cramming in the morning.

Retrieval is also an active process. Every time we recall a memory, we subtly reconstruct it, which makes memory vulnerable to distortion. Eyewitness accounts in legal settings, for instance, are notoriously unreliable because the act of remembering — especially under stress or suggestion — can alter what we believe we saw.

Understanding memory's mechanisms has practical implications for learning: spaced repetition, active recall, and interleaved practice all exploit the biology of how memories form and strengthen over time.`,
  },
  {
    id: 'p6',
    title: 'The Cognitive Load of Modern Life',
    wordCount: 218,
    difficultyLevel: 'intermediate',
    topic: 'Psychology',
    category: 'psychology',
    estimatedMinutes: 2,
    text: `Cognitive load refers to the total amount of mental effort being used in working memory at any given moment. Working memory — the system that holds information you are actively thinking about — is limited in both capacity and duration. When it is overwhelmed, performance degrades, decisions worsen, and learning stalls.

Modern environments are designed, often deliberately, to maximise cognitive load. Notifications, open-plan offices, endless content feeds, and the pressure of constant availability all compete for the brain's finite attentional resources. The result is a state researchers describe as continuous partial attention — a mode in which nothing receives full concentration.

The consequences extend beyond productivity. High cognitive load is associated with impulsive decision-making. When the prefrontal cortex is taxed, the brain defaults to faster, less deliberate thinking. Studies have shown that judges make more lenient decisions early in the day and after breaks — and harsher ones when fatigued. The quality of our choices is inseparable from the state of our minds.

Reducing cognitive load requires active intervention: batching tasks, protecting time for deep focus, limiting context-switching, and creating environments that support attention rather than fragment it. The goal is not merely efficiency but the recovery of something increasingly scarce — the ability to think clearly, deeply, and without interruption.`,
  },
  {
    id: 'p7',
    title: 'Nutrition and the Brain',
    wordCount: 211,
    difficultyLevel: 'intermediate',
    topic: 'Health',
    category: 'lifestyle',
    estimatedMinutes: 2,
    text: `The brain is the most metabolically demanding organ in the body, consuming roughly 20 percent of total energy intake despite accounting for only about two percent of body weight. What we eat directly affects how we think, focus, and feel — a relationship that researchers are only beginning to map with precision.

Glucose is the brain's primary fuel, but the source matters. Complex carbohydrates release glucose gradually, providing sustained cognitive energy. Simple sugars, by contrast, cause rapid spikes followed by crashes that impair focus and mood. Chronic consumption of highly processed foods has been linked to reduced hippocampal volume — the brain region central to memory and learning.

Omega-3 fatty acids, found in oily fish, walnuts, and flaxseed, are essential structural components of brain cell membranes. Deficiencies are associated with higher rates of depression, cognitive decline, and attention disorders. The gut-brain axis — a bidirectional communication highway between the microbiome and the central nervous system — means that gut health directly influences mental health.

Emerging research on dietary patterns rather than isolated nutrients suggests that diets high in vegetables, legumes, whole grains, and healthy fats consistently support better cognitive ageing. The Mediterranean diet, in particular, has been repeatedly associated with lower rates of dementia and sharper cognitive performance in older adults.`,
  },

  // ── ADVANCED ──────────────────────────────────────────────────────────────
  {
    id: 'p8',
    title: 'The Architecture of Cities',
    wordCount: 226,
    difficultyLevel: 'advanced',
    topic: 'Urban Design',
    category: 'general',
    estimatedMinutes: 2,
    text: `Cities are the most complex artifacts humans have ever built. They emerge from millions of individual decisions — where to put a road, how high to build, which land to leave open — yet they develop patterns and rhythms that feel almost organic. The study of how cities form and function has preoccupied urbanists, economists, and architects for centuries without yielding simple answers.

Jane Jacobs, writing in 1961, argued that the life of a city depended not on grand master plans but on the intricate, seemingly chaotic mix of uses at street level. She championed short blocks, aged buildings, and dense populations as the conditions that generated safety, economic vitality, and social diversity. Her ideas challenged the prevailing orthodoxy of high-modernist planning, which preferred clean separations between residential, commercial, and civic zones.

Decades later, her insights have been largely vindicated. Research consistently shows that mixed-use neighbourhoods with walkable streets generate more economic activity, lower crime rates, and stronger social ties than single-use suburban developments designed around the car.

Yet cities also face profound tensions. Density and desirability drive up land prices, displacing lower-income residents and eroding the very diversity that made neighbourhoods attractive. How cities manage growth — through zoning reform, public investment, or rent stabilisation — reveals the values of the societies that built them.`,
  },
  {
    id: 'p9',
    title: 'The Neuroscience of Decision-Making',
    wordCount: 238,
    difficultyLevel: 'advanced',
    topic: 'Neuroscience',
    category: 'science',
    estimatedMinutes: 2,
    text: `For most of the twentieth century, economists modelled human decision-making as a rational process: individuals weigh costs and benefits, apply consistent preferences, and choose the option that maximises utility. Decades of behavioural research have comprehensively dismantled this view, revealing instead a brain that relies on heuristics, shortcuts, and systematic biases.

The dual-process framework, popularised by Daniel Kahneman, distinguishes between two cognitive systems. System 1 operates automatically and intuitively, drawing on pattern recognition and emotional associations accumulated through experience. System 2 is deliberate, analytical, and slow — it can override System 1, but doing so requires effort and depletes cognitive resources over time.

Most decisions, including consequential ones, are made by System 1. This is not simply a failure of rationality — in familiar domains, intuition is often accurate and efficient. The problems arise at the boundaries: novel situations, statistical reasoning, and contexts engineered to exploit predictable biases. Loss aversion — the tendency to weight losses more heavily than equivalent gains — is perhaps the most replicated finding in behavioural economics, with consistent effects across cultures and contexts.

The prefrontal cortex plays a central role in deliberative decision-making, integrating information from multiple brain regions and modelling future outcomes. Its development is not complete until the mid-twenties, which partly explains the risk-taking characteristic of adolescence. Damage to specific prefrontal regions can leave general intelligence intact while profoundly impairing the ability to make sound decisions in daily life, suggesting that rationality and wisdom are not the same thing.`,
  },
  {
    id: 'p10',
    title: 'Language and Thought',
    wordCount: 232,
    difficultyLevel: 'advanced',
    topic: 'Linguistics',
    category: 'psychology',
    estimatedMinutes: 2,
    text: `The relationship between language and thought is one of the oldest questions in cognitive science. Does the language we speak shape the way we think? The Sapir-Whorf hypothesis, in its strong form, claims that language determines thought — that speakers of different languages inhabit fundamentally different cognitive worlds. In its weaker form, it suggests only that language influences thought, nudging speakers toward particular ways of categorising experience.

Evidence for the weaker version has accumulated steadily. Studies of colour perception show that speakers of languages with more colour terms are faster at distinguishing colours that their language marks as distinct. Languages that use absolute spatial directions — north, south, east, west — rather than relative terms like left and right produce speakers with significantly better spatial orientation, who automatically track their compass bearing at all times.

The Russian language obligates speakers to distinguish between light blue and dark blue with separate words, and Russian speakers show faster discrimination between these colours in cognitive tests. The Hopi language encodes time differently from English, and Hopi speakers show measurably different temporal reasoning patterns. These findings suggest that habitual language use genuinely shapes cognitive habits, even if it does not determine them absolutely.

Critics note that the same cognitive results can be achieved non-linguistically, and that thought clearly precedes language in development and remains possible without it. The most defensible conclusion is that language is one of many tools the mind uses to structure experience — powerful, pervasive, but not the master of thought it was once imagined to be.`,
  },
  {
    id: 'p11',
    title: 'The Economics of Attention',
    wordCount: 244,
    difficultyLevel: 'advanced',
    topic: 'Economics',
    category: 'general',
    estimatedMinutes: 2,
    text: `In 1971, Herbert Simon observed that a wealth of information creates a poverty of attention. He could not have anticipated how precisely this observation would describe the digital economy half a century later. Attention has become the scarce resource around which entire industries are organised, and the competition for it has reshaped culture, politics, and human behaviour at a scale without historical precedent.

The attention economy operates on a straightforward logic: platforms monetise user attention by selling it to advertisers. The more time users spend on a platform, the more data can be collected and the more advertisements can be served. This creates powerful incentives to maximise engagement, regardless of whether engagement is good for users. Features like infinite scroll, variable reward schedules, and social validation metrics are not incidental — they are deliberately designed to capture and retain attention by exploiting the same neural mechanisms as slot machines.

The consequences are documented and disputed in roughly equal measure. Some researchers argue that the data on smartphone use and wellbeing is weaker than the popular narrative suggests, pointing to modest effect sizes and methodological limitations. Others counter that small average effects conceal large impacts on vulnerable subgroups, particularly adolescents.

What is less contested is the structural reality: when attention is the product, the incentives of platform designers are not aligned with the interests of users. The question is not whether to regulate the attention economy but how — and whether democratic institutions can act quickly enough to shape technologies that evolve faster than any regulatory framework yet designed.`,
  },
  {
    id: 'p12',
    title: 'Intermittent Fasting and Metabolic Health',
    wordCount: 208,
    difficultyLevel: 'intermediate',
    topic: 'Health',
    category: 'lifestyle',
    estimatedMinutes: 2,
    text: `Intermittent fasting refers to eating patterns that cycle between periods of fasting and eating. Unlike traditional caloric restriction, it focuses on when you eat rather than what you eat. The most studied protocols include the 16:8 method — fasting for 16 hours and eating within an 8-hour window — and the 5:2 approach, which involves normal eating for five days and significant caloric restriction on two non-consecutive days.

During fasting periods, several beneficial metabolic processes are activated. Insulin levels drop, allowing stored fat to be released for energy. The body begins to produce ketones from fat — an alternative fuel source that the brain uses efficiently. Autophagy, the cellular process of clearing damaged proteins and organelles, is also upregulated during fasting, which may contribute to longevity and reduced disease risk.

Research in humans shows that intermittent fasting can reduce body weight, improve insulin sensitivity, lower blood pressure, and reduce markers of inflammation. The effects on longevity observed in animal studies have not yet been confirmed in long-term human trials, but preliminary data is promising.

However, intermittent fasting is not suitable for everyone. Pregnant women, those with a history of eating disorders, and individuals with certain medical conditions should avoid it without medical supervision. For most healthy adults, the evidence suggests it is a safe and effective tool for metabolic health — provided total caloric intake remains appropriate and nutrient density is maintained.`,
  },

  // ── ADDED IN FREE v1 (p13–p24) ────────────────────────────────────────────
  {
    id: 'p13',
    title: 'How Vaccines Work',
    wordCount: 210,
    difficultyLevel: 'beginner',
    topic: 'Science',
    category: 'science',
    estimatedMinutes: 1,
    text: `Vaccines are among the most powerful tools in the history of medicine, preventing millions of deaths every year. They work by training the immune system to recognise a dangerous germ before a person ever encounters the real thing.

A vaccine contains a harmless version or piece of a pathogen — a weakened or inactivated virus, a single protein from its surface, or, more recently, mRNA instructions that tell cells how to build that protein. None of these can cause the disease, but they look enough like the real threat to provoke a response.

When the immune system meets this harmless preview, it produces antibodies and, crucially, memory cells. These memory cells linger for years. If the genuine pathogen ever invades, the body recognises it instantly and mounts a fast, powerful defence — often stopping the infection before symptoms appear.

Vaccines also protect communities through herd immunity. When enough people are immune, a germ struggles to spread, shielding those who cannot be vaccinated, such as newborns or people with weakened immune systems. This collective effect eradicated smallpox, a disease that once killed hundreds of millions, and has pushed polio to the brink of elimination.`,
  },
  {
    id: 'p14',
    title: 'Why Walking Is Underrated',
    wordCount: 205,
    difficultyLevel: 'beginner',
    topic: 'Health',
    category: 'lifestyle',
    estimatedMinutes: 1,
    text: `Walking is the simplest form of exercise, yet it is often dismissed as too gentle to matter. The evidence suggests otherwise. Regular walking strengthens the heart, lowers blood pressure, and improves circulation, all without the injury risk of more intense activity.

Its benefits reach beyond the body. A well-known Stanford study found that walking, especially outdoors, significantly boosts creative thinking — many people solve problems more easily while on their feet. A short walk after a meal also helps regulate blood sugar, blunting the spike that follows eating.

For years, the goal of 10,000 steps a day was treated as a magic number, but it began as a marketing slogan rather than a scientific finding. Recent research suggests that most of the health benefits appear at around 7,000 to 8,000 steps, with gains levelling off after that. Even modest amounts of walking are linked to a meaningfully lower risk of early death.

Because it requires no equipment, no membership, and no special skill, walking is one of the most accessible health habits available. Building it into a daily routine — a walking meeting, a stroll after dinner — is a small change with a large return.`,
  },
  {
    id: 'p15',
    title: 'The Science of Gratitude',
    wordCount: 200,
    difficultyLevel: 'beginner',
    topic: 'Psychology',
    category: 'psychology',
    estimatedMinutes: 1,
    text: `Gratitude is more than good manners — it is a mental habit with measurable effects on wellbeing. Researchers define it as the practice of noticing and appreciating the good things in life, including those we often take for granted.

In a series of influential studies, psychologist Robert Emmons asked people to keep weekly journals. One group wrote down things they were grateful for; others recorded hassles or neutral events. After several weeks, the gratitude group reported greater happiness, more optimism, better sleep, and even fewer physical complaints.

Why would such a simple practice work? Gratitude appears to shift attention away from what is lacking and toward what is present. This reframing can interrupt the cycle of comparison and dissatisfaction that fuels low mood. It is not about denying problems or forcing false positivity, but about giving genuine good things their due weight.

Common practices include writing down three things that went well each day, or composing a letter of thanks to someone who helped you. These exercises work best when they are specific and heartfelt rather than routine. Like any habit, gratitude strengthens with repetition, gradually tuning the mind to notice what is worth appreciating.`,
  },
  {
    id: 'p16',
    title: 'A Brief History of Money',
    wordCount: 210,
    difficultyLevel: 'beginner',
    topic: 'Economics',
    category: 'general',
    estimatedMinutes: 1,
    text: `Before money existed, people traded by barter — swapping goods directly. But barter has a flaw economists call the double coincidence of wants: to trade, each person must want exactly what the other offers. A baker who needs shoes must find a shoemaker who happens to want bread.

To solve this, societies adopted commodity money: items widely accepted in exchange, such as salt, cattle, cowrie shells, or grain. These had value in themselves, but they were often bulky or perishable. Around 600 BC, the kingdom of Lydia minted some of the first standardised coins from precious metal, making trade faster and more reliable.

Paper money came later, pioneered in China, where carrying heavy strings of coins had become impractical. Eventually currencies became fiat money — valuable not because of any metal backing, but because a government declares it legal tender and people trust it.

Today money is increasingly digital, existing as numbers in bank databases rather than physical notes. Yet its core functions have not changed for thousands of years: money serves as a medium of exchange, a store of value, and a unit of account that lets us compare the worth of very different things.`,
  },
  {
    id: 'p17',
    title: 'Why the Sky Is Blue',
    wordCount: 205,
    difficultyLevel: 'beginner',
    topic: 'Science',
    category: 'science',
    estimatedMinutes: 1,
    text: `On a clear day the sky is a vivid blue, and the reason lies in the way sunlight interacts with the air. Although sunlight looks white, it is actually a mixture of all the colours of the rainbow, each with a different wavelength. Blue and violet light have short wavelengths; red and orange have long ones.

As sunlight passes through the atmosphere, it collides with tiny molecules of gas. These molecules scatter short-wavelength light far more strongly than long-wavelength light — an effect known as Rayleigh scattering. Blue light is therefore bounced around the sky in all directions, so wherever you look, scattered blue light reaches your eyes. Violet is scattered even more, but our eyes are less sensitive to it, and some is absorbed high in the atmosphere.

This same physics explains why sunsets glow red. When the Sun sits low on the horizon, its light must travel through much more atmosphere to reach us. Along that longer path, the blue light is scattered away entirely, leaving the reds and oranges to pass through. So the sky is not blue because it reflects the ocean — it is blue because air scatters sunlight.`,
  },
  {
    id: 'p18',
    title: 'The Rise of Antibiotic Resistance',
    wordCount: 205,
    difficultyLevel: 'intermediate',
    topic: 'Science',
    category: 'science',
    estimatedMinutes: 2,
    text: `The discovery of antibiotics in the twentieth century transformed medicine, turning once-fatal infections into routine illnesses. But that triumph is now under threat from a predictable evolutionary process: antibiotic resistance.

Bacteria reproduce rapidly and mutate often. When a population is exposed to an antibiotic, most bacteria die, but any that carry a chance mutation allowing them to survive will live to reproduce. Within a few generations, the resistant strain dominates. Bacteria can also swap resistance genes directly with one another, spreading the trait across species.

Human behaviour accelerates this process. Prescribing antibiotics for viral infections they cannot treat, failing to complete a course, and the heavy use of antibiotics in livestock farming all expose bacteria to the drugs unnecessarily, breeding resistance. The result is the emergence of dangerous strains such as MRSA, which resist many standard treatments.

Public-health experts warn of a possible "post-antibiotic era" in which common infections and minor surgeries again become life-threatening. Slowing the trend requires antibiotic stewardship — using these drugs only when necessary and exactly as directed — alongside investment in new drugs and rapid diagnostic tests. Resistance cannot be eliminated, but its pace can be managed.`,
  },
  {
    id: 'p19',
    title: 'Intrinsic and Extrinsic Motivation',
    wordCount: 205,
    difficultyLevel: 'intermediate',
    topic: 'Psychology',
    category: 'psychology',
    estimatedMinutes: 2,
    text: `Why do we do the things we do? Psychologists distinguish between two broad sources of motivation. Extrinsic motivation comes from outside rewards or pressures — money, grades, praise, or the fear of punishment. Intrinsic motivation comes from within: we act because the activity itself is interesting, enjoyable, or meaningful.

Both can drive behaviour, but they interact in surprising ways. In a classic finding called the overjustification effect, researchers found that paying people to do something they already enjoyed could actually reduce their interest in it. Once the reward stopped, they were less likely to continue than people who had never been paid. The external reward had crowded out the internal one.

The influential self-determination theory, developed by Edward Deci and Richard Ryan, argues that intrinsic motivation flourishes when three psychological needs are met: autonomy, a sense of choice; competence, a feeling of growing mastery; and relatedness, connection to others. Environments that support these needs tend to produce deeper engagement.

The implications reach into schools and workplaces. Relying too heavily on rewards and punishments can undermine the very curiosity and ownership that produce the best work. Lasting motivation often grows from meaning, not just incentives.`,
  },
  {
    id: 'p20',
    title: 'The Printing Press and the Spread of Ideas',
    wordCount: 210,
    difficultyLevel: 'intermediate',
    topic: 'History',
    category: 'general',
    estimatedMinutes: 2,
    text: `Around 1440, a German goldsmith named Johannes Gutenberg combined existing technologies — movable metal type, oil-based ink, and the screw press — into a system that could reproduce text quickly and cheaply. The consequences reshaped the world.

Before printing, books were copied by hand, usually by monks, a process so slow and costly that a single volume could take months and cost as much as a house. Literacy was confined to a small elite. Gutenberg's press collapsed those costs. Within fifty years, printing shops across Europe had produced millions of books, and the price of knowledge plummeted.

The effects rippled outward. The Protestant Reformation spread rapidly because Martin Luther's pamphlets could be printed faster than authorities could suppress them. The Scientific Revolution accelerated as researchers shared and built on one another's findings. Printing even helped standardise languages, as widely circulated texts fixed spelling and grammar that had once varied from town to town.

Historians often compare the printing press to the internet: both dramatically lowered the cost of copying and distributing information, and both unleashed waves of social, religious, and political upheaval. A change in how ideas spread can transform what a society believes and how it is governed.`,
  },
  {
    id: 'p21',
    title: 'CRISPR and the Promise of Gene Editing',
    wordCount: 215,
    difficultyLevel: 'advanced',
    topic: 'Science',
    category: 'science',
    estimatedMinutes: 2,
    text: `For decades, altering an organism's DNA was slow, imprecise, and prohibitively expensive. That changed with CRISPR-Cas9, a gene-editing tool adapted from an ancient defence mechanism that bacteria use to fend off viruses.

The system has two key components. A guide RNA is designed to match a specific sequence in the genome, and the Cas9 protein acts as molecular scissors, cutting the DNA at precisely that location. Once the strand is cut, the cell's own repair machinery can be harnessed to disable a faulty gene or insert a corrected one. What once required years and millions of dollars can now be attempted in a well-equipped lab in weeks.

The potential applications are vast: correcting the mutations behind diseases such as sickle-cell anaemia, engineering crops that resist drought, and studying gene function with unprecedented ease. Early clinical successes have already restored health to some patients with inherited blood disorders.

But the same power raises profound ethical questions, especially around editing the germline — changes that would be inherited by future generations. In 2018, a Chinese scientist provoked international condemnation by editing the genes of embryos. The discovery earned Jennifer Doudna and Emmanuelle Charpentier the 2020 Nobel Prize in Chemistry, even as society continues to debate its limits.`,
  },
  {
    id: 'p22',
    title: 'The Tragedy of the Commons',
    wordCount: 210,
    difficultyLevel: 'advanced',
    topic: 'Economics',
    category: 'general',
    estimatedMinutes: 2,
    text: `In 1968, ecologist Garrett Hardin popularised a powerful idea about why shared resources are so often destroyed. He imagined a common pasture open to all herders. Each herder benefits fully from adding one more animal, but the cost of overgrazing is shared by everyone. Acting rationally in their own interest, every herder keeps adding animals — until the pasture collapses. What is rational for each individual is ruinous for the group.

This logic, known as the tragedy of the commons, appears wherever a valuable resource is shared and difficult to restrict: overfished oceans, depleted groundwater, polluted air, and the carbon emissions driving climate change. Each actor gains from exploitation while the harm is spread across all.

Hardin saw only two solutions — government regulation or private ownership — but later research complicated that view. The political economist Elinor Ostrom, who won a Nobel Prize in 2009, documented communities around the world that had sustainably managed shared resources for centuries through their own rules, monitoring, and trust, without privatisation or top-down control.

The commons problem remains one of the central challenges of our age. Climate change is, in effect, a global commons dilemma — and solving it demands cooperation on a scale humanity has rarely achieved.`,
  },
  {
    id: 'p23',
    title: 'The Replication Crisis',
    wordCount: 210,
    difficultyLevel: 'advanced',
    topic: 'Psychology',
    category: 'psychology',
    estimatedMinutes: 2,
    text: `Science advances by producing findings that others can reproduce. So it was alarming when, over the past fifteen years, researchers discovered that a large share of published studies — particularly in psychology and parts of medicine — could not be replicated when the experiments were carefully repeated.

Several practices contributed to the problem. Small sample sizes produce unstable results that may not hold up. Publication bias means journals favour surprising, positive findings while ignoring null results, distorting the published record. And "p-hacking" — analysing data many different ways until a statistically significant result appears — can manufacture false discoveries that look rigorous. Some celebrated effects, such as the idea that adopting a "power pose" changes hormones and behaviour, have failed to replicate or remain hotly contested.

The response has been a wave of reform. Researchers increasingly preregister their hypotheses and analysis plans before collecting data, removing the temptation to fish for results. Many now share their data openly, run larger studies, and treat direct replications as valuable rather than unglamorous.

Far from discrediting science, the replication crisis is an example of its self-correcting nature at work. By scrutinising its own methods, the scientific community is building a more trustworthy foundation for future knowledge.`,
  },
  {
    id: 'p24',
    title: 'Strength Training and Healthy Aging',
    wordCount: 215,
    difficultyLevel: 'intermediate',
    topic: 'Health',
    category: 'lifestyle',
    estimatedMinutes: 2,
    text: `Strength training is often associated with young athletes and gym aesthetics, but its most important benefits may belong to older adults. Starting in our thirties, we gradually lose muscle mass in a process called sarcopenia, which accelerates with age. Left unchecked, it leads to frailty, falls, and loss of independence.

Resistance training — lifting weights, using resistance bands, or even bodyweight exercises — directly counters this decline. It preserves and rebuilds muscle, but the benefits extend further. It strengthens bones, reducing the risk of osteoporosis and fractures. It improves balance and coordination, which helps prevent the falls that are a leading cause of injury in older people. And it enhances insulin sensitivity, helping regulate blood sugar.

Crucially, research shows it is never too late to start. Studies of adults in their seventies, eighties, and even nineties have demonstrated significant gains in strength and mobility after just a few months of training. The body remains remarkably adaptable throughout life.

Health authorities recommend strengthening all major muscle groups at least twice a week, alongside regular aerobic activity. Far from being optional or vain, strength training is increasingly seen as one of the most effective ways to extend not just lifespan, but the years of healthy, independent living.`,
  },
];

export const SAMPLE_QUESTIONS: Record<string, Question[]> = {
  p1: [
    { id: 'q1-1', passageId: 'p1', question: 'What percentage of the ocean remains unexplored?', options: ['More than 80%', 'About 50%', 'Less than 30%', 'Roughly 65%'], correctAnswer: 0 },
    { id: 'q1-2', passageId: 'p1', question: 'What is bioluminescence primarily used for in the deep sea?', options: ['Navigation', 'Attracting prey, finding mates, and confusing predators', 'Communication between regions', 'Regulating body temperature'], correctAnswer: 1 },
    { id: 'q1-3', passageId: 'p1', question: 'What is thermohaline circulation?', options: ['Movement of tectonic plates', 'A bioluminescent system', 'The global conveyor belt of cold water distributing heat', 'A deep-sea exploration technique'], correctAnswer: 2 },
    { id: 'q1-4', passageId: 'p1', question: 'What has made deep-sea exploration more accessible?', options: ['Government funding', 'Remotely operated vehicles and autonomous robots', 'New scuba diving techniques', 'Satellite imaging'], correctAnswer: 1 },
  ],
  p2: [
    { id: 'q2-1', passageId: 'p2', question: 'How many hours of sleep do most adults need per night?', options: ['5 to 6 hours', '7 to 9 hours', '9 to 10 hours', '6 to 7 hours'], correctAnswer: 1 },
    { id: 'q2-2', passageId: 'p2', question: 'What happens during REM sleep?', options: ['Tissue repair and immune strengthening', 'The brain processes emotions and reinforces learning', 'The heart rate drops to its lowest point', 'Growth hormone is released'], correctAnswer: 1 },
    { id: 'q2-3', passageId: 'p2', question: 'Chronic sleep deprivation is linked to which of the following?', options: ['Improved creativity', 'Increased risk of heart disease and diabetes', 'Faster reaction times', 'Better emotional regulation'], correctAnswer: 1 },
    { id: 'q2-4', passageId: 'p2', question: 'Which is described as an evidence-based sleep recommendation?', options: ['Exercising right before bed', 'Limiting caffeine after noon', 'Taking a nap every afternoon', 'Sleeping in a warm room'], correctAnswer: 1 },
  ],
  p3: [
    { id: 'q3-1', passageId: 'p3', question: 'According to Duke University research, what percentage of daily actions are habitual?', options: ['Over 60%', 'About 25%', 'Over 40%', 'About 15%'], correctAnswer: 2 },
    { id: 'q3-2', passageId: 'p3', question: 'What are the three parts of the habit loop?', options: ['Plan, action, reflection', 'Cue, routine, reward', 'Goal, behaviour, outcome', 'Trigger, decision, result'], correctAnswer: 1 },
    { id: 'q3-3', passageId: 'p3', question: 'What is "habit stacking"?', options: ['Doing multiple habits simultaneously', 'Attaching a new habit to an existing one', 'Writing down all your habits', 'Replacing a bad habit with exercise'], correctAnswer: 1 },
    { id: 'q3-4', passageId: 'p3', question: 'What does the brain do with old habits?', options: ['Deletes them permanently', 'Stores them in long-term memory forever', 'Writes new habits over them through repetition', 'Transfers them to the subconscious'], correctAnswer: 2 },
  ],
  p4: [
    { id: 'q4-1', passageId: 'p4', question: 'When did Marcus Aurelius rule the Roman Empire?', options: ['121 to 161 AD', '161 to 180 AD', '100 to 150 AD', '180 to 220 AD'], correctAnswer: 1 },
    { id: 'q4-2', passageId: 'p4', question: 'What is the central teaching of Stoicism regarding virtue?', options: ['One of many goods', 'Should be balanced with pleasure', 'Virtue is the only true good', 'Achieved through suffering'], correctAnswer: 2 },
    { id: 'q4-3', passageId: 'p4', question: 'Why is the Meditations considered remarkable?', options: ['It was his only published work', 'Its honesty in showing Marcus as a student, not a perfected sage', 'It contains military strategy', 'It was written during peacetime'], correctAnswer: 1 },
    { id: 'q4-4', passageId: 'p4', question: 'Stoicism was founded in Athens around:', options: ['100 BC', '500 BC', '300 BC', '50 AD'], correctAnswer: 2 },
  ],
  p5: [
    { id: 'q5-1', passageId: 'p5', question: 'What brain structure is heavily involved in explicit memory?', options: ['Cerebellum', 'Basal ganglia', 'Hippocampus', 'Prefrontal cortex'], correctAnswer: 2 },
    { id: 'q5-2', passageId: 'p5', question: 'What happens to memories during sleep?', options: ['They are deleted', 'Transferred from hippocampus to cortex for long-term storage', 'Encoded for the first time', 'Remain in the hippocampus unchanged'], correctAnswer: 1 },
    { id: 'q5-3', passageId: 'p5', question: 'Why are eyewitness accounts unreliable?', options: ['People are dishonest', 'Remembering under stress can alter what we believe we saw', 'The brain cannot store visual information', 'Witnesses are rarely present'], correctAnswer: 1 },
    { id: 'q5-4', passageId: 'p5', question: 'Which learning technique exploits the biology of memory?', options: ['Cramming the night before', 'Reading once and highlighting', 'Spaced repetition and active recall', 'Passive listening'], correctAnswer: 2 },
  ],
  p6: [
    { id: 'q6-1', passageId: 'p6', question: 'What does cognitive load refer to?', options: ['The speed of neural processing', 'Total mental effort used in working memory', 'The number of decisions made per day', 'The emotional weight of a situation'], correctAnswer: 1 },
    { id: 'q6-2', passageId: 'p6', question: 'What is "continuous partial attention"?', options: ['A method of speed reading', 'A meditation technique', 'A state where nothing receives full concentration', 'The ability to multitask effectively'], correctAnswer: 2 },
    { id: 'q6-3', passageId: 'p6', question: 'What does the study of judges demonstrate about cognitive load?', options: ['Judges are biased by race', 'Decisions worsen when the prefrontal cortex is taxed', 'Judges make better decisions after lunch', 'Cognitive load has no effect on legal decisions'], correctAnswer: 1 },
    { id: 'q6-4', passageId: 'p6', question: 'Which strategy is recommended for reducing cognitive load?', options: ['Working longer hours', 'Limiting context-switching and protecting deep focus time', 'Taking more meetings', 'Increasing notification frequency'], correctAnswer: 1 },
  ],
  p7: [
    { id: 'q7-1', passageId: 'p7', question: 'What percentage of total energy does the brain consume?', options: ['About 5%', 'About 10%', 'About 20%', 'About 35%'], correctAnswer: 2 },
    { id: 'q7-2', passageId: 'p7', question: 'What is the gut-brain axis?', options: ['A nerve connecting the stomach to the brainstem', 'A bidirectional communication highway between the microbiome and central nervous system', 'A metaphor for intuition', 'A digestive process affecting mood'], correctAnswer: 1 },
    { id: 'q7-3', passageId: 'p7', question: 'Which fatty acids are described as essential for brain cell membranes?', options: ['Saturated fats', 'Trans fats', 'Omega-6 fatty acids', 'Omega-3 fatty acids'], correctAnswer: 3 },
    { id: 'q7-4', passageId: 'p7', question: 'Which dietary pattern is associated with lower rates of dementia?', options: ['High-protein carnivore diet', 'Mediterranean diet', 'Low-fat diet', 'Ketogenic diet'], correctAnswer: 1 },
  ],
  p8: [
    { id: 'q8-1', passageId: 'p8', question: 'What did Jane Jacobs argue was essential to a city\'s life?', options: ['Grand master plans', 'Separation of residential and commercial zones', 'Mixed uses, short blocks, dense populations at street level', 'Wide roads and ample parking'], correctAnswer: 2 },
    { id: 'q8-2', passageId: 'p8', question: 'When did Jane Jacobs write her influential work?', options: ['1945', '1961', '1978', '1990'], correctAnswer: 1 },
    { id: 'q8-3', passageId: 'p8', question: 'What does research show about mixed-use walkable neighbourhoods?', options: ['More traffic and pollution', 'Harder to govern', 'More economic activity, lower crime, and stronger social ties', 'More expensive to maintain'], correctAnswer: 2 },
    { id: 'q8-4', passageId: 'p8', question: 'What profound tension do desirable cities face?', options: ['Too many parks', 'Density drives up land prices, displacing lower-income residents', 'Lack of architectural diversity', 'Insufficient public transport'], correctAnswer: 1 },
  ],
  p9: [
    { id: 'q9-1', passageId: 'p9', question: 'What does System 1 thinking rely on?', options: ['Deliberate analysis', 'Pattern recognition and emotional associations', 'Mathematical calculation', 'Long-term planning'], correctAnswer: 1 },
    { id: 'q9-2', passageId: 'p9', question: 'What is loss aversion?', options: ['Fear of making any decision', 'The tendency to weight losses more heavily than equivalent gains', 'Avoiding all financial risk', 'Preference for the status quo in all situations'], correctAnswer: 1 },
    { id: 'q9-3', passageId: 'p9', question: 'When is prefrontal cortex development complete?', options: ['Late teens', 'Around age 21', 'Mid-twenties', 'Early thirties'], correctAnswer: 2 },
    { id: 'q9-4', passageId: 'p9', question: 'What does damage to prefrontal regions typically leave intact?', options: ['Emotional regulation only', 'General intelligence', 'Decision-making ability', 'Memory formation'], correctAnswer: 1 },
  ],
  p10: [
    { id: 'q10-1', passageId: 'p10', question: 'What does the strong form of the Sapir-Whorf hypothesis claim?', options: ['Language is unrelated to thought', 'Language influences but does not determine thought', 'Language determines thought entirely', 'All languages encode thought identically'], correctAnswer: 2 },
    { id: 'q10-2', passageId: 'p10', question: 'What advantage do speakers of languages with absolute spatial directions have?', options: ['Better colour discrimination', 'Significantly better spatial orientation', 'Faster reading speed', 'Larger working memory'], correctAnswer: 1 },
    { id: 'q10-3', passageId: 'p10', question: 'What does the Russian language obligate speakers to distinguish?', options: ['Past and future tense simultaneously', 'Light blue and dark blue with separate words', 'Gender in all nouns', 'Formal and informal registers'], correctAnswer: 1 },
    { id: 'q10-4', passageId: 'p10', question: 'What is the most defensible conclusion about language and thought?', options: ['Language is the master of thought', 'Language has no effect on cognition', 'Language is one of many tools the mind uses to structure experience', 'Thought is impossible without language'], correctAnswer: 2 },
  ],
  p11: [
    { id: 'q11-1', passageId: 'p11', question: 'Who observed that "a wealth of information creates a poverty of attention"?', options: ['Marshall McLuhan', 'Herbert Simon', 'Daniel Kahneman', 'B.F. Skinner'], correctAnswer: 1 },
    { id: 'q11-2', passageId: 'p11', question: 'How do attention economy platforms make money?', options: ['Subscription fees', 'Selling user data directly', 'Selling user attention to advertisers', 'Licensing content'], correctAnswer: 2 },
    { id: 'q11-3', passageId: 'p11', question: 'Which design feature is compared to a slot machine in the passage?', options: ['Search algorithms', 'Variable reward schedules', 'Comment sections', 'Profile customisation'], correctAnswer: 1 },
    { id: 'q11-4', passageId: 'p11', question: 'What is described as the less contested structural reality?', options: ['Smartphones cause depression', 'Platform incentives are not aligned with user interests', 'Social media should be banned', 'Regulation always reduces innovation'], correctAnswer: 1 },
  ],
  p12: [
    { id: 'q12-1', passageId: 'p12', question: 'What does the 16:8 intermittent fasting method involve?', options: ['Eating 16 small meals in 8 hours', 'Fasting for 16 hours and eating within an 8-hour window', 'Eating 16 grams of carbs for 8 days', 'Alternating 16 and 8 calorie days'], correctAnswer: 1 },
    { id: 'q12-2', passageId: 'p12', question: 'What is autophagy?', options: ['Automatic eating behaviour', 'The cellular process of clearing damaged proteins and organelles', 'A type of digestive enzyme', 'Rapid fat burning during exercise'], correctAnswer: 1 },
    { id: 'q12-3', passageId: 'p12', question: 'What is the brain\'s alternative fuel source during fasting?', options: ['Amino acids', 'Glycogen', 'Ketones', 'Lactate'], correctAnswer: 2 },
    { id: 'q12-4', passageId: 'p12', question: 'For whom is intermittent fasting NOT recommended without medical supervision?', options: ['Athletes and bodybuilders', 'People over age 50', 'Pregnant women and those with eating disorders', 'Vegetarians and vegans'], correctAnswer: 2 },
  ],
  p13: [
    { id: 'q13-1', passageId: 'p13', question: 'How do vaccines protect against disease?', options: ['By killing germs already in the body', 'By training the immune system to recognise a pathogen in advance', 'By replacing damaged cells', 'By boosting overall metabolism'], correctAnswer: 1 },
    { id: 'q13-2', passageId: 'p13', question: 'What is the role of memory cells?', options: ['They store nutrients', 'They linger and enable a fast defence if the real pathogen appears', 'They produce energy for the immune system', 'They remove the vaccine from the body'], correctAnswer: 1 },
    { id: 'q13-3', passageId: 'p13', question: 'What is herd immunity?', options: ['Immunity passed from parent to child', 'When enough people are immune that a germ struggles to spread', 'A vaccine given only to animals', 'Natural immunity after surviving an infection'], correctAnswer: 1 },
    { id: 'q13-4', passageId: 'p13', question: 'Which disease has been eradicated through vaccination?', options: ['Malaria', 'Tuberculosis', 'Smallpox', 'Influenza'], correctAnswer: 2 },
  ],
  p14: [
    { id: 'q14-1', passageId: 'p14', question: 'What did a Stanford study find about walking?', options: ['It builds muscle quickly', 'It significantly boosts creative thinking', 'It cures insomnia', 'It replaces the need for other exercise'], correctAnswer: 1 },
    { id: 'q14-2', passageId: 'p14', question: 'Why is a walk after a meal helpful?', options: ['It suppresses appetite', 'It helps regulate blood sugar', 'It instantly burns all the calories eaten', 'It prevents all weight gain'], correctAnswer: 1 },
    { id: 'q14-3', passageId: 'p14', question: 'What does the passage say about the 10,000-steps goal?', options: ['It is the scientifically proven ideal', 'It began as a marketing slogan, with most benefits by about 7,000–8,000 steps', 'It is far too low for any benefit', 'It applies only to athletes'], correctAnswer: 1 },
    { id: 'q14-4', passageId: 'p14', question: 'What makes walking so accessible?', options: ['It requires a gym membership', 'It needs no equipment, membership, or special skill', 'It must be done outdoors', 'It works only for young people'], correctAnswer: 1 },
  ],
  p15: [
    { id: 'q15-1', passageId: 'p15', question: 'How do researchers define gratitude?', options: ['Simple politeness toward others', 'Noticing and appreciating the good things in life', 'Avoiding all negative emotions', 'Rewarding yourself for success'], correctAnswer: 1 },
    { id: 'q15-2', passageId: 'p15', question: 'What did Robert Emmons\'s journaling studies find?', options: ['No measurable effects', 'The gratitude group reported more happiness and better sleep', 'Writing about hassles improved mood the most', 'Gratitude reduced motivation'], correctAnswer: 1 },
    { id: 'q15-3', passageId: 'p15', question: 'How does gratitude appear to improve mood?', options: ['By denying that problems exist', 'By shifting attention from what is lacking to what is present', 'By increasing competition with others', 'By suppressing all emotion'], correctAnswer: 1 },
    { id: 'q15-4', passageId: 'p15', question: 'When are gratitude exercises most effective?', options: ['When done quickly and routinely', 'When specific and heartfelt', 'When kept completely secret', 'Only when written to strangers'], correctAnswer: 1 },
  ],
  p16: [
    { id: 'q16-1', passageId: 'p16', question: 'What is the "double coincidence of wants"?', options: ['A type of ancient coin', 'The need for each trader to want exactly what the other offers', 'A banking term for interest', 'A modern digital payment system'], correctAnswer: 1 },
    { id: 'q16-2', passageId: 'p16', question: 'Where were some of the first standardised coins minted?', options: ['China', 'Rome', 'The kingdom of Lydia', 'Egypt'], correctAnswer: 2 },
    { id: 'q16-3', passageId: 'p16', question: 'What is fiat money?', options: ['Money backed by gold', 'Money valuable because a government declares it legal tender and people trust it', 'Money made only of precious metal', 'Money used exclusively in China'], correctAnswer: 1 },
    { id: 'q16-4', passageId: 'p16', question: 'Which is NOT listed as a core function of money?', options: ['Medium of exchange', 'Store of value', 'Unit of account', 'Source of happiness'], correctAnswer: 3 },
  ],
  p17: [
    { id: 'q17-1', passageId: 'p17', question: 'What is sunlight actually made of?', options: ['Only blue light', 'A mixture of all the colours, each with a different wavelength', 'Pure white energy with no colour', 'Mostly red light'], correctAnswer: 1 },
    { id: 'q17-2', passageId: 'p17', question: 'What effect makes the sky appear blue?', options: ['Reflection from the ocean', 'Rayleigh scattering of short-wavelength light by air molecules', 'Absorption of red light by clouds', 'The Sun emitting blue light'], correctAnswer: 1 },
    { id: 'q17-3', passageId: 'p17', question: 'Why do sunsets appear red?', options: ['The Sun changes colour at dusk', 'Light travels through more atmosphere, scattering the blue away', 'The ocean reflects red light upward', 'Dust in the air is red'], correctAnswer: 1 },
    { id: 'q17-4', passageId: 'p17', question: 'Why don\'t we see the sky as violet, even though violet scatters more?', options: ['Violet is not present in sunlight', 'Our eyes are less sensitive to it and some is absorbed high up', 'Violet light travels too slowly', 'Clouds block all violet light'], correctAnswer: 1 },
  ],
  p18: [
    { id: 'q18-1', passageId: 'p18', question: 'How does antibiotic resistance arise in a bacterial population?', options: ['Bacteria consciously choose to resist', 'Survivors of a chance mutation reproduce until the resistant strain dominates', 'Antibiotics create brand-new bacteria', 'Resistance is inherited from humans'], correctAnswer: 1 },
    { id: 'q18-2', passageId: 'p18', question: 'How can bacteria spread resistance beyond reproduction?', options: ['By swapping resistance genes directly with one another', 'Only through the air', 'By infecting viruses', 'They cannot spread it at all'], correctAnswer: 0 },
    { id: 'q18-3', passageId: 'p18', question: 'Which behaviour accelerates resistance?', options: ['Completing a full course of antibiotics', 'Using antibiotics for viral infections and heavily in livestock', 'Avoiding antibiotics when they are not needed', 'Getting vaccinated'], correctAnswer: 1 },
    { id: 'q18-4', passageId: 'p18', question: 'What is "antibiotic stewardship"?', options: ['Banning all antibiotics', 'Using antibiotics only when necessary and exactly as directed', 'Giving antibiotics to farm animals', 'Taking antibiotics to prevent illness'], correctAnswer: 1 },
  ],
  p19: [
    { id: 'q19-1', passageId: 'p19', question: 'What is intrinsic motivation?', options: ['Acting for money or praise', 'Acting because the activity itself is interesting or meaningful', 'Acting only out of fear', 'Acting only under supervision'], correctAnswer: 1 },
    { id: 'q19-2', passageId: 'p19', question: 'What is the overjustification effect?', options: ['Rewards always increase motivation', 'Paying people for something they enjoy can reduce their interest in it', 'People consistently overestimate their abilities', 'Punishment improves performance'], correctAnswer: 1 },
    { id: 'q19-3', passageId: 'p19', question: 'Which three needs does self-determination theory emphasise?', options: ['Money, status, and power', 'Autonomy, competence, and relatedness', 'Speed, accuracy, and effort', 'Safety, food, and shelter'], correctAnswer: 1 },
    { id: 'q19-4', passageId: 'p19', question: 'What is a key implication for schools and workplaces?', options: ['Always use more rewards', 'Over-relying on rewards and punishments can undermine genuine engagement', 'Motivation cannot be influenced at all', 'Praise should be avoided entirely'], correctAnswer: 1 },
  ],
  p20: [
    { id: 'q20-1', passageId: 'p20', question: 'What did Gutenberg combine to create his printing system?', options: ['Paper, ink, and early computers', 'Movable metal type, oil-based ink, and the screw press', 'Steam power and metal type', 'Photography and ink'], correctAnswer: 1 },
    { id: 'q20-2', passageId: 'p20', question: 'How were books produced before the printing press?', options: ['In large factories', 'Copied by hand, slowly and expensively', 'By early mechanical robots', 'They did not exist'], correctAnswer: 1 },
    { id: 'q20-3', passageId: 'p20', question: 'How did printing affect the Protestant Reformation?', options: ['It slowed the Reformation down', 'Luther\'s pamphlets spread faster than authorities could suppress them', 'It had no measurable effect', 'It was used only by the Church'], correctAnswer: 1 },
    { id: 'q20-4', passageId: 'p20', question: 'Why do historians compare the printing press to the internet?', options: ['Both used electricity', 'Both dramatically lowered the cost of copying and distributing information', 'Both were invented in Germany', 'Both were controlled by governments'], correctAnswer: 1 },
  ],
  p21: [
    { id: 'q21-1', passageId: 'p21', question: 'Where does the CRISPR system originate?', options: ['A defence mechanism bacteria use against viruses', 'Human stem cells', 'A fully synthetic laboratory molecule', 'Plant chloroplasts'], correctAnswer: 0 },
    { id: 'q21-2', passageId: 'p21', question: 'What role does the Cas9 protein play?', options: ['It designs the guide RNA', 'It acts as molecular scissors, cutting DNA at a target location', 'It repairs every mutation automatically', 'It copies the entire genome'], correctAnswer: 1 },
    { id: 'q21-3', passageId: 'p21', question: 'Why is germline editing especially controversial?', options: ['It is simply too expensive', 'The changes would be inherited by future generations', 'It only works in plants', 'It cannot be done with CRISPR'], correctAnswer: 1 },
    { id: 'q21-4', passageId: 'p21', question: 'Who received the 2020 Nobel Prize in Chemistry for CRISPR?', options: ['Watson and Crick', 'Doudna and Charpentier', 'Mendel and Darwin', 'Franklin and Wilkins'], correctAnswer: 1 },
  ],
  p22: [
    { id: 'q22-1', passageId: 'p22', question: 'What is the core of the tragedy of the commons?', options: ['Shared resources are always owned by governments', 'What is rational for each individual can be ruinous for the group', 'People are naturally generous with shared resources', 'Shared resources never run out'], correctAnswer: 1 },
    { id: 'q22-2', passageId: 'p22', question: 'Which is an example of the commons problem?', options: ['A privately owned farm', 'Overfished oceans and carbon emissions', 'A locked private warehouse', 'A personal savings account'], correctAnswer: 1 },
    { id: 'q22-3', passageId: 'p22', question: 'What did Elinor Ostrom\'s research show?', options: ['Only governments can manage shared resources', 'Communities can sustainably self-manage shared resources through their own rules', 'The commons problem is a myth', 'Privatisation always fails'], correctAnswer: 1 },
    { id: 'q22-4', passageId: 'p22', question: 'Why is climate change described as a global commons dilemma?', options: ['It affects only one country', 'Each actor gains from emitting while the harm is shared by all', 'It has already been fully solved', 'It involves no shared resources'], correctAnswer: 1 },
  ],
  p23: [
    { id: 'q23-1', passageId: 'p23', question: 'What is the replication crisis?', options: ['A shortage of working scientists', 'The discovery that many published findings cannot be reproduced', 'A dispute over research funding', 'A type of statistical software'], correctAnswer: 1 },
    { id: 'q23-2', passageId: 'p23', question: 'What is publication bias?', options: ['Journals favouring surprising positive findings over null results', 'Bias against famous authors', 'A preference for very old studies', 'Publishing research too slowly'], correctAnswer: 0 },
    { id: 'q23-3', passageId: 'p23', question: 'What is "p-hacking"?', options: ['Stealing another lab\'s data', 'Analysing data many ways until a significant result appears', 'Hacking into journal websites', 'A method for teaching statistics'], correctAnswer: 1 },
    { id: 'q23-4', passageId: 'p23', question: 'How does preregistration help?', options: ['It guarantees positive results', 'It commits researchers to hypotheses and analysis plans before collecting data', 'It speeds up publication', 'It automatically increases sample size'], correctAnswer: 1 },
  ],
  p24: [
    { id: 'q24-1', passageId: 'p24', question: 'What is sarcopenia?', options: ['A bone infection', 'The gradual loss of muscle mass with age', 'A type of strength training', 'A heart condition'], correctAnswer: 1 },
    { id: 'q24-2', passageId: 'p24', question: 'Besides building muscle, what is another benefit of resistance training?', options: ['It weakens the bones over time', 'It strengthens bones and improves balance', 'It reduces insulin sensitivity', 'It has no other effects'], correctAnswer: 1 },
    { id: 'q24-3', passageId: 'p24', question: 'What does research say about starting strength training late in life?', options: ['It is dangerous after age 60', 'Even adults in their 70s–90s can make significant gains', 'It only works for young people', 'Gains are impossible after age 50'], correctAnswer: 1 },
    { id: 'q24-4', passageId: 'p24', question: 'How often do health authorities recommend strengthening major muscle groups?', options: ['Every single day', 'At least twice a week', 'Once a month', 'Only when convenient'], correctAnswer: 1 },
  ],
};
