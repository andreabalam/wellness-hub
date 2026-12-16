export interface Exercise {
  t: string
  d: string
  i: string
}

export interface WorkoutDay {
  slot: string
  type: string
  label: string
  time: string
  color: string
  solin: string
  exs: Exercise[]
  /** Option B: an alternative session for the same slot (logged as this day) */
  altLabel?: string
  alts?: Exercise[]
  /** Session type when Option B is logged (e.g. 'Pilates'); defaults to `type` */
  altType?: string
}

export interface WorkoutWeek {
  week: number
  label: string
  color: string
  note: string
  nutr: string
  days: WorkoutDay[]
  /** plan version (WORKOUT_PLAN_VERSION); absent on plans saved before v2 */
  v?: number
}

export interface PlanNote {
  icon: string
  title: string
  color: string
  text: string
}

/**
 * Bump when WORKOUT_PLAN changes shape or content. A stored (synced) plan whose
 * weeks don't carry this version is treated as outdated and the built-in plan
 * is shown instead — so a new release actually reaches signed-in users.
 */
export const WORKOUT_PLAN_VERSION = 5

// ── Cycle-synced plan builders ───────────────────────────────────
// A 6-workout rotation, followed in order from where you left off (not by
// weekday): 2 lower, 2 upper, 1 full body, 1 conditioning. Every day has a
// lighter Option B: ballet-inspired on Days 1-4, Pilates on Days 5 and 6. Same structure every week; each cycle phase only adjusts sets,
// conditioning intensity and the swap options. Research (Colenso-Semple 2023,
// McNulty 2020) finds no reliable phase effect on strength or hypertrophy, so
// the plan trains all month and adjusts by symptoms rather than switching
// programmes.

const ex = (t: string, d: string, i: string): Exercise => ({ t, d, i })

interface PhaseDose {
  /** sets on the first (main) lift of each strength day (Days 1-4) */
  main: number
  /** added to every other set count (-1 in the maintain week) */
  acc: number
  /** cue appended to the main lifts */
  cue: string
  /** extra warm-up minutes before the strength days */
  warmup: string
}

const sets = (base: number, p: PhaseDose) => Math.max(2, base + p.acc)

/** Day 6 Option B: low-impact cardio + core (no jumping) */
const PILATES_B: Exercise[] = [
  ex('Warm-up march with arm reaches', '3 min', 'March in place, reaching the arms overhead.'),
  ex(
    'Squat to overhead reach',
    '3×40s',
    'Circuit: this and the next three moves back to back, 40s each, 30s rest, 3 rounds. Squat down, stand and sweep the arms overhead.',
  ),
  ex(
    'Standing knee-to-elbow crunch',
    '3×40s',
    'Hands behind the head. Lift one knee and bring the opposite elbow toward it; alternate at a steady pace.',
  ),
  ex(
    'Plank to downward dog',
    '3×40s',
    'From a high plank, push the hips up and back into downward dog, then return to plank.',
  ),
  ex(
    'Alternating reverse lunge with reach',
    '3×40s',
    'Step back into a lunge and reach both arms overhead, return, switch legs.',
  ),
  ex(
    'Single-leg stretch',
    '10 per side',
    'Head up, pull one knee in while the other leg extends long. Switch with control.',
  ),
  ex(
    'Double-leg stretch',
    '8 reps',
    'Head up, hug the knees in, then reach the arms overhead and legs long at the same time; circle the arms back to the knees.',
  ),
  ex(
    'Bird-dog',
    '2×8 per side, 2s hold',
    'All fours. Reach opposite arm and leg long, hold, return without shifting the hips.',
  ),
  ex(
    'Mermaid side stretch',
    '4 per side',
    'Seated with legs to one side, reach the opposite arm overhead and breathe into the side of the ribs.',
  ),
]

// Ballet-inspired Option Bs: light (or no) weights, high reps, slow control.
// Great for balance, hip mobility, posture and muscular endurance; they don't
// build strength like the weighted days, so they're a swap, not the default.
const BALLERINA_GLUTES_HAMS: Exercise[] = [
  ex(
    'Warm-up: leg swings + pliés',
    '3 min',
    'Hand on a chair or counter as a barre. 10 leg swings front-back per side, then 10 slow pliés in first position.',
  ),
  ex(
    'Arabesque hinge',
    '3×12 per side',
    'Standing on one leg, hinge forward as the other leg reaches long behind you until body and leg form a line. Fingertips on the barre if needed. Squeeze the standing glute to come up.',
  ),
  ex(
    'Standing attitude lifts',
    '3×15 per side',
    'Hold the barre, working knee bent and turned out behind you at hip height. Lift a few inches and lower without arching the lower back.',
  ),
  ex(
    'Bridge with leg extension',
    '3×10 per side',
    'Bridge up, extend one leg long at knee height, hold 2s, lower the hips with the leg still extended. Hips stay level.',
  ),
  ex(
    'Prone heel squeezes',
    '3×20',
    'Face down, knees wide and bent, heels touching. Lift the knees slightly and squeeze the heels together in small pulses.',
  ),
  ex(
    'Standing hamstring curl pulses',
    '3×20 per side',
    'Hold the barre, hinge slightly. Curl one heel toward your butt in small pulses, knee pointing down. Ankle weight optional.',
  ),
]

const BALLERINA_ARMS: Exercise[] = [
  ex(
    'Warm-up: arm circles + cat-cow',
    '3 min',
    'Small to big arm circles 30s each way, then 1 min of slow cat-cow.',
  ),
  ex(
    'Port de bras (2-3 lb)',
    '3×8 slow sequences',
    'Flow the arms through first, second, fifth (overhead) and back to first, staying long and soft. Shoulders down, ribs closed.',
  ),
  ex(
    'Push-ups, 3s down',
    '3×8-12',
    'Same incline as your Day 2 push-ups or one step easier. Elbows hug the ribs like a triceps push-up.',
  ),
  ex(
    'Triceps "wings" (2-3 lb)',
    '3×20',
    'Hinge forward slightly, arms straight back by your hips, palms up. Pulse the arms up and back.',
  ),
  ex(
    'Plank to pike',
    '3×10',
    'High plank, then lift the hips into a pike (downward dog) and lower back to plank with control.',
  ),
  ex(
    'Push-up to side plank',
    '3×6 per side',
    'One push-up, then rotate into a side plank with the top arm reaching to the ceiling. Return and switch sides.',
  ),
]

const BALLERINA_QUADS: Exercise[] = [
  ex(
    'Warm-up: relevés + leg sweeps',
    '3 min',
    'Holding the barre: 15 slow relevés (rise onto the balls of the feet), then 10 front-to-side leg sweeps per side.',
  ),
  ex(
    'Second-position plié squat with relevé',
    '3×15',
    'Wide stance, toes turned out. Sink into a plié, rise onto the toes at the bottom, lower the heels, press up to stand.',
  ),
  ex(
    'Curtsy lunge',
    '3×12 per side',
    'Step one leg diagonally behind the other and bend both knees. Front knee tracks over the toes. Light DBs optional.',
  ),
  ex(
    'Relevé calf raises',
    '3×20',
    'In first position, rise high onto the balls of the feet, hold 1s, lower slowly. Do them on one leg to make it harder.',
  ),
  ex(
    'Wall-sit pulses',
    '3×30s',
    'Back on the wall, thighs about parallel. Pulse an inch up and down, or hold still in relevé (heels lifted).',
  ),
  ex(
    'Standing lateral leg sweeps',
    '3×15 per side',
    'Tall at the barre, sweep the straight leg out to the side and back with control. Standing hip stays level.',
  ),
]

function day1(p: PhaseDose, color: string): WorkoutDay {
  return {
    slot: 'Day 1',
    type: 'Home',
    label: 'Lower A - Glutes & Hamstrings',
    time: '45-50 min',
    color,
    solin: `Main lift ${p.main} sets. ${p.cue}`,
    exs: [
      ex(
        'Warm-up',
        p.warmup,
        'Banded glute bridges 2×20, then 10 bodyweight good mornings and 10 leg swings per side.',
      ),
      ex(
        'Single-leg hip thrust',
        `${p.main}×10-12 per side`,
        'Upper back on the couch, 15 lb DB on the working hip. Drive through the heel, pause 2s at the top. Start with the right leg and match those reps on the left.',
      ),
      ex(
        'Single-leg RDL (15 lb)',
        `${sets(3, p)}×10 per side, 3s down`,
        'Soft knee, hinge from the hip, DB in the opposite hand. Stop when you feel the hamstring stretch; squeeze the glute to stand.',
      ),
      ex(
        'B-stance hip thrust',
        `${sets(3, p)}×15 per side`,
        'Loop band above knees. Working foot flat, the other heel lifted slightly forward as a kickstand. Push the knees out against the band.',
      ),
      ex(
        'Sliding hamstring curls',
        `${sets(3, p)}×10-12, 3s slide-out`,
        'Heels on a towel or in socks on a hard floor. Bridge up, slide heels out until legs are nearly straight, pull back in with hips up. On carpet or a mat: single-leg glute bridge walkouts 3×8-10.',
      ),
      ex(
        'OR loop-band lying hamstring curl',
        `${sets(3, p)}×15-20 per side, 2s pause at top`,
        'Face down, loop band around both ankles. Pin one leg to the mat and curl the other heel toward your butt.',
      ),
      ex(
        'Frog pumps',
        '2×max',
        'On your back, soles together, knees wide. Pump the hips up, squeeze hard at the top.',
      ),
    ],
    altLabel: 'Option B: Ballerina - Glutes & Hamstrings (~30 min)',
    altType: 'Pilates',
    alts: BALLERINA_GLUTES_HAMS,
  }
}

function lowerQuads(p: PhaseDose, color: string): WorkoutDay {
  return {
    slot: 'Day 3',
    type: 'Home',
    label: 'Lower B - Glutes & Quads',
    time: '45-50 min',
    color,
    solin: `Main lift ${p.main} sets. ${p.cue}`,
    exs: [
      ex(
        'Warm-up',
        p.warmup,
        'Bodyweight squats 15, banded lateral walks 10 each way, 5 reverse lunges per side.',
      ),
      ex(
        'Bulgarian split squat (2×15 lb)',
        `${p.main}×8-12 per side, 3s down`,
        'Back foot on the couch. Lean the torso slightly forward for more glute. Right leg first, match on the left.',
      ),
      ex(
        'Goblet squat, 2s pause at bottom',
        `${sets(3, p)}×12-15`,
        'Hold one DB at the chest. Sit between the heels, pause, drive up.',
      ),
      ex(
        'Sliding reverse lunge',
        `${sets(3, p)}×10 per side`,
        'Back foot on a towel (hard floor) or a paper plate (carpet). Slide it back into a deep lunge with the weight in the front heel, then pull it back in.',
      ),
      ex(
        'Lateral lunge',
        `${sets(3, p)}×10 per side`,
        'Step wide, sit back into the stepping hip, the other leg stays straight.',
      ),
      ex(
        'Banded lateral walks',
        `${sets(3, p)}×15 steps each way`,
        "Loop band above knees or at ankles. Stay low, toes forward, don't let the feet touch.",
      ),
    ],
    altLabel: 'Option B: Ballerina - Glutes, Quads & Balance (~30 min)',
    altType: 'Pilates',
    alts: BALLERINA_QUADS,
  }
}

function upperPush(p: PhaseDose, color: string): WorkoutDay {
  return {
    slot: 'Day 2',
    type: 'Home',
    label: 'Upper A - Push (chest, shoulders, triceps)',
    time: '40-45 min',
    color,
    solin: `Push-ups ${p.main} sets. ${p.cue} Progress push-ups by lowering the incline, then a 3s descent.`,
    exs: [
      ex(
        'Warm-up',
        p.warmup,
        'Arm circles 30s each way, band pull-aparts 2×15, 10 scap push-ups (arms straight, squeeze and spread the shoulder blades).',
      ),
      ex(
        'Push-ups',
        `${p.main}×AMRAP`,
        'Stop 1-2 reps before failure. Hands on the couch or counter if needed; lower the incline as you get stronger, then slow the way down to 3s.',
      ),
      ex(
        'DB floor press (2×15 lb)',
        `${sets(3, p)}×12-15, 3s down`,
        'On your back, knees bent, elbows at about 45°. Lower until the upper arms touch the floor, pause, press.',
      ),
      ex(
        'Seated DB shoulder press',
        `${sets(3, p)}×10-12`,
        'Ribs down, press overhead, control the way down.',
      ),
      ex(
        'One-arm DB row',
        `${sets(3, p)}×10-12 per side`,
        'Balances the pushing. Hand and knee on the couch; pull the elbow toward the hip, pause, lower slowly.',
      ),
      ex(
        'Lateral raises',
        `${sets(3, p)}×12-15`,
        'Lead with the elbows, stop at shoulder height, 2s down.',
      ),
      ex(
        'Overhead DB triceps extension',
        `${sets(3, p)}×12-15`,
        'One DB held with both hands behind the head. Elbows point forward and stay close; extend fully.',
      ),
      ex(
        'OR couch triceps dips',
        `${sets(3, p)}×10-15`,
        'Hands on the couch edge, knees bent. Lower until the elbows reach 90°, shoulders away from the ears.',
      ),
      ex(
        'Plank shoulder taps',
        `${sets(3, p)}×20 taps`,
        'High plank, feet wide. Tap the opposite shoulder without letting the hips rock.',
      ),
    ],
    altLabel: 'Option B: Ballerina - Arms, Shoulders & Core (~30 min)',
    altType: 'Pilates',
    alts: BALLERINA_ARMS,
  }
}

const BALLERINA_BACK: Exercise[] = [
  ex(
    'Opposite arm & leg lift (face down)',
    '3×20 (alternating)',
    'Lying face down, forehead hovering. Lift the right arm and left leg a few inches, reaching long rather than high, then switch. Hips stay heavy on the mat.',
  ),
  ex(
    'Reverse crunches, alternating legs + upper back',
    '3×20 (alternating)',
    'On your back, lower back pressed down. Curl the head and shoulders up as one knee draws in toward the chest, lower, switch legs.',
  ),
  ex(
    'First position to allongé arms (5 lb)',
    '3×20',
    'Stand tall, 5 lb DBs. Arms rounded in front at chest height (first position), then open them wide and long to the sides (allongé), squeezing the shoulder blades back and down.',
  ),
  ex(
    'Bent-over swan arms (5 lb)',
    '3×15',
    'Hinge forward with a flat back, arms hanging. Open the arms out to the sides like wings, squeeze the shoulder blades, lower slowly.',
  ),
  ex(
    'Second-position biceps curl (5 lb)',
    '3×15',
    'Arms out to the sides at shoulder height, palms up. Curl the DBs toward the shoulders and extend back out; elbows stay lifted.',
  ),
  ex(
    'Band face pulls (optional)',
    '2-3×15-20',
    'Long band anchored at face height (or a cable at the gym). Pull toward the eyes, elbows high, ending in a "double biceps" pose.',
  ),
]

function upperPull(p: PhaseDose, color: string): WorkoutDay {
  return {
    slot: 'Day 4',
    type: 'Home',
    label: 'Upper B - Pull (back, rear shoulders, biceps) + Core',
    time: '40-45 min',
    color,
    solin: `Main row ${p.main} sets. ${p.cue} A strong back is what makes the upper body look and feel toned.`,
    exs: [
      ex(
        'Warm-up',
        p.warmup,
        'Cat-cow 1 min, band pull-aparts 2×15, 10 slow DB rows per side with the lightest weight.',
      ),
      ex(
        'One-arm DB row, 2s pause',
        `${p.main}×10-12 per side`,
        'Hand and knee on the couch. Pull the elbow toward the hip, hold 2s at the top, 3s down.',
      ),
      ex(
        'Bent-over two-DB row',
        `${sets(3, p)}×12-15`,
        'Hinge to about 45°, back flat. Row both DBs to the lower ribs, squeeze the shoulder blades together.',
      ),
      ex(
        'DB pullover',
        `${sets(3, p)}×12`,
        'Lying on the floor or across the couch, one DB held over the chest with both hands. Lower it behind the head with slightly bent arms, pull back over the chest with the lats.',
      ),
      ex(
        'Band face pulls',
        `${sets(3, p)}×15-20`,
        'Long band anchored at face height (door hinge or a post). Pull toward the eyes, elbows high, ending in a "double biceps" pose.',
      ),
      ex(
        'OR bent-over DB reverse flys',
        `${sets(3, p)}×12-15, 1s squeeze`,
        'Light DBs, arms slightly bent. Lift out to the sides by squeezing the shoulder blades.',
      ),
      ex(
        'DB curls, 3s down',
        `${sets(3, p)}×10-12`,
        'Elbows pinned to the sides. Curl up, lower slowly. Alternate with a hammer grip each week.',
      ),
      ex(
        'Dead bug + side plank',
        `${sets(3, p)}×10 per side + ${sets(2, p)}×30s per side`,
        'Dead bug: lower back stays pressed to the floor. Side plank: hips high, knees down to make it easier.',
      ),
    ],
    altLabel: 'Option B: Ballerina - Back, Arms & Core (~30 min)',
    altType: 'Pilates',
    alts: BALLERINA_BACK,
  }
}

/** Day 5 Option B: full body (legs, glutes, push, shoulders, back, core) */
const PILATES_A: Exercise[] = [
  ex(
    'The Hundred',
    '100 pumps',
    'Head and shoulders up, arms pumping. Breathe in 5 pumps, out 5. Bend knees to tabletop if the lower back lifts.',
  ),
  ex(
    'Roll-up',
    '6 reps',
    'Lying long, arms overhead. Peel up one vertebra at a time to reach for the toes, roll back down the same way. Bend the knees to make it easier.',
  ),
  ex(
    'Pilates squat with heel lift',
    '2×12',
    'Feet hip-width, arms reaching forward. Sit back into a squat, stand and rise onto the toes, lower the heels slowly.',
  ),
  ex(
    'Single-leg bridge',
    '2×10 per side',
    'One foot flat, the other leg reaching to the ceiling. Lift the hips without letting them tilt.',
  ),
  ex(
    'Pilates push-up (walk-out)',
    '2×5',
    'Roll down to the floor, walk the hands out to a plank, do 1-3 push-ups (knees down is fine), walk back and roll up.',
  ),
  ex(
    'Side-lying leg series (loop band above knees)',
    '10 each move per side',
    'Leg lifts, clamshells, small circles. Hips stacked, waist lifted off the mat.',
  ),
  ex(
    'Standing arm series (light DBs)',
    '8 each move',
    'Hug-a-tree, overhead press, chest expansion (arms sweep back), one after another without resting.',
  ),
  ex(
    'Swimming',
    '3×20 counts',
    'Face down, arms and legs long and hovering. Flutter opposite arm and leg; breathe in for 5 counts, out for 5.',
  ),
  ex(
    'Teaser prep',
    '5 reps, 3s hold',
    'Bent knees, roll up to a V and hold. Roll down with control.',
  ),
  ex(
    'Spine stretch forward + saw',
    '5 each',
    'Seated, legs wide. Round forward over the legs, then twist and reach toward the opposite foot.',
  ),
]

function fullBody(p: PhaseDose, color: string): WorkoutDay {
  return {
    slot: 'Day 5',
    type: 'Home',
    label: 'Full Body - Strength Supersets',
    time: '40-45 min',
    color,
    solin:
      'Pairs of upper + lower moves back to back, 60-90s rest after each pair. More muscle worked in less time - the most efficient session for recomposition.',
    exs: [
      ex(
        'Warm-up',
        p.warmup,
        '5 inchworms (walk the hands out to a plank and back), 15 bodyweight squats, band pull-aparts 15.',
      ),
      ex(
        'A1 Goblet squat',
        `${sets(3, p)}×12`,
        'One DB at the chest. Sit between the heels, drive up. Go straight into A2.',
      ),
      ex('A2 Push-ups', `${sets(3, p)}×8-12`, 'Same incline as on Day 2, or one step easier.'),
      ex(
        'B1 DB Romanian deadlift (2×15 lb)',
        `${sets(3, p)}×12, 3s down`,
        'Soft knees, push the hips back until you feel the hamstrings, squeeze the glutes to stand.',
      ),
      ex(
        'B2 Bent-over two-DB row',
        `${sets(3, p)}×12`,
        'Stay hinged from B1 if your back is happy; otherwise stand up between the moves.',
      ),
      ex(
        'C1 Reverse lunge',
        `${sets(3, p)}×10 per side`,
        'DBs at your sides. Step back, front shin vertical, push through the front heel.',
      ),
      ex(
        'C2 Arnold press',
        `${sets(3, p)}×10`,
        'Start with palms facing you at chin height, rotate them forward as you press overhead.',
      ),
      ex(
        'Finisher: renegade rows',
        `${sets(2, p)}×6 per side`,
        'High plank on the DBs, feet wide. Row one DB without twisting the hips.',
      ),
    ],
    altLabel: 'Option B: Pilates A - Full Body (~40 min)',
    altType: 'Pilates',
    alts: PILATES_A,
  }
}

function conditioning(rounds: string, work: string, agility: string, color: string): WorkoutDay {
  return {
    slot: 'Day 6',
    type: 'Home',
    label: 'Conditioning + Core',
    time: '30-35 min',
    color,
    solin: `Circuit: the 5 moves from DB thruster to mountain climbers back to back, ${work}, 60s rest after each round, ${rounds} rounds. Then the agility moves (${agility}; skip them on rough days). Keeps the heart rate up for fat loss while the whole body keeps working.`,
    exs: [
      ex(
        'Warm-up',
        '5 min',
        'March or jog in place 2 min, 10 bodyweight squats, 5 inchworms, 10 arm circles each way.',
      ),
      ex(
        'DB thruster',
        `${rounds} rounds, ${work}`,
        'One DB in each hand at the shoulders. Squat, then drive up and press overhead in one move.',
      ),
      ex(
        'Renegade row',
        `${rounds} rounds, ${work}`,
        'High plank on the DBs, feet wide. Alternate rows without twisting the hips; knees down to make it easier.',
      ),
      ex(
        'Push-up to T rotation',
        `${rounds} rounds, ${work}`,
        'One push-up, then rotate into a side plank with the top arm to the ceiling; alternate sides. Hands on the couch to make it easier.',
      ),
      ex(
        'DB swing',
        `${rounds} rounds, ${work}`,
        'One DB held by the end with both hands. Hinge, swing it between the legs, snap the hips forward to float it to chest height. The power comes from the hips, not the arms.',
      ),
      ex(
        'Mountain climbers',
        `${rounds} rounds, ${work}`,
        'High plank, drive the knees toward the chest at a steady pace. Step them in slowly to make it easier.',
      ),
      ex(
        'Skater hops',
        agility,
        'Leap sideways onto one foot, the other leg sweeping behind, and stick the landing before hopping back. Step instead of hopping to make it easier.',
      ),
      ex(
        'Lateral shuffle + floor touch',
        agility,
        'Stay low, shuffle 5 steps one way and touch the floor, then 5 steps back. Feet never cross.',
      ),
      ex(
        'Single-leg hop and stick',
        agility,
        'Small hop forward on one foot, land softly and hold 2s, knee over toes. Alternate legs.',
      ),
      ex(
        'Squat jump',
        agility,
        'Squat, jump up, land quietly back into the squat. Swap for a fast bodyweight squat on rough days.',
      ),
      ex(
        'Banded hip thrust, 1.5 reps',
        '2×15',
        'Go halfway back down and up again before finishing each rep. Band above knees.',
      ),
      ex(
        'Hollow hold',
        '2×20-30s',
        'Lower back pressed to the floor, arms and legs reaching long. Bend the knees to make it easier.',
      ),
      ex(
        'Bird-dog',
        '2×8 per side, 2s hold',
        'All fours. Reach opposite arm and leg long, hold, return without shifting the hips.',
      ),
      ex(
        'Side plank',
        '2×20s per side',
        'Hips high, body in one line. Knees down to make it easier.',
      ),
    ],
    altLabel: 'Option B: Pilates B - Low-impact Cardio & Core (~30 min)',
    altType: 'Pilates',
    alts: PILATES_B,
  }
}

function buildWeek(
  week: number,
  label: string,
  color: string,
  note: string,
  nutr: string,
  p: PhaseDose,
  d6: { rounds: string; work: string; agility: string },
): WorkoutWeek {
  return {
    week,
    label,
    color,
    note,
    nutr,
    v: WORKOUT_PLAN_VERSION,
    days: [
      day1(p, color),
      upperPush(p, color),
      lowerQuads(p, color),
      upperPull(p, color),
      fullBody(p, color),
      conditioning(d6.rounds, d6.work, d6.agility, color),
    ],
  }
}

export const WORKOUT_PLAN: WorkoutWeek[] = [
  buildWeek(
    1,
    'Week 1 - Menstrual (about cycle days 1-5)',
    'var(--purple)',
    "Train as normal if you feel fine - movement tends to ease cramps. On rough days drop 1 set from each exercise and keep the weights the same, or pick the day's Option B instead (Ballerina or Pilates). A walk and a heat pack help too.",
    'Stick to ~1,380 kcal. Magnesium-rich foods (dark chocolate, walnuts, spinach) help this week. For iron, have heme iron (red meat, poultry, fish) with a vitamin C source, and keep tea and coffee away from meals.',
    { main: 4, acc: 0, cue: 'Normal sets; drop one per exercise on rough days.', warmup: '5 min' },
    { rounds: '4', work: '40s on / 20s off', agility: '2 rounds, 20s each move' },
  ),
  buildWeek(
    2,
    'Week 2 - Follicular (about cycle days 6-13)',
    'var(--green)',
    'The push week. Add 1 set to the first lift of each strength day (Days 1-4), aim for the top of every rep range, and try your hardest progressions: slower tempo, 1.5 reps, a lower push-up incline. Conditioning at full intensity.',
    "Hit ~1,380 kcal with protein at every meal. Don't undereat on the harder training days.",
    { main: 5, acc: 0, cue: 'Push: top of the rep range, hardest progression.', warmup: '5 min' },
    { rounds: '5', work: '40s on / 20s off', agility: '3 rounds, 20s each move' },
  ),
  buildWeek(
    3,
    'Week 3 - Ovulation to early luteal (about cycle days 14-21)',
    'var(--amber)',
    "Keep Week 2's weights, sets and reps - no new jumps in difficulty. Spend 2-3 extra minutes warming up and keep knees tracking over toes on lunges and squats.",
    'Energy needs rise slightly. Allow ~1,500 kcal on the lower-body days (Days 1 and 3) by adding a protein serving.',
    { main: 5, acc: 0, cue: 'Hold Week 2 loads; extra warm-up.', warmup: '8 min' },
    { rounds: '4', work: '40s on / 20s off', agility: '2 rounds, 20s each move' },
  ),
  buildWeek(
    4,
    'Week 4 - Late luteal (about cycle days 22-28)',
    'var(--coral)',
    'The maintain week. Same weights, 1 set fewer on everything - a built-in light week. Conditioning drops to 3 rounds of 30s on / 30s off, and Option B (Ballerina or Pilates) is a good pick on low-energy days. Hard cardio feels harder now because body temperature runs a bit higher.',
    'Hunger often rises: go up to ~1,500 kcal with an extra protein serving rather than fighting it. Drink more water. Scale weight often reads higher this week from water - not fat.',
    { main: 3, acc: -1, cue: 'Same weights, one set fewer.', warmup: '5 min' },
    { rounds: '3', work: '30s on / 30s off', agility: '2 rounds, 15s each move' },
  ),
]

// ── Male default full-body 3×/week template ──────────────────────
// Shown to guest (unauthenticated) users. Only Week 1 has pre-filled exercises.
export const MALE_DEFAULT_PLAN: WorkoutWeek[] = [
  {
    week: 1,
    label: 'Week 1 – Full Body Foundation',
    color: 'var(--teal)',
    note: 'Establish movement patterns. Focus on form over load. Aim for 7–8 RPE on the main lifts. Rest 90–120 sec between sets.',
    nutr: 'Set calories to your goal (deficit for fat loss, slight surplus for muscle gain). Target 0.8–1 g protein per lb bodyweight.',
    days: [
      {
        slot: 'Day A',
        type: 'Home',
        label: 'Full Body A – Squat & Push',
        time: '50–60 min',
        color: 'var(--teal)',
        solin:
          'Lead with a squat pattern and horizontal push — these two movements recruit the most muscle mass per set.',
        exs: [
          {
            t: 'Goblet Squat',
            d: '4×8',
            i: 'Hold one dumbbell at chest, feet shoulder-width, toes slightly out. Sit deep, drive knees out, stand tall. 3-sec descent, pause 1 sec at bottom.',
          },
          {
            t: 'Dumbbell Bench Press',
            d: '4×8-10',
            i: 'Lie on floor or bench. Lower until elbows graze the surface, press to full lockout. Full range of motion.',
          },
          {
            t: 'Bent-over Row',
            d: '4×10',
            i: 'Hinge 45°, grip DBs or barbell, pull elbows back and up. Squeeze shoulder blades together at top.',
          },
          {
            t: 'Romanian Deadlift',
            d: '3×10-12',
            i: 'Push hips back, maintain neutral spine, feel hamstring stretch, drive hips forward to stand. 3-sec eccentric.',
          },
          {
            t: 'Overhead Press',
            d: '3×8-10',
            i: 'Press DBs overhead from shoulder height. Control the descent. Keep ribs down, core braced throughout.',
          },
          {
            t: 'Plank',
            d: '3×30-45 sec',
            i: 'Forearms or straight-arm. Squeeze glutes and quads. Body forms a straight line — no hips sagging or rising.',
          },
        ],
      },
      {
        slot: 'Day B',
        type: 'Rest',
        label: 'Rest / Active Recovery',
        time: '20–30 min optional',
        color: 'var(--muted2)',
        solin:
          'Active recovery accelerates adaptation. A 20-min walk raises blood flow to muscles without adding training stress.',
        exs: [
          {
            t: 'Light walk',
            d: '20 min',
            i: 'Easy Zone 2 pace — you could hold a full conversation.',
          },
          {
            t: 'Mobility work',
            d: '10 min',
            i: 'Hip flexors, thoracic spine, shoulder circles. Hold each position 30–60 sec.',
          },
        ],
      },
      {
        slot: 'Day C',
        type: 'Home',
        label: 'Full Body B – Hinge & Pull',
        time: '50–60 min',
        color: 'var(--teal)',
        solin:
          'Lead with a hip hinge to train the posterior chain when CNS is fresh, then pair vertical pull with a press variation.',
        exs: [
          {
            t: 'Deadlift',
            d: '4×5-6',
            i: 'Conventional stance. Grip just outside legs, push the floor away, lock out hips fully at top. Neutral spine throughout.',
          },
          {
            t: 'Single-arm Dumbbell Row',
            d: '4×10 each',
            i: 'One hand on bench or chair. Pull elbow back and up, feel full lat engagement. Lower under control.',
          },
          {
            t: 'Push-up',
            d: '3×10-15',
            i: 'Full push-up if possible, hands on elevated surface to scale. 3-sec descent.',
          },
          {
            t: 'Goblet Squat',
            d: '3×12',
            i: 'Higher-rep second squat variation for muscle endurance and quad emphasis.',
          },
          {
            t: 'Lateral Raise',
            d: '3×12-15',
            i: 'Light DBs. Raise to shoulder height, thumb slightly down. 2-sec descent.',
          },
          {
            t: 'Dead Bug',
            d: '3×8 each side',
            i: 'On back, arms vertical. Lower opposite arm and leg to 2 inches from floor. Lower back stays imprinted the entire time.',
          },
        ],
      },
      {
        slot: 'Day D',
        type: 'Rest',
        label: 'Rest / Stretching',
        time: 'Optional',
        color: 'var(--muted2)',
        solin:
          'Muscle is built during recovery, not during sets. Protect 7–9 hours of sleep — it is the highest-leverage recovery tool.',
        exs: [
          {
            t: 'Full-body stretching',
            d: '15-20 min',
            i: 'Hip flexors, hamstrings, chest, lats. Hold each 30–60 sec. Focus on areas that feel tight.',
          },
          {
            t: 'Box breathing',
            d: '5 min',
            i: '4 sec in / 4 hold / 4 out / 4 hold. Lowers cortisol and accelerates nervous system recovery.',
          },
        ],
      },
    ],
  },
  {
    week: 2,
    label: 'Week 2 – Progressive Overload',
    color: 'var(--blue)',
    note: 'Add weight or 1–2 reps to the main lifts from Week 1. Keep form strict — no grinding reps.',
    nutr: 'Maintain protein intake. Adjust calories if energy or recovery feels off.',
    days: [
      {
        slot: 'Day A',
        type: 'Home',
        label: 'Full Body A',
        time: '50–60 min',
        color: 'var(--blue)',
        solin: 'Increase load by 2–5% from Week 1 Day A. Same movements, more weight.',
        exs: [],
      },
      {
        slot: 'Day B',
        type: 'Rest',
        label: 'Rest / Active Recovery',
        time: '20–30 min',
        color: 'var(--muted2)',
        solin: 'Same recovery protocol as Week 1.',
        exs: [],
      },
      {
        slot: 'Day C',
        type: 'Home',
        label: 'Full Body B',
        time: '50–60 min',
        color: 'var(--blue)',
        solin: 'Increase load by 2–5% from Week 1 Day C.',
        exs: [],
      },
      {
        slot: 'Day D',
        type: 'Rest',
        label: 'Rest / Stretching',
        time: 'Optional',
        color: 'var(--muted2)',
        solin: 'Prioritise sleep and recovery.',
        exs: [],
      },
    ],
  },
  {
    week: 3,
    label: 'Week 3 – Volume & Intensity',
    color: 'var(--amber)',
    note: 'Peak week. Push intensity. After this, take a full deload week (50% of normal load) before starting a new block.',
    nutr: 'Higher intensity may increase appetite. Stay on calorie target. Prioritise carbs around workouts this week.',
    days: [
      {
        slot: 'Day A',
        type: 'Home',
        label: 'Full Body A',
        time: '50–60 min',
        color: 'var(--amber)',
        solin: 'Peak effort — aim for RPE 9 on the main lifts. Same movements as Week 2.',
        exs: [],
      },
      {
        slot: 'Day B',
        type: 'Rest',
        label: 'Rest / Active Recovery',
        time: '20–30 min',
        color: 'var(--muted2)',
        solin: 'Recovery is programmed — it is not optional.',
        exs: [],
      },
      {
        slot: 'Day C',
        type: 'Home',
        label: 'Full Body B',
        time: '50–60 min',
        color: 'var(--amber)',
        solin: 'Peak effort on main lifts. Finish strong.',
        exs: [],
      },
      {
        slot: 'Day D',
        type: 'Rest',
        label: 'Rest / Stretching',
        time: 'Optional',
        color: 'var(--muted2)',
        solin: 'Deload next week, or continue if recovering well.',
        exs: [],
      },
    ],
  },
]

export const PLAN_NOTES: PlanNote[] = [
  {
    icon: '📊',
    title: 'Calorie & Nutrition',
    color: 'var(--amber)',
    text: 'Recipes tab targets ~1,380 kcal/day. On luteal phase days with higher hunger, increase to ~1,500 kcal by adding one extra protein serving. Never go below 1,200 kcal - this suppresses thyroid and slows metabolism.',
  },
  {
    icon: '💊',
    title: 'Supplement Timing',
    color: 'var(--green)',
    text: 'Creatine (3-5g/day): take consistently, even on rest days - particularly effective for women, improving muscle retention in a caloric deficit. Whey protein: hit 105-115g protein/day from food first. Fish oil (2g/day): reduces DOMS and supports hormonal health.',
  },
  {
    icon: '😴',
    title: 'Sleep & Chronotype',
    color: 'var(--purple)',
    text: 'Training at 4:30 PM leverages your physical performance peak as a late chronotype. 7.5-8 hours sleep is non-negotiable: sleep deprivation raises ghrelin by 24% and reduces leptin by 18%, directly undermining your deficit.',
  },
  {
    icon: '📏',
    title: 'Measuring Progress',
    color: 'var(--teal)',
    text: 'Weight fluctuates 1-2 kg across your cycle. Track: waist + hip measurements every 2 weeks, progress photos monthly in same lighting, strength benchmarks, energy quality. Scale in Week 4 (late luteal) often reads heavier from water retention - not fat gain.',
  },
  {
    icon: '🎯',
    title: 'Realistic Timeline',
    color: 'var(--coral)',
    text: 'At 0.4-0.5 kg/week fat loss: from 35% body fat, reaching ~28-30% takes approximately 12-16 weeks of consistent execution. Lean mass will be more visible, glutes will have grown, and energy should improve significantly.',
  },
  {
    icon: '🔬',
    title: 'Why the plan barely changes by phase',
    color: 'var(--purple)',
    text: 'Current reviews (Colenso-Semple 2023, McNulty 2020) find no reliable effect of cycle phase on strength or muscle growth - consistent training all month wins. What is supported: exercise eases period pain, body temperature runs higher in the luteal phase so hard cardio feels tougher, and hunger often rises before your period. So the structure stays the same and only sets, conditioning and swaps change. On hormonal birth control, follow Week 2 settings and adjust by how you feel.',
  },
]
