// التحفيز والتعلم الذكي — حفظ محلي على جهاز الطالب فقط (localStorage)
(function () {
    'use strict';
    const KEY = 'ahmed_tahsili_progress_v1';
    const WHATSAPP_URL = 'https://wa.me/966567093918?text=' + encodeURIComponent('السلام عليكم، أنا طالب في منصة بلو وعندي استفسار.');
    const LEVELS = [
        { min: 0, name: 'مبتدئ 🌱' }, { min: 100, name: 'مجتهد 📚' },
        { min: 300, name: 'مثابر 🔥' }, { min: 600, name: 'متفوق ⭐' },
        { min: 1000, name: 'نجم التحصيلي 🌟' }, { min: 2000, name: 'بطل التحصيلي 🏆' },
        { min: 4000, name: 'أسطورة التحصيلي 👑' }
    ];
    const BADGES = [
        { id: 'first', icon: '🎯', name: 'أول خطوة', desc: 'أول إجابة صحيحة' },
        { id: 'c10', icon: '💪', name: 'عشرة صح', desc: '10 إجابات صحيحة' },
        { id: 'c50', icon: '🚀', name: 'خمسون صح', desc: '50 إجابة صحيحة' },
        { id: 'c100', icon: '🏅', name: 'مئة صح', desc: '100 إجابة صحيحة' },
        { id: 'exam1', icon: '📝', name: 'أول اختبار', desc: 'إنهاء أول اختبار' },
        { id: 'perfect', icon: '💯', name: 'علامة كاملة', desc: '100% في اختبار' },
        { id: 'master', icon: '🧹', name: 'قاهر الأخطاء', desc: 'إتقان سؤال من دفتر الأخطاء' },
        { id: 'mission', icon: '✅', name: 'منجز المهمة', desc: 'إكمال مهمة اليوم' },
        { id: 'streak3', icon: '🔥', name: 'ثلاثة أيام', desc: 'سلسلة 3 أيام متتالية' },
        { id: 'streak7', icon: '🌈', name: 'أسبوع كامل', desc: 'سلسلة 7 أيام متتالية' }
    ];

    function todayStr(d) {
        d = d || new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function blank() {
        return { points: 0, answered: {}, mistakes: [], scored: {}, exams: [], badges: [],
                 daily: null, mission: null, streak: { last: null, count: 0 }, mastered: 0, masteredScored: {}, cardCollapsed: false, trainingStats: {}, trainingSeen: {} };
    }
    let S;
    try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { S = blank(); }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

    function levelOf(points) {
        let cur = LEVELS[0], next = null;
        for (let i = 0; i < LEVELS.length; i++) {
            if (points >= LEVELS[i].min) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
        }
        return { cur, next };
    }
    function correctDistinct() {
        return Object.values(S.answered).filter(a => a && a.c).length;
    }
    function toast(msg) {
        let t = document.getElementById('motivation-toast');
        if (!t) {
            t = document.createElement('div'); t.id = 'motivation-toast';
            t.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#2563EB;color:#fff;padding:12px 22px;border-radius:24px;font-weight:bold;z-index:10001;box-shadow:0 4px 16px rgba(0,0,0,.3);font-family:inherit;max-width:92vw;text-align:center;';
            document.body.appendChild(t);
        }
        t.textContent = msg; t.style.display = 'block';
        clearTimeout(t._h); t._h = setTimeout(() => { t.style.display = 'none'; }, 3500);
    }
    function awardBadge(id) {
        if (S.badges.includes(id)) return;
        S.badges.push(id);
        const b = BADGES.find(x => x.id === id);
        if (b) toast('شارة جديدة! ' + b.icon + ' ' + b.name);
    }
    function checkBadges() {
        const c = correctDistinct();
        if (c >= 1) awardBadge('first');
        if (c >= 10) awardBadge('c10');
        if (c >= 50) awardBadge('c50');
        if (c >= 100) awardBadge('c100');
        if (S.exams.length >= 1) awardBadge('exam1');
        if (S.exams.some(e => e.percent === 100 && e.total >= 5)) awardBadge('perfect');
        if (S.mastered >= 1) awardBadge('master');
        if (S.streak.count >= 3) awardBadge('streak3');
        if (S.streak.count >= 7) awardBadge('streak7');
    }
    function touchStreak() {
        const t = todayStr();
        if (S.streak.last === t) return;
        const y = todayStr(new Date(Date.now() - 86400000));
        S.streak.count = (S.streak.last === y) ? S.streak.count + 1 : 1;
        S.streak.last = t;
    }
    // تسجيل إجابة سؤال واحد. source: training | exam | mistakes | mission | daily
    function record(idx, isCorrect, selectedText, source) {
        if (idx === null || idx === undefined || idx < 0 || !questionsBank[idx]) return;
        touchStreak();
        if (source === 'training') {
            if (!S.trainingStats) S.trainingStats = {};
            if (!S.trainingSeen) S.trainingSeen = {};
            if (!S.trainingSeen[idx]) {
                S.trainingSeen[idx] = 1;
                const m = materialOf(questionsBank[idx]);
                if (!S.trainingStats[m]) S.trainingStats[m] = { correct: 0, total: 0 };
                S.trainingStats[m].total++;
                if (isCorrect) S.trainingStats[m].correct++;
            }
        }
        const prev = S.answered[idx];
        S.answered[idx] = { c: !!isCorrect, sel: selectedText || (prev && prev.sel) || null, t: Date.now() };
        if (isCorrect) {
            if (source !== 'daily4' && !S.scored[idx]) { S.scored[idx] = 1; S.points += 10; }
            if (source === 'mistakes' && S.mistakes.includes(idx)) {
                S.mistakes = S.mistakes.filter(i => i !== idx);
                S.mastered++;
                if (!S.masteredScored) S.masteredScored = {};
                if (!S.masteredScored[idx]) { S.masteredScored[idx] = 1; S.points += 5; }
            }
        } else if (!S.mistakes.includes(idx)) {
            S.mistakes.push(idx);
        }
        checkBadges(); save(); renderCard();
    }
    window.__motivationRecord = record;
    window.__addPoints = function (n) { S.points += n; checkBadges(); save(); renderCard(); };
    window.__trainingState = function (idx) { return S.answered[idx] || null; };
    // إعادة تدريب: فتح إجابات أسئلة محددة فقط، دون مسح النقاط أو الدفتر أو الشارات
    window.__retrainQuestions = function (indices) {
        (indices || []).forEach(idx => { delete S.answered[idx]; });
        save(); renderCard();
        toast('اتفتحت أسئلة الدرس ده للتدريب من جديد 🔄 نقاطك ودفترك زي ما هم');
    };
    window.__motivationExam = function (qs, answers, title, kind) {
        let score = 0;
        qs.forEach((q, i) => {
            const idx = (typeof q.__bankIndex === 'number') ? q.__bankIndex : questionsBank.indexOf(q);
            const ok = answers[i] === q.correctIndex;
            if (ok) score++;
            if (answers[i] !== null && answers[i] !== undefined) {
                record(idx, ok, q.options[answers[i]], kind || 'exam');
            }
        });
        if (kind === 'mission' && S.mission && S.mission.date === todayStr()) {
            const doneSet = new Set(S.mission.done || []);
            qs.forEach(q => { if (typeof q.__bankIndex === 'number') doneSet.add(q.__bankIndex); });
            S.mission.done = [...doneSet].filter(i => S.mission.ids.includes(i));
            if (S.mission.done.length >= S.mission.ids.length && !S.mission.bonus) {
                S.mission.bonus = 1; S.points += 30; awardBadge('mission');
                toast('أكملت مهمة اليوم! +30 نقطة 🎉');
            }
        }
        if (kind !== 'mistakes' && kind !== 'mission' && kind !== 'random') {
            S.exams.push({ title: title || 'اختبار', score, total: qs.length,
                           percent: qs.length ? Math.round(score / qs.length * 100) : 0, date: todayStr() });
            if (S.exams.length > 30) S.exams = S.exams.slice(-30);
        }
        checkBadges(); save(); renderCard();
    };

    function seededRand(seedStr) {
        let h = 2166136261;
        for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
        return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) / 4294967296); };
    }
    function dailyIndex() {
        const rnd = seededRand('daily-' + todayStr());
        return Math.floor(rnd() * questionsBank.length);
    }
    // ترتيب عرض خيارات سؤال اليوم: خلط ثابت لليوم نفسه عند كل الطلاب،
    // حتى لا يكون موضع الإجابة الصحيحة متوقعًا من ترتيبها الأصلي في البنك.
    function dailyOrder(q, idx) {
        const order = q.options.map((_, i) => i);
        const rnd = seededRand('daily-options-' + todayStr() + '-' + idx);
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(rnd() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        return order;
    }
    function weakLessons() {
        const agg = {};
        Object.entries(S.answered).forEach(([idx, a]) => {
            const q = questionsBank[Number(idx)]; if (!q) return;
            const key = (q.subject || '') + '|' + (q.lesson || '');
            if (!agg[key]) agg[key] = { subject: q.subject, lesson: q.lesson, material: materialOf(q), correct: 0, total: 0 };
            agg[key].total++; if (a.c) agg[key].correct++;
        });
        return Object.values(agg).filter(x => x.total >= 2)
            .map(x => Object.assign(x, { pct: Math.round(x.correct / x.total * 100) }))
            .sort((a, b) => a.pct - b.pct || b.total - a.total);
    }
    function ensureMission() {
        const t = todayStr();
        if (S.mission && S.mission.date === t && S.mission.ids.length) return S.mission;
        const ids = [];
        const push = i => { if (i >= 0 && !ids.includes(i) && ids.length < 10) ids.push(i); };
        S.mistakes.slice(0, 6).forEach(push);
        const weak = weakLessons().slice(0, 3);
        weak.forEach(w => {
            questionsBank.forEach((q, i) => {
                if (q.subject === w.subject && q.lesson === w.lesson && !S.answered[i]) push(i);
            });
        });
        const rnd = seededRand('mission-' + t);
        let guard = 0;
        while (ids.length < 10 && guard++ < 500) push(Math.floor(rnd() * questionsBank.length));
        S.mission = { date: t, ids, done: [], bonus: 0 };
        save();
        return S.mission;
    }

    window.__openMistakes = function () {
        if (!S.mistakes.length) { toast('دفتر أخطائك فاضي، أحسنت! 🎉'); return; }
        window.__launchCustomQuestions(S.mistakes.map(i => questionsBank[i]), '📓 تدريب دفتر أخطائي', 'mistakes');
    };
    window.__openMission = function () {
        const m = ensureMission();
        const remaining = m.ids.filter(i => !(m.done || []).includes(i));
        const list = (remaining.length ? remaining : m.ids).map(i => questionsBank[i]);
        window.__launchCustomQuestions(list, '🎯 مهمة اليوم', 'mission');
    };
    window.__trainWeakLesson = function (material, subject, lesson) {
        const matBtn = [...document.querySelectorAll('#material-filters .filter-btn')]
            .find(b => b.textContent.trim().includes(material));
        if (matBtn) filterByMaterial(material, matBtn);
        const courseBtn = [...document.querySelectorAll('#course-filters .filter-btn')]
            .find(b => b.textContent.trim() === subject);
        if (courseBtn) filterQuestions(subject, courseBtn);
        const lessonBtn = [...document.querySelectorAll('.lesson-btn')]
            .find(b => b.textContent.trim().startsWith(lesson));
        if (lessonBtn) filterByLesson(lesson, lessonBtn);
        const qc = document.getElementById('questions-container');
        if (qc) qc.scrollIntoView({ behavior: 'smooth' });
    };
    window.__answerDaily = function (optIdx) {
        const t = todayStr();
        if (S.daily && S.daily.date === t) return;
        const idx = dailyIndex();
        const q = questionsBank[idx];
        const originalIdx = dailyOrder(q, idx)[optIdx];
        const ok = originalIdx === q.correctIndex;
        S.daily = { date: t, idx, correct: ok, sel: originalIdx };
        if (ok) S.points += 20;
        record(idx, ok, q.options[originalIdx], 'daily');
        save(); renderCard();
    };
    window.__resetProgress = function () {
        if (!confirm('متأكد؟ هتتصفر نقاطك ودفتر أخطائك وكل تقدمك المحفوظ على الجهاز ده.')) return;
        S = blank(); save(); renderCard();
        if (typeof renderQuestions === 'function') renderQuestions();
        toast('اتصفر تقدمك، بداية جديدة! 🌱');
    };

    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function renderCard() {
        const host = document.getElementById('motivation-card');
        if (!host) return;
        const lv = levelOf(S.points);
        const answeredCount = Object.keys(S.answered).length;
        const correct = correctDistinct();
        const pct = answeredCount ? Math.round(correct / answeredCount * 100) : 0;
        const toNext = lv.next ? (lv.next.min - S.points) : 0;
        const progressPct = lv.next
            ? Math.min(100, Math.round((S.points - lv.cur.min) / (lv.next.min - lv.cur.min) * 100)) : 100;
        const mission = ensureMission();
        const missionDone = (mission.done || []).length;
        const weak = weakLessons().slice(0, 5);
        const dIdx = dailyIndex();
        const dq = questionsBank[dIdx];
        const dailyDone = S.daily && S.daily.date === todayStr();
        const dailyHtml = dailyDone
            ? `<div style="background:${S.daily.correct ? '#f0fdf4' : '#fef2f2'};border:1px solid ${S.daily.correct ? '#86efac' : '#fca5a5'};border-radius:10px;padding:12px;">
                 <strong>سؤال اليوم:</strong> ${S.daily.correct ? 'أجبت صح ✅ +20 نقطة' : 'أجبت خطأ ❌'}<br>
                 <span style="color:#334155;">الإجابة الصحيحة: <strong>${esc(dq.options[dq.correctIndex])}</strong></span><br>
                 <div class="blue-explanation" data-explanation="${esc(dq.explanation || '')}" style="font-size:.9rem;color:#475569;">💡 الشرح: ${esc(dq.explanation || '')}</div></div>`
            : `<div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:12px;">
                 <strong>⭐ سؤال اليوم</strong> <span style="color:#92400e;font-size:.85rem;">(${esc(dq.subject)} - ${esc(dq.lesson || '')} · إجابة صحيحة = +20 نقطة)</span>
                 <div style="margin:8px 0;font-weight:bold;">${typeof formatMathText === 'function' ? formatMathText(dq.question) : esc(dq.question)}</div>
                 ${dq.image ? `<div style="text-align:center;margin:8px 0;"><img src="${dq.image}" alt="${esc(dq.alt || 'رسم توضيحي للسؤال')}" loading="lazy" style="max-width:100%;height:auto;border-radius:12px;border:1px solid #e2e8f0;"></div>` : ''}
                 ${dailyOrder(dq, dIdx).map((originalIdx, i) => `<button onclick="__answerDaily(${i})" style="display:block;width:100%;text-align:right;padding:9px 12px;margin-bottom:7px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;">${typeof formatMathText === 'function' ? formatMathText(dq.options[originalIdx]) : esc(dq.options[originalIdx])}</button>`).join('')}
               </div>`;
        const weakHtml = weak.length
            ? weak.map(w => {
                const color = w.pct >= 70 ? '#16a34a' : w.pct >= 50 ? '#f59e0b' : '#dc2626';
                return `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 12px;margin-bottom:7px;">
                    <span><strong>${esc(w.subject)}</strong> - ${esc(w.lesson)} <span style="color:${color};font-weight:bold;">${w.pct}%</span> <span style="color:#64748b;font-size:.85rem;">(${w.correct}/${w.total})</span></span>
                    <button onclick="__trainWeakLesson('${esc(w.material)}','${esc(w.subject)}','${esc(w.lesson)}')" style="background:#0284c7;color:#fff;border:none;padding:6px 14px;border-radius:16px;font-weight:bold;cursor:pointer;font-family:inherit;">تدرب عليه</button></div>`;
              }).join('')
            : '<div style="color:#64748b;">جاوب على أسئلة أكتر وهنقولك أضعف دروسك هنا عشان تركز عليها.</div>';
        const badgesHtml = BADGES.map(b => {
            const got = S.badges.includes(b.id);
            return `<span title="${esc(b.desc)}" style="display:inline-block;margin:3px;padding:5px 11px;border-radius:16px;font-size:.85rem;font-weight:bold;${got ? 'background:#fef9c3;border:1px solid #eab308;color:#854d0e;' : 'background:#f1f5f9;border:1px solid #e2e8f0;color:#94a3b8;'}">${b.icon} ${esc(b.name)}</span>`;
        }).join('');
        host.innerHTML = `
        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:18px;margin:18px 0;box-shadow:0 2px 10px rgba(0,0,0,.05);">
            <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;">
                <h2 style="margin:0;color:#2563EB;font-size:1.25rem;">🏆 تقدمي وتحفيزي</h2>
                <a href="${WHATSAPP_URL}" target="_blank" rel="noopener" style="background:#25D366;color:#fff;text-decoration:none;padding:9px 18px;border-radius:20px;font-weight:bold;">💬 تواصل معنا</a>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-top:10px;font-weight:bold;color:#1e293b;">
                <span>⭐ ${S.points} نقطة · ${lv.cur.name} · 🔥 ${S.streak.count} يوم · ⭐ سؤال اليوم: ${dailyDone ? 'تم ✅' : 'جاهز'}</span>
                <button id="motivation-toggle" onclick="__toggleMotivationCard()" style="background:#2563EB;color:#fff;border:none;padding:8px 18px;border-radius:18px;font-weight:bold;cursor:pointer;font-family:inherit;">${S.cardCollapsed ? 'فتح التفاصيل ▼' : 'طي الكارت ▲'}</button>
            </div>
            <div id="motivation-body" style="display:${S.cardCollapsed ? 'none' : 'block'};">
            <div style="display:flex;flex-wrap:wrap;gap:14px;margin:14px 0;font-weight:bold;color:#1e293b;">
                <span>⭐ النقاط: <strong id="mot-points">${S.points}</strong></span>
                <span>المستوى: ${lv.cur.name}</span>
                <span>🔥 سلسلة الأيام: ${S.streak.count}</span>
                <span>✅ إجابات صحيحة: ${correct} من ${answeredCount} (${pct}%)</span>
                <span>📓 دفتر أخطائي: <strong id="mot-mistakes-count">${S.mistakes.length}</strong></span>
            </div>
            <div style="background:#e2e8f0;border-radius:999px;height:12px;overflow:hidden;margin-bottom:6px;">
                <div style="background:linear-gradient(90deg,#2563EB,#0284c7);height:100%;width:${progressPct}%;"></div>
            </div>
            <div style="color:#64748b;font-size:.88rem;margin-bottom:14px;">${lv.next ? 'باقي ' + toNext + ' نقطة على مستوى ' + lv.next.name : 'وصلت لأعلى مستوى 👑'}</div>
            ${dailyHtml}
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0;">
                <button onclick="__openMission()" style="background:#1D4ED8;color:#fff;border:none;padding:11px 20px;border-radius:20px;font-weight:bold;cursor:pointer;font-family:inherit;">🎯 مهمة اليوم (${missionDone}/${mission.ids.length})${missionDone >= mission.ids.length ? ' ✅' : ''}</button>
                <button onclick="__openMistakes()" style="background:#dc2626;color:#fff;border:none;padding:11px 20px;border-radius:20px;font-weight:bold;cursor:pointer;font-family:inherit;">📓 دفتر أخطائي (${S.mistakes.length})</button>
                <button onclick="__resetProgress()" style="background:#e2e8f0;color:#334155;border:none;padding:11px 16px;border-radius:20px;font-weight:bold;cursor:pointer;font-family:inherit;">تصفير تقدمي</button>
            </div>
            <h3 style="margin:14px 0 8px;color:#1E40AF;">🎯 دقتك في كل مادة</h3>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">${['أحياء','كيمياء','فيزياء','رياضيات'].map(m => { const st = (S.trainingStats || {})[m]; const pct = st && st.total ? Math.round(st.correct / st.total * 100) : null; const color = pct === null ? '#94a3b8' : pct >= 70 ? '#16a34a' : pct >= 50 ? '#f59e0b' : '#dc2626'; return '<span style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:8px 14px;font-weight:bold;">' + m + ': <span style="color:' + color + ';">' + (pct === null ? 'لسه ما اتدربتش' : pct + '%') + '</span>' + (st && st.total ? ' <span style="color:#64748b;font-size:.85rem;">(' + st.correct + '/' + st.total + ')</span>' : '') + '</span>'; }).join('')}</div>
            <div style="color:#64748b;font-size:.85rem;margin-top:6px;">الدقة من أول إجابة تدريب لكل سؤال، ومش بتتضخم من دفتر الأخطاء أو مهمة اليوم.</div>
            <h3 style="margin:14px 0 8px;color:#1E40AF;">📉 أضعف دروسي</h3>
            ${weakHtml}
            <h3 style="margin:16px 0 8px;color:#854d0e;">🎖️ شاراتي</h3>
            <div>${badgesHtml}</div>
            </div>
        </div>`;
    }
    window.__toggleMotivationCard = function () {
        S.cardCollapsed = !S.cardCollapsed;
        save(); renderCard();
    };
    window.__renderMotivation = renderCard;

    function init() {
        if (document.getElementById('motivation-card')) { renderCard(); return; }
        const controls = document.querySelector('.controls-card');
        if (!controls) return;
        const div = document.createElement('div');
        div.id = 'motivation-card';
        controls.parentNode.insertBefore(div, controls.nextSibling);
        renderCard();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
