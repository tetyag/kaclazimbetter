export const competencyKey = 'kaclazim:practice:term3:committee2:chest-competency-2026-12-03-v1';
export function cleanProgress(saved, questions) {
  const answers = {}, drafts = {};
  for (const q of questions) {
    for (const [field, target] of [['answers', answers], ['drafts', drafts]]) {
      const value = saved?.[field]?.[q.id];
      if (Number.isInteger(value) && value >= 0 && value < q.choices.length) target[q.id] = value;
    }
    if (answers[q.id] !== undefined) drafts[q.id] = answers[q.id];
  }
  return { answers, drafts, index: Number.isInteger(saved?.index) && saved.index >= 0 && saved.index < questions.length ? saved.index : 0 };
}
export function loadCompetency(questions, storageKey = competencyKey) {
  try { return cleanProgress(JSON.parse(localStorage.getItem(storageKey)), questions); }
  catch { return cleanProgress(null, questions); }
}
export function scoreQuestions(questions, answers) {
  const answered = questions.filter(q => answers[q.id] !== undefined);
  const correct = answered.filter(q => answers[q.id] === q.answer).length;
  return { answered: answered.length, correct, wrong: answered.length - correct, remaining: questions.length - answered.length };
}

export function setCompetencyKey(setId) { return setId === 'chest-medicine' ? competencyKey : `kaclazim:practice:term3:committee2:${setId}:committee-all-2026-12-03-v1`; }
