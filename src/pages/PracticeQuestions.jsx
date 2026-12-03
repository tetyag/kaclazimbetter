import { useState } from 'react';
import { navigateHash } from '../hooks/useHashRoute.js';
import chestQuestions from '../data/chest-medicine.json';
import chestSlideSets from '../data/chest-medicine-slides.json';
import cardioQuestions from '../data/cardiology.json';
import cardioSlideSets from '../data/cardiology-slides.json';
import pharmaQuestions from '../data/pharmacology.json';
import pharmaSlideSets from '../data/pharmacology-slides.json';
import './PracticeQuestions.css';
import CompetencyQuiz from './CompetencyQuiz.jsx';
import competencyBank from '../data/chest-medicine-competency.json';
import { loadCompetency } from './competencyProgress.js';

// Add future courses to their committee here; keep stable IDs for saved progress.
const curriculum = Array.from({ length: 6 }, (_, i) => ({
  number: i + 1,
  courses: i === 1 ? [{ id: 'chest-medicine', name: 'Chest Medicine', questions: chestQuestions, sets: chestSlideSets }, { id: 'cardiology', name: 'Cardiology', questions: cardioQuestions, sets: cardioSlideSets }, { id: 'pharmacology', name: 'Pharmacology', questions: pharmaQuestions, sets: pharmaSlideSets }] : [],
}));
const progressKey = courseId => `kaclazim:practice:term3:committee2:${courseId}:v2`;
function readProgress(questions, storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const answers = {};
    for (const q of questions) {
      const value = saved?.answers?.[q.id];
      if (Number.isInteger(value) && value >= 0 && value < q.options.length) answers[q.id] = value;
    }
    return { answers, index: Number.isInteger(saved?.index) && saved.index >= 0 && saved.index < questions.length ? saved.index : 0 };
  } catch { return { answers: {}, index: 0 }; }
}
const questionCount = lesson => lesson.questions.length + (lesson.sets ?? []).reduce((sum, set) => sum + set.questions.length, 0);
const mixedAnswered = lesson => lesson.id === 'chest-medicine' ? Object.keys(loadCompetency(competencyBank.questions).answers).length : Object.keys(readProgress(lesson.questions, progressKey(lesson.id)).answers).length;
const answeredCount = lesson => mixedAnswered(lesson) + (lesson.sets ?? []).reduce((sum, set) => sum + Object.keys(readProgress(set.questions, progressKey(set.id)).answers).length, 0);
const mixedSet = lesson => ({ id: lesson.id, slug: 'karma', name: 'Karma set', topic: lesson.id === 'chest-medicine' ? '150 soru · Yeni komite soru sistemi' : `Mevcut ${lesson.questions.length} soru`, questions: lesson.questions });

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
      {quiz && (lesson.id === 'chest-medicine' && setSlug === 'karma' ? <CompetencyQuiz slideSets={lesson.sets} onChooseSet={setSetSlug} /> : <LessonQuiz key={quiz.id} lesson={quiz} />)}
    </div>
  </main>;
}

function LessonQuiz({ lesson }) {
  const questions = lesson.questions;
  const storageKey = progressKey(lesson.id);
  const [progress, setProgress] = useState(() => readProgress(questions, storageKey));
  const [storageError, setStorageError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  function updateProgress(update) {
    const next = typeof update === 'function' ? update(progress) : update;
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setStorageError(false); }
    catch { setStorageError(true); }
    setProgress(next);
  }
  const q = questions[progress.index];
  const answered = Object.keys(progress.answers).length;
  const correct = questions.filter(item => progress.answers[item.id] === item.answer).length;
  const choice = q && progress.answers[q.id];
  const hasAnswer = choice !== undefined;
  const choose = answer => updateProgress(previous => previous.answers[q.id] !== undefined ? previous : { ...previous, answers: { ...previous.answers, [q.id]: answer } });
  return (
    <>
        <div className="practice-stats" aria-live="polite"><span>{answered}/{questions.length} cevaplandı</span><span>{correct} doğru</span><span>{answered - correct} yanlış</span></div>
        <progress max={questions.length} value={answered} aria-label="Cevaplanan sorular" />
        <p className="practice-muted practice-save">{storageError ? 'Bu tarayıcı ilerlemeyi kaydedemiyor. Sayfayı kapatırsan cevapların kaybolabilir.' : 'İlerlemen bu cihazdaki tarayıcıda otomatik kaydedilir.'}</p>
        <div className="practice-controls"><label>Soruya git <select value={progress.index} onChange={e => updateProgress(p => ({ ...p, index: Number(e.target.value) }))}>{questions.map((item, i) => <option key={item.id} value={i}>Soru {item.id}{progress.answers[item.id] === undefined ? '' : progress.answers[item.id] === item.answer ? ' · Doğru' : ' · Yanlış'}</option>)}</select></label><span>Soru {q.id} / {questions.length}</span></div>
        <section className="practice-question" aria-label={`Soru ${q.id}`}>
          <h2 lang="en">{q.q}</h2>
          <div className="practice-options" lang="en">{q.options.map((text, i) => <button key={`${q.id}-${i}`} disabled={hasAnswer} aria-pressed={choice === i} className={`practice-option ${hasAnswer && i === q.answer ? 'is-correct' : hasAnswer && choice === i ? 'is-wrong' : ''}`} onClick={() => choose(i)}><span className="practice-letter">{'ABCDE'[i]}</span><span>{text}{hasAnswer && i === q.answer && <small lang="tr">Doğru cevap</small>}{hasAnswer && choice === i && i !== q.answer && <small lang="tr">Senin seçimin</small>}</span></button>)}</div>
          <div aria-live="polite">{hasAnswer && <div className="practice-feedback"><strong>{choice === q.answer ? 'Doğru!' : `Yanlış. Doğru cevap: ${'ABCDE'[q.answer]}`}</strong><p>{q.explanation}</p><p className="practice-source">Kaynak: {q.file} · PDF sayfa {q.page}</p></div>}</div>
        </section>
        <div className="practice-controls"><button disabled={progress.index === 0} onClick={() => updateProgress(p => ({ ...p, index: p.index - 1 }))}>Önceki soru</button><button className="practice-primary" disabled={progress.index === questions.length - 1} onClick={() => updateProgress(p => ({ ...p, index: p.index + 1 }))}>Sonraki soru</button></div>
        {answered === questions.length && <div className="practice-feedback" role="status">Çalışma tamamlandı: {correct} doğru, {answered - correct} yanlış. Sorulara geri dönerek açıklamaları tekrar okuyabilirsin.</div>}
        <details className="practice-details"><summary>Kaynaklar ve soru dağılımı</summary><ul>{[...new Set(questions.map(item => item.file))].map(file => <li key={file}>{file} · {questions.filter(item => item.file === file).length} soru</li>)}</ul><p>Sayfa numaraları PDF'nin ilk sayfasından başlar. Sorular verilen ders slaytlarına dayanır.</p></details>
        <div className="practice-reset">{confirmReset ? <div role="group" aria-label="Cevapları sıfırlama onayı"><p>Bu soru setinin tüm cevapları silinsin mi?</p><button onClick={() => { updateProgress({ answers: {}, index: 0 }); setConfirmReset(false); }}>Evet, yeniden başlat</button><button onClick={() => setConfirmReset(false)}>Vazgeç</button></div> : <button onClick={() => setConfirmReset(true)}>Bu soru setini yeniden başlat</button>}</div>
    </>
  );
}
