import { useState } from 'react';
import { cleanProgress, loadCompetency, scoreQuestions } from './competencyProgress.js';
import './CompetencyQuiz.css';

const letters = 'ABCDE';
const kinds = { theory: 'Teorik bilgi', mechanism: 'Mekanizma / karşılaştırma', clinical: 'Klinik vaka', statements: 'Öncüllü soru' };
const pageText = pages => `PDF s. ${[...new Set(pages)].sort((a, b) => a - b).join(', ')}`;
export default function CompetencyQuiz({ bank, storageKey, slideSets, activeSlug, onChooseSet }) {
  const questions = bank.questions;
  const files = [...new Set(questions.map(q => q.file))];
  const total = questions.length;
  const pageCount = Math.ceil(total / 10);
  const kindCounts = Object.fromEntries(Object.keys(kinds).map(kind => [kind, questions.filter(item => item.kind === kind).length]));
  const [progress, setProgress] = useState(() => loadCompetency(questions, storageKey));
  const [storageError, setStorageError] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reset, setReset] = useState(false);
  const q = questions[progress.index];
  const selected = progress.drafts[q.id];
  const confirmed = progress.answers[q.id] !== undefined;
  const score = scoreQuestions(questions, progress.answers);
  const page = Math.floor(progress.index / 10);
  const fileIndex = files.indexOf(q.file);
  function save(next) {
    setProgress(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setStorageError(false); }
    catch { setStorageError(true); }
  }
  function go(index) {
    save({ ...progress, index });
    setShowReport(false);
  }
  function confirm() {
    if (confirmed || !Number.isInteger(selected)) return;
    save({ ...progress, answers: { ...progress.answers, [q.id]: selected } });
  }
  const incorrect = questions.filter(item => progress.answers[item.id] !== undefined && progress.answers[item.id] !== item.answer);
  return <div className="competency">
    <div className="competency-intro"><strong>Komite soru sistemi</strong><p>{total} soru, mevcut slayt dağılımıyla. Seçimini yap; açıklamayı açmak için <b>“Eminim, cevabı kontrol et”</b> düğmesine bas. Kontrol edilen cevap puana işlenir ve değiştirilemez.</p><p>{kindCounts.theory} teorik · {kindCounts.mechanism} mekanizma/karşılaştırma · {kindCounts.clinical} klinik · {kindCounts.statements} öncüllü soru</p></div>
    <div className="practice-stats" aria-live="polite"><span>{score.answered}/{total} kontrol edildi</span><span>{score.correct} doğru</span><span>{score.wrong} yanlış</span><span>{score.remaining} çözülmemiş</span></div>
    <progress value={score.answered} max={total} aria-label="Kontrol edilen sorular" />
    <p className="practice-muted practice-save" role={storageError ? 'alert' : undefined}>{storageError ? 'Tarayıcı kaydı yapılamadı. Bu sayfayı kapatırsan ilerlemen kaybolabilir.' : 'Seçimlerin ve kontrol edilen cevapların bu tarayıcıda otomatik saklanır. Her set ayrı kaydedilir; önceki sürüm kayıtların silinmez.'}</p>
    <div className="competency-toolbar"><label>PDF seç<select value={q.file} onChange={e => go(questions.findIndex(item => item.file === e.target.value))}>{files.map(file => <option key={file}>{file}</option>)}</select></label><button onClick={() => setShowReport(!showReport)} aria-expanded={showReport}>{showReport ? 'Soruya dön' : score.remaining ? 'Şimdiki değerlendirmem' : 'Test sonu değerlendirmem'}</button></div>
    <nav className="competency-navigator" aria-label="Sorular arasında gezinme">
      <div className="competency-toolbar"><button disabled={page === 0} onClick={() => go((page - 1) * 10)}>Önceki 10</button><label>Soru aralığı<select value={page} onChange={e => go(Number(e.target.value) * 10)}>{Array.from({ length: pageCount }, (_, i) => <option value={i} key={i}>{i * 10 + 1}–{Math.min(i * 10 + 10, total)}</option>)}</select></label><button disabled={page === pageCount - 1} onClick={() => go((page + 1) * 10)}>Sonraki 10</button></div>
      <div className="competency-numbers">{questions.slice(page * 10, page * 10 + 10).map((item, offset) => {
        const answer = progress.answers[item.id];
        const state = answer === undefined ? 'neutral' : answer === item.answer ? 'correct' : 'wrong';
        const status = state === 'neutral' ? 'Çözülmemiş' : state === 'correct' ? 'Doğru' : 'Yanlış';
        return <button key={item.id} className={`number-${state}`} aria-current={item.id === q.id ? 'step' : undefined} aria-label={`Soru ${item.id}: ${status}`} onClick={() => go(page * 10 + offset)}>{item.id}<small>{state === 'correct' ? '✓' : state === 'wrong' ? '×' : '·'}</small></button>;
      })}</div><p className="practice-muted">✓ Yeşil: doğru · × Kırmızı: yanlış · Nötr: henüz kontrol edilmedi</p>
    </nav>
    {showReport ? <section className="competency-report" aria-label="Konu bazlı değerlendirme">
      <h2>{score.remaining ? 'Ara değerlendirme' : 'Test tamamlandı'}</h2>
      <p className="competency-score">{score.correct}/{total} <span>puan · {(score.correct / total * 10).toFixed(1)}/10 karşılığı</span></p>
      <p>{score.correct} doğru · {score.wrong} yanlış · {score.remaining} çözülmemiş. {score.remaining ? 'Henüz kontrol edilmemiş sorular başarı oranına katılmaz.' : 'Bütün sorulara dönüp cevap ve açıklamalarını inceleyebilirsin.'}</p>
      <p className="practice-muted">Bu analiz yalnızca bu sorulardaki performansını gösterir; bir konudan tek doğru cevap, konunun tamamına hâkim olduğunu kanıtlamaz.</p>
      <h3>Yanlışlarıma dön</h3><div className="competency-wrong-links">{incorrect.length ? incorrect.map(item => <button key={item.id} onClick={() => go(questions.findIndex(question => question.id === item.id))}>Soru {item.id} · {item.topic}</button>) : <p>Henüz yanlış cevap yok.</p>}</div>
      <h3>PDF ve konu bazında durum</h3>
      {files.map((file, fi) => {
        const subset = questions.filter(item => item.file === file);
        const stat = scoreQuestions(subset, progress.answers);
        const topics = [...new Set(subset.map(item => item.topic))].map(name => { const items = subset.filter(item => item.topic === name); return { name, items, ...scoreQuestions(items, progress.answers) }; });
        const missed = subset.filter(item => progress.answers[item.id] !== undefined && progress.answers[item.id] !== item.answer);
        const reread = [...new Set(missed.flatMap(item => [...item.pages, ...item.choices.flatMap(choice => choice.pages)]))];
        const set = slideSets.find(item => item.questions[0]?.file === file && item.slug !== activeSlug);
        const remainingTopics = bank.coverage?.[file] ?? [];
        const untested = subset.filter(item => progress.answers[item.id] === undefined);
        const nextSlide = slideSets.findIndex(item => item.slug === activeSlug) + 1;
        return <details key={file} className="practice-details"><summary>{file} · {stat.correct} doğru / {stat.wrong} yanlış / {stat.remaining} çözülmemiş</summary>
          <p>{stat.answered ? `Kontrol edilen ${stat.answered} soruda başarı: %${Math.round(stat.correct / stat.answered * 100)}.` : 'Bu PDF henüz değerlendirilmedi.'}</p>
          <ul className="competency-topics">{topics.map(topic => <li key={topic.name}><button onClick={() => go(questions.findIndex(question => question.id === topic.items[0].id))}>{topic.name}</button><span>{topic.correct} doğru · {topic.wrong} yanlış · {topic.remaining} çözülmemiş · {topic.wrong ? 'Tekrar gerekli' : topic.answered ? 'Ölçülen sorularda olumlu' : 'Henüz değerlendirilmedi'}</span></li>)}</ul>
          {reread.length > 0 && <p className="competency-repeat"><b>Tekrar çalış:</b> {pageText(reread)}. Yanlış soruların açıklamalarındaki şık bazlı kaynakları karşılaştır.</p>}
          <h4>Henüz değerlendirilmemiş konular</h4>{untested.length ? <ul>{untested.map(item => <li key={item.id}><button onClick={() => go(questions.findIndex(question => question.id === item.id))}>{item.topic} · {pageText(item.pages)} · Soruya geç</button></li>)}</ul> : <p>Bu setteki bütün sorular değerlendirildi.</p>}{remainingTopics.length > 0 && <><h4>Ek tekrar başlıkları</h4><ul>{remainingTopics.map(topic => <li key={topic.name}>{topic.name} · {pageText(topic.pages)}</li>)}</ul></>}
          {set && <button onClick={() => onChooseSet(set.slug)}>Bu PDF’nin mevcut 30 ek sorusunu aç</button>}
          <p className="practice-muted">{remainingTopics.length ? 'Bu başlıklar ayrıca tekrar edilebilir; liste PDF’deki tüm bilgilerin ölçüldüğü anlamına gelmez.' : 'Bu setin dışında ayrıca doğrulanmış bir eksik konu listesi henüz bulunmuyor; doğru sayısı tüm PDF’ye hâkimiyet garantisi değildir.'}</p>{activeSlug !== 'karma' && nextSlide > 0 && nextSlide < slideSets.length && <button onClick={() => onChooseSet(slideSets[nextSlide].slug)}>Sıradaki PDF setini aç</button>}
          {fi < files.length - 1 && <button onClick={() => go(questions.findIndex(item => item.file === files[fi + 1]))}>Sıradaki PDF’ye geç</button>}
        </details>;
      })}
      <button className="practice-primary" onClick={() => setShowReport(false)}>Soruları incelemeye dön</button>
    </section> : <>
      <section className="practice-question" aria-label={`Soru ${q.id}`}>
        <p className="practice-muted">Soru {q.id} / {total} · {kinds[q.kind]} · {q.file}</p>
        <h2 lang="en">{q.q}</h2>
        <div className="practice-options" lang="en">{q.choices.map((choice, index) => <button key={`${q.id}-${index}`} disabled={confirmed} aria-pressed={selected === index} className={`practice-option ${confirmed && index === q.answer ? 'is-correct' : confirmed && selected === index ? 'is-wrong' : !confirmed && selected === index ? 'competency-selected' : ''}`} onClick={() => save({ ...progress, drafts: { ...progress.drafts, [q.id]: index } })}><span className="practice-letter">{letters[index]}</span><span>{choice.text}{confirmed && index === q.answer && <small lang="tr">Doğru cevap</small>}{selected === index && <small lang="tr">{confirmed ? 'Senin cevabın' : 'Seçimin · henüz kontrol edilmedi'}</small>}</span></button>)}</div>
        {!confirmed && <button className="practice-primary competency-confirm" disabled={!Number.isInteger(selected)} onClick={confirm}>Eminim, cevabı kontrol et</button>}
        <div aria-live="polite">{confirmed && <div className="practice-feedback competency-feedback"><h3>{selected === q.answer ? 'Doğru cevapladın.' : 'Yanlış cevapladın.'} Doğru cevap: {letters[q.answer]}</h3><p lang="en"><b>{q.choices[q.answer].text}</b></p><p>{q.reasoning}</p>
          {q.mechanism && <ol className="competency-mechanism" aria-label="Mekanizma sırası">{q.mechanism.map(step => <li key={step}>{step}</li>)}</ol>}
          <h4>Beş şık, ayrı ayrı</h4><div className="competency-explanations">{q.choices.map((choice, index) => <article key={index} className={index === q.answer ? 'explanation-correct' : ''}><h5><span>{letters[index]} · {index === q.answer ? 'Doğru' : 'Yanlış'}</span> <span lang="en">{choice.text}</span></h5><p>{choice.explanation}</p><p className="practice-source">{q.file} · {pageText(choice.pages)}{q.sources?.length > 0 && <span> · Aşağıdaki ek PDF kaynaklarıyla birlikte</span>}</p></article>)}</div>
          {q.sources?.length > 0 && <div className="practice-source"><b>Şık açıklamalarını destekleyen diğer ders PDF’leri:</b><ul>{q.sources.map(source => <li key={source.file}>{source.file} · {pageText(source.pages)}</li>)}</ul></div>}<p className="competency-trap"><b>Komitede dikkat:</b> {q.trap}</p><p><b>High-yield keywords:</b> <span lang="en">{q.keywords.join(' · ')}</span></p><p className="practice-source">Ana kaynak: {q.file} · {pageText(q.pages)} · Numaralar PDF’nin ilk sayfasından başlar.</p>
        </div>}</div>
      </section>
      <div className="practice-controls"><button disabled={progress.index === 0} onClick={() => go(progress.index - 1)}>Önceki soru</button><button className="practice-primary" disabled={progress.index === total - 1} onClick={() => go(progress.index + 1)}>Sonraki soru</button></div>
      <div className="competency-toolbar"><button disabled={fileIndex === files.length - 1} onClick={() => go(questions.findIndex(item => item.file === files[fileIndex + 1]))}>Sıradaki PDF’ye geç</button><button onClick={() => setShowReport(true)}>{score.remaining ? 'Konu analizini gör' : 'Test sonu değerlendirmesini gör'}</button></div>
      {score.remaining === 0 && <div className="practice-feedback" role="status">Test tamamlandı: {score.correct}/{total} puan. Değerlendirmeden yanlışlarına, tekrar sayfalarına ve tüm sorulara ulaşabilirsin.</div>}
    </>}
    <details className="practice-details"><summary>Kaynak kapsamı ve kullanım notu</summary><p>Kaynak PDF’lerin erişilebilir metinleri ve doğrulanabilen görselleri kullanıldı. Görsel vurguların tamamı metne aktarılamayabilir; doğrulanamayan ayrıntılar bilgi kaynağı olarak kullanılmaz. Her açıklamanın PDF sayfaları yanında belirtilir.</p><p>Görsel ağırlıklı sayfaların tamamının ayrıntılı görsel incelemesi tamamlanmış değildir. Metin çıkarımı sınırlı sayfalar aşağıda gösterilir; bu sayfalardaki tüm içeriklerin ölçüldüğü varsayılmamalıdır.</p><ul>{files.filter(file => bank.sourceNotes?.[file]?.length).map(file => <li key={file}>{file} · Metin çıkarımı sınırlı: {pageText(bank.sourceNotes[file])}</li>)}</ul><p>Sorular ders PDF’lerinin öğretim çerçevesine dayanır. Eski sınıflama veya eşik içeren sorularda PDF ölçütü esas alınır; güncel klinik uygulama rehberi değildir. Sayfa numaraları gerçek PDF sırasıdır.</p><p>Bu sistem karma ve PDF bazlı setlerde aynı biçimde çalışır. Mevcut setler arasındaki bağlantılar yeni üretilmiş bir test anlamına gelmez. Ek çalışma başlıkları sonraki tekrarın planlanmasına yardımcı olur.</p><ul>{files.map(file => <li key={file}>{file}: {questions.filter(item => item.file === file).length} soru</li>)}</ul></details>
    <div className="practice-reset">{reset ? <div><p>Yalnız bu setin seçimleri ve puanı sıfırlansın mı?</p><button onClick={() => { save(cleanProgress(null, questions)); setShowReport(false); setReset(false); }}>Evet, yeniden başlat</button><button onClick={() => setReset(false)}>Vazgeç</button></div> : <button onClick={() => setReset(true)}>Bu testi yeniden başlat</button>}</div>
  </div>;
}
