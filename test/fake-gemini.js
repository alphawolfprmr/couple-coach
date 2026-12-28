// A stand-in for Google's API. Checks the request shape and answers in the same format.
export function fakeReply(body, seen) {
  const g = body.generationConfig; const schema = g.responseFormat?.text?.schema || g.responseJsonSchema; seen?.push(body);
  const props = Object.keys(schema.properties); const said = body.contents.at(-1).parts.map((p) => p.text || '').join(' ');
  const plan = { label: 'Built for you', why: 'Three short sessions that fit between school runs, and nothing that bothers your knee.', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => ({ day, rest: i % 2 === 1, title: ['Strong start', '', 'Walk and talk', '', 'Full body', '', 'Extra day'][i], exercises: i % 2 ? [] : [{ exercise: 'march', minutes: 3 }, { exercise: 'glute_bridge', sets: 3, reps: 12, note: 'Slow on the way down' }, { exercise: 'back_squat', sets: 9, reps: 999 }, { exercise: 'reverse_lunge', sets: 2, reps: 8 }, { exercise: 'dead_bug', sets: 2, reps: 8 }] })) };
  let v;
  if (props.includes('days')) v = plan;
  else if (props.includes('question')) v = { reply: 'Two kids and full days, so 20 minutes has to really count.', question: 'What has got in the way before?' };
  else if (props.includes('items')) v = { items: [{ name: 'Turkey sandwich', calories: 420, protein: 28, carbs: 45, fat: 14 }], note: 'I assumed a regular slice of cheese.' };
  else if (props.includes('note')) v = { note: 'Squats first today, then you’re nearly there.' };
  else if (props.includes('plan')) v = { replies: ['That sounds good', 'Make it easier', 'What about dinner?'], reply: /dinner/i.test(said) ? 'Try **lemon chicken with potatoes**. You take the regular portion.' : 'Here’s an idea for you.', plan: /week/i.test(said) ? plan : null, targets: /target/i.test(said) ? { calories: 900, protein: 100, carbs: 60, fat: 30, rationale: 'x' } : null, meal: /dinner|meal/i.test(said) ? { name: 'Lemon chicken', calories: 520, protein: 45, carbs: 48, fat: 16, ingredients: ['2 chicken breasts', '1 lemon'], steps: ['Heat the oven to 400°F.', 'Roast for 25 minutes.'] } : null, remember: /hate/i.test(said) ? ['Hates lunges'] : [] };
  else v = { reply: 'More protein it is.', targets: { calories: 2000, protein: 140, carbs: 190, fat: 65, rationale: 'ok' } };
  return { candidates: [{ content: { parts: [{ text: JSON.stringify(v) }] } }] };
}
