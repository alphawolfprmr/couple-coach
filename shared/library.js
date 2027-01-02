import { dislikes, flags } from './limits.js';
// The exercise library. Every plan, whoever writes it, is built from these ids,
// so every move always has its own cue, animation and sensible swaps.
// g = movement group, e = equipment needed (any one of), a = animation, m = how it's measured
// lv = 1 gentle … 3 demanding, d = default dose [sets, reps | seconds] or [minutes]
const X = (id, n, g, a, lv, m, d, e, cue, feel, watch, side) => ({ id, n, g, a, lv, m, d, e: e || [], cue, feel, watch, side: !!side });

export const LIBRARY = [
  // Squat
  X('sit_to_stand', 'Sit-to-Stand', 'squat', 'sit', 1, 'reps', [3, 10], [], ['Sit near the front of a sturdy chair, feet flat and about hip-width apart.', 'Lean forward a little and press through your whole foot to stand.', 'Lower back down slowly, like you’re not sure the chair is there.'], 'Thighs and glutes', 'If it’s tough, push off your thighs with your hands.'),
  X('bodyweight_squat', 'Bodyweight Squat', 'squat', 'squat', 1, 'reps', [3, 10], [], ['Stand with feet shoulder-width apart, toes turned out slightly.', 'Sit your hips back and down as if reaching for a chair.', 'Press evenly through your feet to stand tall.'], 'Thighs and glutes', 'Only go as low as feels comfortable. Depth comes with time.'),
  X('goblet_squat', 'Goblet Squat', 'squat', 'goblet', 2, 'reps', [3, 10], ['dumbbells', 'kettlebell'], ['Hold one dumbbell upright against your chest.', 'Sit down between your knees, keeping your chest lifted.', 'Drive the floor away to stand.'], 'Thighs, glutes and core', 'Keep the weight touching your chest the whole way.'),
  X('back_squat', 'Barbell Back Squat', 'squat', 'backsquat', 3, 'reps', [4, 6], ['barbell'], ['Rest the bar across your upper back and take a big breath into your belly.', 'Sit down between your hips with your whole foot planted.', 'Drive up, keeping hips and chest rising together.'], 'Thighs, glutes and core', 'Set the safety pins just below your lowest point.'),
  X('leg_press', 'Leg Press', 'squat', 'legpress', 2, 'reps', [3, 10], ['gym'], ['Sit back with your feet hip-width apart on the plate.', 'Lower slowly until your knees are bent comfortably.', 'Press through your whole foot, stopping just before your knees lock.'], 'Thighs and glutes', 'Keep your lower back flat against the pad.'),
  // Lunge
  X('split_squat', 'Split Squat', 'lunge', 'split', 2, 'reps', [3, 8], [], ['Take a long step and stay there, back heel lifted.', 'Lower straight down until your back knee is close to the floor.', 'Press through your front foot to rise.'], 'Front thigh and glutes', 'Hold a wall or chair for balance whenever you like.', 1),
  X('reverse_lunge', 'Reverse Lunge', 'lunge', 'lunge', 2, 'reps', [3, 8], [], ['Stand tall, then step one foot straight back.', 'Lower until both knees are bent comfortably.', 'Push through your front foot to step back in.'], 'Glutes and thighs', 'Stepping back is kinder to your knees than stepping forward.', 1),
  X('step_up', 'Step-Up', 'lunge', 'stepup', 1, 'reps', [3, 8], [], ['Put one whole foot on a low, steady step.', 'Lean in slightly and stand up on that leg.', 'Lower yourself slowly. No dropping.'], 'Glutes and thighs', 'A bottom stair with a handrail is perfect.', 1),
  X('dumbbell_lunge', 'Dumbbell Reverse Lunge', 'lunge', 'dblunge', 3, 'reps', [3, 8], ['dumbbells'], ['Hold a dumbbell in each hand by your sides.', 'Step back and lower with control.', 'Drive through the front foot to stand.'], 'Glutes and thighs', 'Keep your shoulders relaxed, away from your ears.', 1),
  // Hinge
  X('good_morning', 'Bodyweight Good Morning', 'hinge', 'goodmorning', 1, 'reps', [3, 12], [], ['Stand with soft knees and your hands crossed on your chest.', 'Push your hips straight back, like closing a car door behind you.', 'Squeeze your glutes to stand tall.'], 'Backs of the thighs', 'Keep your back long and flat. The movement is at the hips.'),
  X('romanian_deadlift', 'Romanian Deadlift', 'hinge', 'rdl', 2, 'reps', [3, 10], ['dumbbells'], ['Stand tall with the weights close to your thighs, knees soft.', 'Push your hips straight back, sliding the weights down your legs with a flat back.', 'When you feel a stretch in your hamstrings, drive your hips forward to stand.'], 'Hamstrings and glutes', 'This is a hip hinge, not a squat. Your knees barely bend.'),
  X('barbell_deadlift', 'Barbell Deadlift', 'hinge', 'deadlift', 3, 'reps', [3, 5], ['barbell'], ['Stand with the bar over the middle of your feet and grip it just outside your legs.', 'Pull the slack out, chest up, back flat.', 'Push the floor away and stand tall with the bar close.'], 'Hamstrings, glutes and back', 'If your back starts to round, the set is over.'),
  X('kettlebell_deadlift', 'Kettlebell Deadlift', 'hinge', 'kbdeadlift', 2, 'reps', [3, 10], ['kettlebell', 'gym'], ['Stand with the kettlebell between your feet.', 'Push your hips back, bend your knees a little and grip the handle.', 'Push the floor away and stand tall.'], 'Hamstrings and glutes', 'Imagine squeezing oranges in your armpits. It keeps your back flat.'),
  X('kettlebell_swing', 'Kettlebell Swing', 'hinge', 'swing', 3, 'reps', [4, 12], ['kettlebell', 'gym'], ['Hinge and hike the bell back between your legs.', 'Snap your hips forward so the bell floats to chest height.', 'Let it fall, and hinge again to catch it.'], 'Glutes, hamstrings and heart', 'Your hips do the lifting. Your arms are just ropes.'),
  // Glutes
  X('glute_bridge', 'Glute Bridge', 'glutes', 'bridge', 1, 'reps', [3, 12], [], ['Lie on your back, knees bent, feet flat and close to your hips.', 'Press through your heels to lift your hips.', 'Pause and squeeze at the top, then lower slowly.'], 'Glutes', 'Stop when your body makes a straight line. No need to arch.'),
  X('glute_bridge_hold', 'Glute Bridge Hold', 'glutes', 'bridgehold', 1, 'hold', [3, 20], [], ['Lift into a bridge with your knees bent and feet flat.', 'Squeeze your glutes and breathe normally.', 'Lower with control when time is up.'], 'Glutes', 'If your hamstrings cramp, bring your feet a little closer.'),
  // Horizontal push
  X('wall_pushup', 'Wall Push-Up', 'push', 'wallpush', 1, 'reps', [3, 10], [], ['Stand an arm’s length from a wall, hands at chest height.', 'Bend your elbows and bring your chest toward the wall.', 'Press away smoothly.'], 'Chest and arms', 'Stand further back to make it harder, closer to make it easier.'),
  X('incline_pushup', 'Incline Push-Up', 'push', 'incpush', 1, 'reps', [3, 8], [], ['Put your hands on a sturdy counter or bench.', 'Keep one straight line from head to heels.', 'Lower your chest to the edge, then press up.'], 'Chest, arms and core', 'The higher the surface, the easier it is.'),
  X('knee_pushup', 'Knee Push-Up', 'push', 'kneepush', 2, 'reps', [3, 8], [], ['Kneel with your hands just wider than your shoulders.', 'Keep a straight line from head to knees.', 'Lower with control, then press the floor away.'], 'Chest, arms and core', 'Put a folded towel under your knees.'),
  X('pushup', 'Push-Up', 'push', 'push', 3, 'reps', [3, 8], [], ['Hands just outside your shoulders, body in one long line.', 'Lower with elbows at about 45 degrees from your sides.', 'Press the floor away without letting your hips sag.'], 'Chest, arms and core', 'Do as many as look good, then finish from your knees.'),
  X('floor_press', 'Dumbbell Floor Press', 'push', 'floorpress', 2, 'reps', [3, 10], ['dumbbells'], ['Lie on your back with knees bent and a dumbbell in each hand.', 'Press the weights up over your chest.', 'Lower until your upper arms rest gently on the floor.'], 'Chest and triceps', 'Keep your wrists stacked over your elbows.'),
  X('bench_press', 'Dumbbell Bench Press', 'push', 'bench', 3, 'reps', [4, 8], ['bench+dumbbells'], ['Lie on the bench with your feet planted.', 'Press the weights up over your chest.', 'Lower slowly until you feel a light stretch.'], 'Chest and triceps', 'Pull your shoulder blades back and down into the bench.'),
  X('barbell_bench', 'Barbell Bench Press', 'push', 'barbench', 3, 'reps', [4, 6], ['bench+barbell'], ['Grip the bar a little wider than your shoulders, feet planted.', 'Lower it with control to your mid-chest.', 'Press up and slightly back.'], 'Chest and triceps', 'Use safety arms or a spotter whenever the weight is new.'),
  // Vertical push
  X('shoulder_press', 'Dumbbell Overhead Press', 'press', 'press', 2, 'reps', [3, 10], ['dumbbells'], ['Stand tall with the weights at your shoulders.', 'Press straight up until your arms are long.', 'Lower with control back to your shoulders.'], 'Shoulders and triceps', 'Squeeze your glutes so your lower back doesn’t arch.'),
  X('band_press', 'Band Overhead Press', 'press', 'bandpress', 1, 'reps', [3, 10], ['bands'], ['Stand on the band and bring your hands to your shoulders.', 'Press up until your arms are long.', 'Lower slowly. Don’t let the band snap you down.'], 'Shoulders and triceps', 'Step a narrower stance on the band to make it easier.'),
  X('arm_raise', 'Front Arm Raise', 'press', 'armraise', 1, 'reps', [2, 12], [], ['Stand tall with your arms by your sides.', 'Lift both arms forward to shoulder height or higher.', 'Lower them slowly.'], 'Shoulders', 'Holding two water bottles is a great next step.'),
  X('lateral_raise', 'Lateral Raise', 'press', 'lateral', 2, 'reps', [3, 12], ['dumbbells', 'gym'], ['Stand tall with a light dumbbell in each hand.', 'Lift your arms out to the sides, up to shoulder height.', 'Lower slowly.'], 'Sides of the shoulders', 'Go lighter than you think. This one bites.'),
  // Pull
  X('band_row', 'Seated Band Row', 'pull', 'seatedrow', 1, 'reps', [3, 12], ['bands'], ['Sit tall with your legs long and the band around your feet.', 'Pull your elbows back along your ribs.', 'Squeeze your shoulder blades, then release slowly.'], 'Upper back', 'Keep your shoulders away from your ears.'),
  X('band_pull_apart', 'Band Pull-Apart', 'pull', 'pullapart', 1, 'reps', [3, 12], ['bands'], ['Hold the band in front of you with long arms.', 'Pull your hands apart until the band meets your chest.', 'Return slowly.'], 'Upper back and rear shoulders', 'Lovely after a day at a desk.'),
  X('dumbbell_row', 'Single-Arm Row', 'pull', 'row', 2, 'reps', [3, 10], ['dumbbells'], ['Rest one hand on a bench or chair, back flat.', 'Pull the weight toward your hip, elbow close to your ribs.', 'Lower it all the way down.'], 'Upper back and biceps', 'Think “elbow to back pocket”.', 1),
  X('lat_pulldown', 'Lat Pulldown', 'pull', 'pulldown', 2, 'reps', [3, 10], ['gym'], ['Sit tall and grip the bar a little wider than your shoulders.', 'Pull your elbows down toward your ribs.', 'Let the bar rise slowly until your arms are long.'], 'Sides of the back', 'Bring the bar to your collarbone, never behind your neck.'),
  X('pull_up', 'Pull-Up', 'pull', 'pullup', 3, 'reps', [4, 6], ['pullupbar'], ['Hang with long arms and your ribs tucked down.', 'Drive your elbows toward your back pockets.', 'Lower all the way with control.'], 'Back and biceps', 'Use a band or an assisted machine as much as you need.'),
  X('floor_w', 'Reverse Snow Angel', 'pull', 'snowangel', 1, 'reps', [2, 10], [], ['Lie face down with your arms by your sides.', 'Lift your hands and sweep them wide, up toward your ears.', 'Sweep them back to your sides.'], 'Upper back and rear shoulders', 'Rest your forehead on a towel so your neck stays easy.'),
  X('barbell_row', 'Barbell Row', 'pull', 'barrow', 3, 'reps', [4, 8], ['barbell', 'gym'], ['Hinge forward with a flat back, bar hanging at arm’s length.', 'Pull it to your lower ribs.', 'Lower it under control.'], 'Upper back and biceps', 'If you have to jerk it up, take some weight off.'),
  // Core
  X('dead_bug', 'Dead Bug', 'core', 'deadbug', 1, 'reps', [2, 8], [], ['Lie on your back, arms up, knees stacked over your hips.', 'Slowly lower one arm and the opposite leg.', 'Return and switch sides.'], 'Deep core', 'Keep your lower back gently pressed to the floor.', 1),
  X('bird_dog', 'Bird Dog', 'core', 'birddog', 1, 'reps', [2, 8], [], ['Start on your hands and knees.', 'Reach one arm forward and the opposite leg back.', 'Pause, return, and switch.'], 'Core and lower back', 'Imagine a glass of water balanced on your back.', 1),
  X('incline_plank', 'Incline Plank', 'core', 'incplank', 1, 'hold', [3, 20], [], ['Rest your forearms on a counter, sofa or bench.', 'Step back into one long line.', 'Breathe steadily and hold.'], 'Core', 'Shorter holds with good breathing beat long shaky ones.'),
  X('plank', 'Plank', 'core', 'plank', 2, 'hold', [3, 30], [], ['Forearms down, elbows under your shoulders.', 'Lift into one long line and squeeze your glutes.', 'Breathe steadily and hold.'], 'Core', 'If your lower back feels it, drop to your knees.'),
  X('side_plank', 'Side Plank', 'core', 'sideplank', 3, 'hold', [2, 20], [], ['Lie on your side with your elbow under your shoulder.', 'Lift your hips into a straight line.', 'Hold, breathing normally, then switch.'], 'Sides of the core', 'Bend your knees for an easier version.', 1),
  // Arms and calves
  X('biceps_curl', 'Biceps Curl', 'arms', 'curl', 1, 'reps', [3, 12], ['dumbbells', 'bands'], ['Stand tall with your elbows by your ribs.', 'Curl your hands up toward your shoulders.', 'Lower slowly. That half counts too.'], 'Front of the upper arms', 'If you have to swing, go a little lighter.'),
  X('triceps_extension', 'Overhead Triceps Extension', 'arms', 'triceps', 2, 'reps', [3, 10], ['dumbbells'], ['Hold one dumbbell overhead with both hands.', 'Bend your elbows to lower it behind your head.', 'Press back up to long arms.'], 'Backs of the upper arms', 'Keep your elbows pointing forward.'),
  X('calf_raise', 'Calf Raise', 'calves', 'calf', 1, 'reps', [2, 15], [], ['Stand near a wall for balance.', 'Rise up onto the balls of your feet.', 'Pause, then lower slowly.'], 'Calves', 'Slow on the way down is what makes this work.'),
  // Cardio
  X('march', 'March in Place', 'warmup', 'march', 1, 'time', [3], [], ['Stand tall and march gently on the spot.', 'Swing your arms and let your shoulders loosen.', 'Pick up the pace a little as you warm up.'], 'Whole body, waking up', 'This is a warm-up. It should feel easy.'),
  X('step_jack', 'Step Jacks', 'warmup', 'jack', 1, 'time', [3], [], ['Step one foot out to the side as your arms sweep up.', 'Step back in as they come down.', 'Alternate sides in an easy rhythm.'], 'Whole body', 'No jumping needed.'),
  X('easy_walk', 'Easy Walk', 'walk', 'walk', 1, 'time', [20], [], ['Walk at a pace where chatting is easy.', 'Relax your shoulders and let your arms swing.', 'Outside, inside or on a treadmill all count.'], 'Heart and legs, gently', 'Podcast, phone call or company makes this better.'),
  X('brisk_walk', 'Brisk Walk', 'walk', 'brisk', 1, 'time', [20], [], ['Walk like you’re slightly late.', 'Push off through your toes and swing your arms.', 'You can talk, but singing would be hard.'], 'Heart and legs', 'Hills are a free upgrade.'),
  X('bike', 'Easy Cycling', 'walk', 'bike', 1, 'time', [20], ['bike'], ['Set the seat so your knee stays slightly bent at the bottom.', 'Spin smoothly at a pace you can chat at.', 'Relax your grip and shoulders.'], 'Heart and thighs', 'Light resistance and quick feet is easiest on the knees.'),
  X('treadmill_walk', 'Treadmill Walk', 'walk', 'treadwalk', 1, 'time', [20], ['treadmill', 'gym'], ['Start flat at a comfortable pace, about 2.5 to 3 mph.', 'After a few minutes, raise the incline to 2 or 3 percent.', 'Finish with two easy minutes flat.'], 'Heart, glutes and calves', 'Rest your hands lightly if you need to, but try not to lean on the rails.'),
  X('elliptical', 'Elliptical', 'walk', 'elliptical', 1, 'time', [20], ['elliptical', 'gym'], ['Stand tall and start with light resistance.', 'Push and pull the handles as your feet glide.', 'Settle at a pace where you could chat.'], 'Whole body, easy on the joints', 'Keep your heels down to feel it in your glutes.'),
  X('rowing_machine', 'Rowing Machine', 'walk', 'rower', 2, 'time', [12], ['rower', 'gym'], ['Push with your legs first.', 'Then lean back slightly and pull the handle to your ribs.', 'Reverse it: arms, body, legs.'], 'Legs, back and heart', 'Slow and strong beats fast and frantic.'),
  X('treadmill_run', 'Treadmill Run / Walk', 'run', 'treadrun', 1, 'time', [20], ['treadmill', 'gym'], ['Walk for 5 minutes to warm up.', 'Jog for 1 minute, then walk for 2. Repeat.', 'Walk the last few minutes to cool down.'], 'Heart and legs', 'A 1 percent incline feels closest to running outside.'),
  X('run_walk', 'Run / Walk', 'run', 'run', 1, 'time', [20], [], ['Jog for 1 minute, then walk for 2. Repeat.', 'Jog slower than you think you should.', 'Walk before you feel you have to.'], 'Heart and legs', 'Every walk break is part of the plan.'),
  X('easy_run', 'Easy Run', 'run', 'run', 2, 'time', [30], [], ['Run tall with relaxed shoulders and quiet feet.', 'Keep it conversational the whole way.', 'If you can’t talk, slow down.'], 'Heart and legs', 'Easy days truly easy is what makes hard days work.'),
  X('tempo_run', 'Tempo Run', 'run', 'fastrun', 3, 'time', [25], [], ['Warm up with 8 to 10 minutes easy.', 'Settle into “comfortably hard”: a few words at a time.', 'Finish with 5 minutes easy.'], 'Heart, lungs and legs', 'You should finish feeling you could have done one more mile.'),
  X('intervals', 'Running Intervals', 'run', 'fastrun', 3, 'time', [35], [], ['Warm up with 10 minutes easy.', 'Run 5 × 3 minutes strong, with 2 minutes easy between.', 'Cool down with 5 to 10 minutes easy.'], 'Heart, lungs and legs', 'Aim for the last one to look like the first one.'),
  X('long_run', 'Long Easy Run', 'run', 'run', 3, 'time', [60], [], ['Start slower than feels natural.', 'Keep it conversational from start to finish.', 'Take water and walk when you need to.'], 'Heart and endurance', 'Time on your feet matters here. Pace doesn’t.'),
  // Mobility
  X('cat_cow', 'Cat-Cow', 'mobility', 'catcow', 1, 'time', [2], [], ['Start on your hands and knees.', 'Breathe in and let your belly drop as you look up.', 'Breathe out and round your back to the ceiling.'], 'Whole spine', 'Move with your breath, not a count.'),
  X('childs_pose', 'Child’s Pose', 'mobility', 'child', 1, 'time', [2], [], ['Kneel and sit your hips back toward your heels.', 'Reach your arms long in front.', 'Let your forehead rest and breathe slowly.'], 'Back and hips', 'A pillow under your chest is very welcome.'),
  X('hip_flexor_stretch', 'Hip Flexor Stretch', 'mobility', 'hipflexor', 1, 'time', [2], [], ['Kneel on one knee with the other foot in front.', 'Tuck your hips under and shift gently forward.', 'Breathe for a minute, then switch sides.'], 'Front of the hip', 'Made for people who sit a lot.'),
  X('hamstring_stretch', 'Seated Hamstring Stretch', 'mobility', 'hamstring', 1, 'time', [2], [], ['Sit tall with your legs long.', 'Hinge forward from your hips with a long back.', 'Stop at a gentle stretch and breathe.'], 'Backs of the legs', 'Bend your knees as much as you like.'),
  X('full_stretch', 'Easy Stretching', 'mobility', 'stretch', 1, 'time', [5], [], ['Reach tall, then fold forward with soft knees.', 'Roll up slowly and open your chest.', 'Spend longer wherever feels tight.'], 'Whole body', 'Gentle tension is good. Sharp pain means ease off.'),
];

export const BY_ID = Object.fromEntries(LIBRARY.map((x) => [x.id, x]));
export const GROUP_LABEL = { squat: 'Squats', lunge: 'Lunges & steps', hinge: 'Hip hinges', glutes: 'Glutes', push: 'Push', press: 'Overhead', pull: 'Pull', core: 'Core', arms: 'Arms', calves: 'Calves', warmup: 'Warm-up', walk: 'Walk & ride', run: 'Run', mobility: 'Stretch & mobility' };

export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join('');

const has = (x, equipment = []) => !x.e.length || (equipment || []).includes('gym') || x.e.some((e) => e.split('+').every((k) => (equipment || []).includes(k)));
export const canDo = (id, equipment) => BY_ID[id] && has(BY_ID[id], equipment);

export function make(id, over = {}) {
  const x = BY_ID[id];
  const o = { id: uid(), lib: id, name: x.n };
  if (x.m === 'time') o.mins = x.d[0];
  else { o.sets = x.d[0]; o[x.m === 'hold' ? 'secs' : 'reps'] = x.d[1]; if (x.side) o.side = true; }
  return { ...o, ...over };
}

// A fair guess at how long a distance takes, for planning the day.
export const estMiles = (ex) => Math.max(1, Math.round(ex.mi * (BY_ID[ex.lib]?.g === 'run' ? (ex.lib === 'run_walk' ? 13 : 10) : /bike/.test(ex.lib) || /bike|ride|cycl/i.test(ex.name || '') ? 5 : /run|jog/i.test(ex.name || '') ? 10 : 18)));
export const canGoFar = (ex) => !!ex.mins && (BY_ID[ex.lib]?.g === 'run' || ['easy_walk', 'brisk_walk', 'treadmill_walk', 'bike'].includes(ex.lib) || /\b(run|walk|jog|hike|ride|bike|swim|ruck)/i.test(ex.name || ''));

// How this person likes to see their runs. Set on the phone only; with nothing chosen, a run shows the way it was written.
let units = { runs: null, pace: 10 }; export const setUnits = (u) => { units = { ...units, ...u }; };
export const farOf = (ex) => (units.runs === 'min' ? 0 : ex.mi || (units.runs === 'mi' && ex.mins && BY_ID[ex.lib]?.g === 'run' ? Math.max(0.5, Math.round((ex.mins / (ex.lib === 'run_walk' || ex.lib === 'treadmill_run' ? 13 : units.pace)) * 2) / 2) : 0));
export const dayFar = (day) => (day?.rest ? 0 : Math.round((day?.ex || []).reduce((s, e) => s + farOf(e), 0) * 10) / 10);
export function detail(ex) {
  const far = farOf(ex); if (far) return `${ex.mi ? '' : 'about '}${far} ${far === 1 ? 'mile' : 'miles'}${ex.pace ? ` at ${ex.pace}` : ''}`;
  if (ex.mins) return `${ex.mins} min${ex.mi && ex.pace ? ` at ${ex.pace}` : ''}`;
  const each = ex.side ? ' each side' : '';
  if (ex.secs) return `${ex.sets} × ${ex.secs} sec${each}`;
  return `${ex.sets} × ${ex.reps}${each}`;
}

export const said = (ex) => (ex.mins ? detail(ex) : `${ex.sets} ${ex.sets === 1 ? 'set' : 'sets'} of ${ex.secs ? `${ex.secs} seconds` : ex.reps}${ex.side ? ' each side' : ''}`); // "2 sets of 10", for people who don't read gym
export function estMinutes(ex) {
  if (ex.mins) return ex.mins;
  const work = (ex.secs || ex.reps * 3.5) * (ex.side ? 2 : 1);
  return (ex.sets * (work + 35)) / 60;
}
export const dayMinutes = (day) => Math.max(1, Math.round((day?.ex || []).reduce((s, e) => s + estMinutes(e), 0)));

// Things to steer around, read from what the person typed.
export function avoidGroups(limits = '') {
  const s = new Set(); if (!limits) return s; const f = flags(limits), t = f.t; const add = (...v) => v.forEach((x) => s.add(x));
  if (/knee/.test(t)) add('lunge', 'leg_press', 'back_squat', 'goblet_squat', 'bodyweight_squat', 'run', 'intervals');
  if (/\bback\b|spine|\bdisc\b|sciatic|scoliosis/.test(t)) add('hinge', 'back_squat', 'barbell_row', 'rowing_machine', 'triceps_extension', 'floor_w');
  if (/shoulder|rotator/.test(t)) add('press', 'pull_up', 'lat_pulldown', 'triceps_extension', 'bench_press', 'barbell_bench', 'floor_press', 'pushup', 'knee_pushup', 'side_plank', 'floor_w'); // what's left for pushing is a wall or a counter
  if (/wrist|carpal/.test(t)) add('push', 'bird_dog', 'cat_cow');
  if (/\bhips?\b/.test(t)) add('lunge', 'kettlebell_swing', 'barbell_deadlift', 'hip_flexor_stretch', 'run');
  if (/elbow/.test(t)) add('arms', 'press', 'pushup', 'knee_pushup', 'pull_up');
  if (/neck/.test(t)) add('press', 'floor_w', 'back_squat', 'pull_up');
  if (/ankle|foot|feet|plantar|achilles/.test(t)) add('run', 'calves', 'step_jack', 'lunge');
  if (f.pregnant) add('glutes', 'floor_press', 'bench_press', 'dead_bug', 'plank', 'side_plank', 'pushup', 'knee_pushup', 'floor_w', 'barbell_deadlift', 'barbell_bench', 'kettlebell_swing', 'barbell_row', 'leg_press', 'back_squat', 'run', 'pull_up');
  else if (f.birth) add('plank', 'side_plank', 'pushup', 'run', 'back_squat', 'barbell_deadlift', 'kettlebell_swing', 'barbell_row', 'pull_up');
  if (f.heart || f.pressure || f.chest) add('intervals', 'tempo_run', 'plank', 'side_plank', 'incline_plank', 'glute_bridge_hold', 'back_squat', 'barbell_deadlift', 'barbell_bench', 'barbell_row', 'kettlebell_swing');
  if (f.chest) add('run'); for (const m of dislikes(limits)) add(...m[1]);
  return s;
}
const SAY = [['goblet_squat', 'squats'], ['squat', 'squats'], ['lunge', 'lunges'], ['run', 'running'], ['hinge', 'deadlifts'], ['press', 'overhead presses'], ['push', 'push-ups'], ['pushup', 'full push-ups'], ['plank', 'planks'], ['intervals', 'hard intervals'], ['calves', 'calf raises'], ['arms', 'arm curls'], ['pull_up', 'pull-ups'], ['barbell_deadlift', 'heavy barbell lifts']];
export const leftOut = (limits) => { const av = avoidGroups(limits); const l = [...new Set(SAY.filter(([k]) => av.has(k)).map(([, v]) => v))].filter((v, _, a) => !(v === 'full push-ups' && a.includes('push-ups'))).slice(0, 5); return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || ''; };
const blocked = (x, avoid) => avoid.has(x.id) || avoid.has(x.g);

export function alternatives(ex, me = {}) {
  const cur = BY_ID[ex.lib] || matchByName(ex.name);
  const avoid = avoidGroups(me.limits);
  const related = { squat: ['lunge', 'glutes'], lunge: ['squat', 'glutes'], hinge: ['glutes'], glutes: ['hinge'], press: ['push'], push: ['press'], arms: ['pull'], calves: ['squat'], warmup: ['walk'], run: ['walk'], walk: ['warmup'], pull: ['arms'] };
  const ok = (x) => x.id !== cur.id && has(x, me.equipment) && !blocked(x, avoid);
  const near = (a, b) => Math.abs(a.lv - cur.lv) - Math.abs(b.lv - cur.lv);
  const easy = blocked(cur, avoid) ? (a, b) => a.lv - b.lv : near; // standing in for a move that hurts: the gentlest one first, not the most similar
  const same = LIBRARY.filter((x) => x.g === cur.g && ok(x)).sort(easy);
  const more = LIBRARY.filter((x) => (related[cur.g] || []).includes(x.g) && ok(x)).sort(easy);
  return [...same, ...more].slice(0, 5);
}
export function stepLevel(ex, me, dir) {
  const cur = BY_ID[ex.lib] || matchByName(ex.name);
  const same = LIBRARY.filter((x) => x.g === cur.g && x.m === cur.m && has(x, me.equipment) && !blocked(x, avoidGroups(me.limits)));
  const list = same.filter((x) => (dir < 0 ? x.lv < cur.lv : x.lv > cur.lv)).sort((a, b) => (b.lv - a.lv) * -dir);
  return list[0] || null;
}
// Swap keeps the effort similar: same sets or the same number of minutes where that makes sense.
export function swapTo(ex, id) {
  const n = make(id, { id: ex.id });
  if (n.mins && ex.mins) n.mins = ex.mins;
  if (n.sets && ex.sets) n.sets = ex.sets;
  return n;
}

// For exercises someone types in themselves.
export function matchByName(name = '') {
  const n = name.toLowerCase().replace(/[-–]/g, ' ');
  const exact = LIBRARY.find((x) => x.n.toLowerCase().replace(/[-–]/g, ' ') === n);
  if (exact) return exact;
  if (/\b(clean|snatch|get ?ups?|windmill|halo|thruster|carry|carries|farmers?)\b/.test(n)) return CUSTOM(name); // nothing here looks like these, so no misleading demo
  const rules = [
    [/kettlebell.*(squat)/, 'goblet_squat'], [/kettlebell.*row/, 'dumbbell_row'], [/kettlebell.*press/, 'shoulder_press'],
    [/romanian|rdl/, 'romanian_deadlift'], [/deadlift/, 'barbell_deadlift'], [/good morning/, 'good_morning'], [/bridge|hip thrust/, 'glute_bridge'],
    [/split squat|bulgarian/, 'split_squat'], [/lunge/, 'reverse_lunge'], [/step up/, 'step_up'], [/sit to stand|chair/, 'sit_to_stand'], [/goblet/, 'goblet_squat'], [/leg press/, 'leg_press'], [/back squat|barbell squat/, 'back_squat'], [/squat/, 'bodyweight_squat'],
    [/wall push/, 'wall_pushup'], [/incline push/, 'incline_pushup'], [/knee push/, 'knee_pushup'], [/push ?up|press up/, 'pushup'], [/barbell bench/, 'barbell_bench'], [/bench/, 'bench_press'], [/floor press|chest press/, 'floor_press'], [/lateral raise|side raise/, 'lateral_raise'], [/swing/, 'kettlebell_swing'], [/kettlebell/, 'kettlebell_deadlift'], [/barbell row|bent over row/, 'barbell_row'], [/rowing|\berg\b|rower/, 'rowing_machine'], [/elliptical/, 'elliptical'], [/treadmill.*(run|jog)/, 'treadmill_run'], [/treadmill/, 'treadmill_walk'], [/overhead press|shoulder press|military/, 'shoulder_press'], [/raise.*(calf|heel)|calf|heel raise/, 'calf_raise'], [/front raise|arm raise/, 'arm_raise'],
    [/pulldown/, 'lat_pulldown'], [/pull apart|face pull|rear delt|reverse fly/, 'band_pull_apart'], [/pull ?up|chin ?up/, 'pull_up'], [/band row/, 'band_row'], [/\brows?\b/, 'dumbbell_row'],
    [/side plank/, 'side_plank'], [/plank/, 'plank'], [/dead bug/, 'dead_bug'], [/bird dog/, 'bird_dog'], [/core|abs|crunch/, 'dead_bug'], [/curl/, 'biceps_curl'], [/tricep/, 'triceps_extension'],
    [/interval|threshold|repeats|speed/, 'intervals'], [/tempo/, 'tempo_run'], [/long.*run/, 'long_run'], [/run.*walk|walk.*run/, 'run_walk'], [/run|jog/, 'easy_run'], [/bike|cycl|spin/, 'bike'], [/march/, 'march'], [/jack/, 'step_jack'], [/brisk|incline walk/, 'brisk_walk'], [/walk|hike/, 'easy_walk'], [/stretch|yoga|mobility|foam roll/, 'full_stretch'],
    [/cat/, 'cat_cow'], [/child/, 'childs_pose'], [/hip flexor/, 'hip_flexor_stretch'], [/hamstring/, 'hamstring_stretch'],
  ];
  const hit = rules.find(([r]) => r.test(n));
  return hit ? BY_ID[hit[1]] : CUSTOM(name);
}
const CUSTOM = (n) => ({ id: 'custom', n, g: 'custom', a: null, lv: 2, m: 'reps', d: [3, 10], e: [], cue: [], feel: '', watch: '', side: false });

// What kind of day it is. Drives the colors and the picture.
export const kindOfEx = (ex) => { const g = (BY_ID[ex?.lib] || matchByName(ex?.name)).g; return ['walk', 'run', 'warmup'].includes(g) ? 'cardio' : g === 'mobility' ? 'stretch' : 'strength'; };
export function kindOf(day) { if (!day || day.rest) return 'rest'; const m = { cardio: 0, stretch: 0, strength: 0 }; for (const e of day.ex) m[kindOfEx(e)] += estMinutes(e) * (BY_ID[e.lib]?.g === 'warmup' ? 0.1 : 1); return m.strength > 0 && m.strength >= m.cardio * 0.7 ? 'strength' : m.cardio >= m.stretch ? 'cardio' : 'stretch'; }
export const heroOf = (day) => day.ex.find((e) => BY_ID[e.lib] && !['warmup', 'mobility'].includes(BY_ID[e.lib].g)) || day.ex.find((e) => BY_ID[e.lib]) || null;

// A day's name has to match what's in it, even after moves are swapped, dropped or moved. Done when it's read, so the first name returns if the first moves do.
const RUNNY = /\b(?:(?:easy|long|tempo|recovery|steady|short|running|treadmill|speed|hill|fast)\s+)*(?:run\s*\/\s*walk|runs?|running|jog(?:ging)?|intervals?|tempo|sprints?|speed work|fartlek|cardio)\b/i;
const WALKY = /\b(?:(?:easy|brisk|long|recovery|steady|short|treadmill|incline)\s+)*walk(?:ing)?\b/i, BIKEY = /\b(?:(?:easy|long|steady|short|indoor)\s+)*(?:bike(?:\s+ride)?|ride|cycling)\b/i;
const actKind = (e) => { const t = `${BY_ID[e.lib]?.n || ''} ${e.name || ''}`.toLowerCase(); return BY_ID[e.lib]?.g === 'run' || /\b(run|running|jog|sprint)/.test(t) ? 'run' : /cycl|bike|spin/.test(t) ? 'bike' : /\bwalk|treadmill/.test(t) ? 'walk' : BY_ID[e.lib]?.g === 'walk' || /ellip|\brow(er|ing)\b|swim|cardio|interval/.test(t) ? 'other' : null; };
export function fitName(day) {
  if (!day || day.rest || !day.title || !day.ex?.length) return day;
  const kinds = day.ex.map(actKind); const say = [['run', RUNNY], ['walk', WALKY], ['bike', BIKEY]].find(([, r]) => r.test(day.title)); if (!say) return day; const [claim, words] = say;
  const hard = claim === 'run' && /\b(intervals?|tempo|sprints?|speed|fartlek)\b/i.test(day.title), isHard = day.ex.some((e) => ['intervals', 'tempo_run'].includes(e.lib) || /interval|tempo|sprint|hiit|speed|fartlek|run ?\/ ?walk/i.test(e.name || ''));
  if ((kinds.includes(claim) && (!hard || isHard)) || (/\bcardio\b/i.test(day.title) && kinds.some(Boolean) && !/\b(run|jog|tempo)/i.test(day.title)) || (claim !== 'run' && !kinds.some(Boolean)) || (/interval/i.test(day.title) && !/\brun/i.test(day.title) && day.ex.some((e) => /interval|hiit/i.test(e.name || '')))) return day;
  const i = kinds.includes(claim) ? kinds.indexOf(claim) : kinds.findIndex(Boolean); let name = i >= 0 ? day.ex[i].name : ''; if (name) name = name[0].toUpperCase() + name.slice(1).toLowerCase();
  let title = name ? day.title.replace(words, name) : day.title.replace(words, '').replace(/^\s*[+&,-]\s*|\s*[+&,-]\s*$/g, '').trim(); if (!name && (!title || /^,|^short version/i.test(title))) title = day.ex.some((e) => e.sets) ? 'Strength' : 'Stretch and recover';
  title = title[0].toUpperCase() + title.slice(1); return title === day.title ? day : { ...day, title };
}
