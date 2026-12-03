import { useState, useEffect } from 'react';
import { navigateHash } from '../hooks/useHashRoute.js';
import curriculumCourses from '../data/competency-manifest.json';
import './PracticeQuestions.css';
import CompetencyQuiz from './CompetencyQuiz.jsx';
import { setCompetencyKey } from './competencyProgress.js';
const bankLoaders = import.meta.glob('../data/competency-sets/*.json');
const curriculum = Array.from({ length: 6 }, (_, i) => ({ number: i + 1, courses: i === 1 ? curriculumCourses : [] }));
function mixedAnswered(set) {
  try {
    const answers = JSON.parse(localStorage.getItem(setCompetencyKey(set.id)))?.answers ?? {};
    return set.questions.filter(q => Number.isInteger(answers[q.id]) && answers[q.id] >= 0 && answers[q.id] < 5).length;
  } catch { return 0; }
}
const questionCount = lesson => lesson.questions.length + (lesson.sets ?? []).reduce((sum, set) => sum + set.questions.length, 0);
const answeredCount = lesson => mixedAnswered(lesson) + (lesson.sets ?? []).reduce((sum, set) => sum + mixedAnswered(set), 0);
const mixedSet = lesson => ({ id: lesson.id, slug: 'karma', name: 'Karma set', topic: `${lesson.questions.length} soru · Komite soru sistemi`, questions: lesson.questions });

export default function PracticeQuestions({ onHome, route }) {
  const parts = route.split('/');
  const committeeMatch = parts[2]?.match(/^komite-([1-6])$/);
  const committee = committeeMatch ? Number(committeeMatch[1]) : null;
  const course = parts[3] ?? null;
  const setSlug = parts[4] ?? null;
  const selected = curriculum.find(c => c.number === committee);
  const lesson = selected?.courses.find(c => c.id === course);
  const sets = lesson?.sets ? [mixedSet(lesson), ...lesson.sets] : null;
  const activeSet = sets?.find(set => set.slug === setSlug);
  const quiz = sets ? activeSet : lesson;
  const base = '#ornek-sorular/donem-3';
  function setCommittee(number) { navigateHash(number ? `${base}/komite-${number}` : base); }
  function chooseCourse(id) { navigateHash(`${base}/komite-${committee}${id ? `/${id}` : ''}`); }
  function setSetSlug(slug) { navigateHash(`${base}/komite-${committee}/${course}${slug ? `/${slug}` : ''}`); }
  return <main className="practice">
    <div className="practice-wrap">
      <header className="practice-header"><button onClick={onHome} className="practice-brand">kaçlazım<span>?</span></button><span>Dönem 3 · Çalışma alanı</span></header>
      <nav className="practice-nav" aria-label="Sayfa konumu">
        <button onClick={onHome}>Ana sayfa</button>
        <button onClick={() => { setCommittee(null); }}>Örnek Sorular</button>
        {committee && <button onClick={() => chooseCourse(null)}>Komite {committee}</button>}
        {lesson && (activeSet ? <button onClick={() => setSetSlug(null)}>{lesson.name}</button> : <span aria-current="page">{lesson.name}</span>)}
        {activeSet && <span aria-current="page">{activeSet.name}</span>}
      </nav>
      <h1>{activeSet ? activeSet.name : lesson ? lesson.name : 'Örnek Sorular'}</h1>
      {activeSet?.topic && <p className="practice-gold">{activeSet.topic}</p>}
      <p className="practice-muted">{quiz ? `${quiz.questions.length} İngilizce soru · 5 şık · Türkçe açıklamalar · Slayt kaynakları` : lesson ? `${questionCount(lesson)} soru · Mevcut ${lesson.questions.length} karma soru + ${lesson.sets.length} slayttan 30’ar yeni soru` : 'Dönem 3 — Komiteni seç, ders sorularıyla çalış.'}</p>
      {!committee && <div className="practice-grid">{curriculum.map(c => <button className="practice-card" key={c.number} onClick={() => { setCommittee(c.number); }}><strong>Komite {c.number}</strong><span>{c.courses.length ? `${c.courses.length} ders · ${c.courses.reduce((total, item) => total + questionCount(item), 0)} soru` : 'Dersler daha sonra eklenecek'}</span></button>)}</div>}
      {committee && !lesson && <section className="practice-section"><h2>Dönem 3 · Komite {committee}</h2>{selected.courses.length ? <div className="practice-grid">{selected.courses.map(c => { const answered = answeredCount(c); return <button className="practice-card" key={c.id} onClick={() => chooseCourse(c.id)}><strong>{c.name}</strong><span>{questionCount(c)} soru · {answered} cevaplandı</span><span className="practice-gold">{c.sets ? 'Soru setlerini seç' : answered ? 'Kaldığın yerden devam et' : 'Soruları çöz'}</span></button>; })}</div> : <div className="practice-empty">Bu komiteye henüz ders eklenmedi. Dersler eklendiğinde burada görünecek.</div>}</section>}
      {sets && !activeSet && <section className="practice-section" aria-label={`${lesson.name} soru setleri`}>
        <h2>Karma sorular ve slayt setleri</h2>
        <p className="practice-muted">Her setin cevapları ayrı kaydedilir. Slayt setleri mevcut karma sete ek yeni sorulardan oluşur.</p>
        <div className="practice-grid practice-set-grid">{sets.map(set => { const answered = mixedAnswered(set); return <button className="practice-card" key={set.id} onClick={() => setSetSlug(set.slug)}><strong>{set.name}</strong><span>{set.topic}</span><span>{set.questions.length} soru · {answered} cevaplandı</span><span className="practice-gold">{answered ? 'Kaldığın yerden devam et' : 'Soruları çöz'}</span></button>; })}</div>
      </section>}
      {quiz && <QuizLoader key={quiz.id} setId={quiz.id} slideSets={lesson.sets} activeSlug={setSlug} onChooseSet={setSetSlug} />}
    </div>
  </main>;
}

function QuizLoader({ setId, ...props }) {
  const [bank, setBank] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const load = bankLoaders[`../data/competency-sets/${setId}.json`];
    Promise.resolve().then(() => {
      if (!load) throw new Error('Set unavailable');
      return load();
    }).then(module => { if (active) setBank(module.default); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [setId, retry]);
  if (error) return <div role="alert"><p>Sorular yüklenemedi. Bağlantını kontrol edip tekrar deneyebilirsin.</p><button onClick={() => { setError(false); setRetry(value => value + 1); }}>Tekrar dene</button></div>;
  if (!bank) return <p role="status">Sorular hazırlanıyor…</p>;
  return <CompetencyQuiz bank={bank} storageKey={setCompetencyKey(setId)} {...props} />;
}
