// مزايا بلو الجديدة (نسخة اختبار): شرح صوتي، حل خطوة خطوة، أسئلة يومية
// لكل مادة، سؤال عشوائي، محاكي سريع، واسم أول اختياري.
// تنفيذ أصلي بهوية بلو؛ لا يغيّر أي سؤال أو مفتاح أو شرح.
(function () {
    'use strict';
    const MATERIALS = ['أحياء', 'كيمياء', 'فيزياء', 'رياضيات'];
    const DAILY_KEY = 'blue_daily4_v1';
    const NAME_KEY = 'blue_first_name_v1';
    const QUICK_BEST_KEY = 'blue_quick_best_v1';

    function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function todayStr() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function seededRand(seedStr) {
        let h = 2166136261;
        for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
        return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) / 4294967296); };
    }
    function fmt(t) { return (typeof formatMathText === 'function') ? formatMathText(t) : esc(t); }

    // ---------- تحويل النص لصيغة قابلة للنطق ----------
    const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₙ': ' إن ', '₊': ' موجب ', '₋': ' سالب ' };
    const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': ' موجب ', '⁻': ' سالب ' };
    function speechText(raw) {
        let t = String(raw || '').replace(/<[^>]*>/g, ' ');
        t = t.replace(/[₀-₉ₙ₊₋]/g, c => SUB[c] || c);
        const units = [
            [/\bm\/s²/g, ' متر لكل ثانية تربيع '], [/\bm\/s\b/g, ' متر لكل ثانية '],
            [/\bkm\/h\b/g, ' كيلومتر لكل ساعة '], [/\bkg\b/g, ' كيلوجرام '],
            [/\bcm\b/g, ' سنتيمتر '], [/\bmm\b/g, ' مليمتر '], [/\bkm\b/g, ' كيلومتر '],
            [/\bHz\b/g, ' هرتز '], [/\bPa\b/g, ' باسكال '], [/\bmol\b/g, ' مول '],
            [/\bDNA\b/g, ' دي إن إيه '], [/\bRNA\b/g, ' آر إن إيه '],
            [/\bATP\b/g, ' إيه تي بي '], [/\bpH\b/g, ' بي إتش ']
        ];
        units.forEach(([re, rep]) => { t = t.replace(re, rep); });
        t = t.replace(/([0-9A-Za-z\)\]])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, a, s) =>
            a + ' أس ' + s.split('').map(c => SUP[c]).join(''));
        t = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, c => ' ' + (SUP[c] || c) + ' ');
        t = t.replace(/√/g, ' الجذر التربيعي لـ ')
            .replace(/π/g, ' باي ')
            .replace(/≤/g, ' أصغر من أو يساوي ')
            .replace(/≥/g, ' أكبر من أو يساوي ')
            .replace(/≠/g, ' لا يساوي ')
            .replace(/≈/g, ' يساوي تقريبًا ')
            .replace(/→/g, ' يؤدي إلى ')
            .replace(/×/g, ' في ')
            .replace(/÷/g, ' على ')
            .replace(/=/g, ' يساوي ')
            .replace(/\+/g, ' زائد ')
            .replace(/°\s*C/g, ' درجة مئوية ')
            .replace(/°/g, ' درجة ')
            .replace(/%/g, ' بالمئة ')
            .replace(/\^/g, ' أس ')
            .replace(/_/g, ' ')
            .replace(/[()\[\]{}]/g, ' ')
            .replace(/\s+/g, ' ').trim();
        return t;
    }

    window.__blueSpeechText = speechText;
    // ---------- الشرح الصوتي ----------
    // صوت الشرح رجل عربي في كل المسارات بطلب أحمد: الأونلاين أولًا
    // بصوت مذكر (ResponsiveVoice بمعامل gender=male؛ تحققنا فعليًا أن
    // تردده الأساسي نحو 134Hz مقابل نحو 205Hz لصوت جوجل/الافتراضي،
    // فأزلنا مصدر جوجل لأنه مؤنث)، وإن فشل الأونلاين فصوت الجهاز إن
    // ظهر فيه صوت عربي مذكر معروف الاسم، وإلا رسالة تشخيص. حدود
    // الخدمة: خارجية بلا مفتاح، تحتاج إنترنت، ونص الشرح يُرسل إليها،
    // وقد تتوقف أو تُحظر مستقبلًا؛ ويبقى الشرح المكتوب متاحًا دائمًا.
    let speakingBtn = null;
    let speechSeq = 0;
    let activeAudio = null;
    let activeSource = null;
    let sharedAudioEl = null;
    function safeVoices() {
        try { return (window.speechSynthesis.getVoices() || []).slice(); }
        catch (e) { return []; }
    }
    function isArabicVoice(v) {
        return /^ar([-_]|$)/i.test(String(v.lang || '').trim()) ||
            /arabic|العربية/i.test(String(v.name || ''));
    }
    function findArabicVoice(voices) {
        return voices.find(isArabicVoice) || null;
    }
    // صوت جهاز مذكر فقط: اسم يدل على الذكورة أو أسماء أصوات عربية
    // مذكرة معروفة؛ الصوت العربي مجهول الجنس لا يُستخدم حتى لا يخرج
    // الشرح بصوت مؤنث، ويُترك للأونلاين المذكر.
    const MALE_VOICE_RE = /\bmale\b|\bman\b|ذكر|رجل|naayf|hamed|shakir|tarik|tarek|salim|jamal|zayd|maged|majed|khalid|omar|youssef|yusuf|karim|nasser|fares|bassel|rami/i;
    const FEMALE_VOICE_RE = /\bfemale\b|\bwoman\b|أنثى|امرأة|hoda|salma|amina|zeina|hala|laila|layla|mariam|maryam|fatima|noura|reem|sara|huda|rania|dina/i;
    function findArabicMaleVoice(voices) {
        return voices.find(v => isArabicVoice(v) &&
            MALE_VOICE_RE.test(String(v.name || '')) &&
            !FEMALE_VOICE_RE.test(String(v.name || ''))) || null;
    }
    window.__blueFindArabicMaleVoice = findArabicMaleVoice;
    // انتظر voiceschanged أو ظهور صوت عربي، بمهلة معقولة، مع فحص دوري
    // لأن بعض الويب فيو لا يطلق الحدث أصلًا.
    function waitForArabicVoice(timeoutMs) {
        return new Promise(resolve => {
            const synth = window.speechSynthesis;
            let voices = safeVoices();
            let voice = findArabicVoice(voices);
            if (voice) { resolve({ voice, voices }); return; }
            let done = false;
            const finish = () => {
                if (done) return; done = true;
                clearTimeout(timer); clearInterval(poll);
                if (synth.removeEventListener) synth.removeEventListener('voiceschanged', check);
                else if (synth.onvoiceschanged === check) synth.onvoiceschanged = null;
                voices = safeVoices();
                resolve({ voice: findArabicVoice(voices), voices });
            };
            const check = () => {
                voices = safeVoices();
                if (findArabicVoice(voices)) finish();
            };
            const timer = setTimeout(finish, timeoutMs);
            const poll = setInterval(check, 150);
            if (synth.addEventListener) synth.addEventListener('voiceschanged', check);
            else synth.onvoiceschanged = check;
            check();
        });
    }
    function resetSpeechBtn(btn) {
        if (speakingBtn === btn) speakingBtn = null;
        if (btn) btn.textContent = '🔊 اسمع الشرح';
    }
    function stopSpeech() {
        speechSeq++; // إلغاء أي محاولة ما زالت تنتظر تحميل الأصوات
        try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
        if (activeAudio) {
            try { activeAudio.pause(); activeAudio.removeAttribute('src'); activeAudio.load(); } catch (e) {}
            activeAudio = null;
        }
        if (activeSource) {
            try { activeSource.onended = null; activeSource.stop(); } catch (e) {}
            activeSource = null;
        }
        resetSpeechBtn(speakingBtn);
    }
    window.__blueStopSpeech = stopSpeech;
    // تقطيع النص الطويل أجزاء قصيرة عند حدود الجمل/الفواصل/الكلمات،
    // حتى يبدأ الصوت بسرعة ويعمل الإيقاف فورًا بين الأجزاء.
    function chunkSpeechText(text, maxLen) {
        const max = maxLen || 160;
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return [];
        const sentences = clean.split(/(?<=[.!؟؛])\s+/).filter(Boolean);
        const chunks = [];
        let cur = '';
        const push = () => { if (cur.trim()) chunks.push(cur.trim()); cur = ''; };
        sentences.forEach(s => {
            if (s.length > max) {
                push();
                let rest = s;
                while (rest.length > max) {
                    let cut = Math.max(rest.lastIndexOf('، ', max), rest.lastIndexOf(' ', max));
                    if (cut < 40) cut = max;
                    chunks.push(rest.slice(0, cut).trim());
                    rest = rest.slice(cut).replace(/^،\s*/, '').trim();
                }
                cur = rest;
            } else if ((cur + ' ' + s).trim().length <= max) {
                cur = (cur + ' ' + s).trim();
            } else { push(); cur = s; }
        });
        push();
        return chunks;
    }
    function responsiveMaleTtsUrl(chunk) {
        return 'https://code.responsivevoice.org/getvoice.php?t=' +
            encodeURIComponent(chunk) +
            '&tl=ar&sv=g1&pitch=0.5&rate=0.5&vol=1&gender=male';
    }
    window.__blueChunkSpeechText = chunkSpeechText;
    window.__blueResponsiveMaleTtsUrl = responsiveMaleTtsUrl;
    window.__blueResponsiveTtsUrl = responsiveMaleTtsUrl;
    function speechFailMessage() {
        const proto = (window.location && window.location.protocol) || '';
        if (proto === 'file:') {
            return 'تعذّر تشغيل الصوت الشبكي هنا: عارض المعاينة المحلي على الجهاز قد يحجب الصوت من الإنترنت. جرّب «عينة صوت الشرح» المضمّنة في أعلى المعاينة لسماع صوت الرجل، والتجربة الكاملة لزر «اسمع الشرح» تكون على رابط المنصة الحي HTTPS بعد النشر، أو اقرأ الشرح المكتوب.';
        }
        return 'تعذّر تشغيل الصوت: الصوت الأونلاين بصوت رجل لم يستجب، ولا صوت عربي مذكر متاح على الجهاز. تأكد من الإنترنت أو اقرأ الشرح المكتوب.';
    }
    window.__blueSpeechFailMessage = speechFailMessage;
    // البديل الأونلاين: تشغيل الأجزاء متتابعة بعنصر Audio، مع تحميل
    // الجزء التالي مسبقًا، وإيقاف فوري، وتشخيص بسيط عند الفشل.
    function onlineSpeak(btn, msg, text, seq, onFail) {
        const chunks = chunkSpeechText(text, 160);
        if (!chunks.length) { resetSpeechBtn(btn); return; }
        speakingBtn = btn;
        btn.textContent = '⏳ جاري تجهيز الصوت… اضغط للإيقاف';
        let idx = 0, failed = false;
        const fail = () => {
            if (failed || seq !== speechSeq) return;
            failed = true;
            if (activeAudio) { try { activeAudio.pause(); } catch (e) {} activeAudio = null; }
            if (onFail) { onFail(); return; }
            resetSpeechBtn(btn);
            if (msg) msg.textContent = speechFailMessage();
        };
        // مصادر الصوت المذكر بالترتيب لكل جزء: ResponsiveVoice مباشرة
        // بعنصر صوت واحد معاد استخدامه داخل نفس ضغطة المستخدم، ثم
        // كـ blob (CORS مفتوح عند الخدمة)، ثم WebAudio بعد الجلب،
        // لاحتمال حجب عارض الملف المحلي أيًا من الطرق.
        const sources = [
            c => ({ url: responsiveMaleTtsUrl(c) }),
            c => ({ fetchUrl: responsiveMaleTtsUrl(c) }),
            c => ({ webAudioUrl: responsiveMaleTtsUrl(c) })
        ];
        const playChunk = (srcIdx) => {
            if (seq !== speechSeq || failed) return;
            if (idx >= chunks.length) { activeAudio = null; resetSpeechBtn(btn); return; }
            if (srcIdx >= sources.length) { fail(); return; }
            const spec = sources[srcIdx](chunks[idx]);
            const startAudio = (src, revoke) => {
                if (seq !== speechSeq || failed) { if (revoke) revoke(); return; }
                if (!sharedAudioEl) {
                    sharedAudioEl = document.createElement('audio');
                    sharedAudioEl.setAttribute('playsinline', '');
                    sharedAudioEl.style.display = 'none';
                    if (document.body) document.body.appendChild(sharedAudioEl);
                }
                const audio = sharedAudioEl;
                audio.preload = 'auto';
                audio.src = src;
                activeAudio = audio;
                let settled = false;
                const cleanup = () => { if (revoke) revoke(); };
                audio.onplaying = () => { if (seq === speechSeq) btn.textContent = '⏹ إيقاف الصوت'; };
                audio.onended = () => {
                    if (settled || seq !== speechSeq) return;
                    settled = true; cleanup(); idx++; playChunk(0);
                };
                const tryNext = () => {
                    if (settled || seq !== speechSeq) return;
                    settled = true; cleanup();
                    try { audio.pause(); } catch (e) {}
                    playChunk(srcIdx + 1);
                };
                audio.onerror = tryNext;
                const p = audio.play();
                if (p && p.catch) p.catch(tryNext);
                setTimeout(() => {
                    if (seq === speechSeq && activeAudio === audio && !settled &&
                        audio.paused && !audio.ended && audio.readyState < 2) tryNext();
                }, 7000);
            };
            if (spec.webAudioUrl) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC || typeof fetch === 'undefined') { playChunk(srcIdx + 1); return; }
                fetch(spec.webAudioUrl).then(r => {
                    if (!r.ok) throw new Error('tts ' + r.status);
                    return r.arrayBuffer();
                }).then(buf => {
                    const ctx = new AC();
                    if (ctx.resume) ctx.resume();
                    return ctx.decodeAudioData(buf).then(decoded => ({ ctx, decoded }));
                }).then(({ ctx, decoded }) => {
                    if (seq !== speechSeq || failed) return;
                    const srcNode = ctx.createBufferSource();
                    srcNode.buffer = decoded;
                    srcNode.connect(ctx.destination);
                    activeSource = srcNode;
                    btn.textContent = '⏹ إيقاف الصوت';
                    srcNode.onended = () => {
                        if (seq !== speechSeq || failed) return;
                        activeSource = null; idx++; playChunk(0);
                    };
                    srcNode.start();
                }).catch(() => { if (seq === speechSeq && !failed) playChunk(srcIdx + 1); });
            } else if (spec.fetchUrl) {
                if (typeof fetch === 'undefined') { playChunk(srcIdx + 1); return; }
                fetch(spec.fetchUrl).then(r => {
                    if (!r.ok) throw new Error('tts ' + r.status);
                    return r.blob();
                }).then(blob => {
                    const obj = URL.createObjectURL(blob);
                    startAudio(obj, () => { try { URL.revokeObjectURL(obj); } catch (e) {} });
                }).catch(() => { if (seq === speechSeq && !failed) playChunk(srcIdx + 1); });
            } else {
                startAudio(spec.url, null);
            }
        };
        playChunk(0);
    }
    // صوت الجهاز احتياطيًا فقط إن ظهر صوت عربي مذكر معروف؛ فإن فشل
    // قبل أن يبدأ أو لم يوجد، تظهر رسالة التشخيص.
    function deviceMaleSpeak(btn, msg, text, seq) {
        if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
            resetSpeechBtn(btn);
            if (msg) msg.textContent = speechFailMessage();
            return;
        }
        const voice = findArabicMaleVoice(safeVoices());
        if (!voice) {
            resetSpeechBtn(btn);
            if (msg) msg.textContent = speechFailMessage();
            return;
        }
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voice.lang || 'ar-SA';
        u.voice = voice;
        u.rate = 0.95;
        u.pitch = 0.9;
        let started = false, settled = false;
        const fail = () => {
            if (settled || seq !== speechSeq) return;
            settled = true;
            resetSpeechBtn(btn);
            if (!started && msg) msg.textContent = speechFailMessage();
        };
        u.onstart = function () {
            started = true;
            if (seq === speechSeq) btn.textContent = '⏹ إيقاف الصوت';
        };
        u.onend = function () {
            settled = true;
            if (seq === speechSeq) resetSpeechBtn(btn);
        };
        u.onerror = function (ev) {
            const err = ev && ev.error ? String(ev.error) : '';
            if (err === 'canceled' || err === 'interrupted') {
                settled = true;
                if (seq === speechSeq) resetSpeechBtn(btn);
                return;
            }
            fail();
        };
        btn.textContent = '⏹ إيقاف الصوت';
        try {
            window.speechSynthesis.speak(u);
        } catch (e) {
            fail();
            return;
        }
        setTimeout(() => {
            if (settled || started || seq !== speechSeq) return;
            let active = false;
            try { active = !!(window.speechSynthesis.speaking || window.speechSynthesis.pending); } catch (e) {}
            if (!active) fail();
        }, 3000);
    }
    window.__blueSpeak = function (btn) {
        const host = btn.closest('[data-blue-explain]');
        const msg = host ? host.querySelector('.blue-speech-msg') : null;
        if (speakingBtn === btn) { stopSpeech(); return; }
        stopSpeech();
        const seq = ++speechSeq;
        const text = speechText(host ? host.getAttribute('data-blue-explain') : '');
        if (msg) msg.textContent = '';
        if (!text) return;
        // الأونلاين المذكر أولًا وداخل نفس الضغطة؛ أي انتظار قبل
        // play() قد يُضيّع إذن التشغيل في الويب فيو. وعند فشله
        // ننتقل لصوت الجهاز المذكر إن وُجد.
        onlineSpeak(btn, msg, text, seq, () => deviceMaleSpeak(btn, msg, text, seq));
    };
    if ('speechSynthesis' in window) {
        // تسخين قائمة الأصوات مبكرًا؛ بعض المحركات لا تحمّلها إلا عند الطلب.
        try { window.speechSynthesis.getVoices(); } catch (e) {}
        if (window.speechSynthesis.addEventListener) {
            window.speechSynthesis.addEventListener('voiceschanged', function () { /* تُقرأ الأصوات عند الضغط */ });
        }
    }

    // ---------- الحل خطوة خطوة ----------
    function splitSteps(text) {
        let t = String(text || '').replace(/\s+/g, ' ').trim();
        if (!t) return [];
        let parts = t.split(/(?<=[.!؟؛])\s+/).map(s => s.trim()).filter(Boolean);
        const out = [];
        parts.forEach(p => {
            // تقسيم الجمل الطويلة عند روابط التسلسل دون حذف أي كلمة
            const sub = p.split(/(?=(?:،\s*)?(?:ثم|لذلك|إذن|وبالتالي|فيكون|فنحصل)\s)/)
                .map(s => s.replace(/^،\s*/, '').trim()).filter(Boolean);
            sub.forEach(s => out.push(s));
        });
        if (out.length === 1 && out[0].length > 90) {
            const byComma = out[0].split(/،\s*/).map(s => s.trim()).filter(Boolean);
            if (byComma.length > 1) return byComma;
        }
        return out;
    }
    window.__blueSteps = function (btn) {
        const host = btn.closest('[data-blue-explain]');
        if (!host) return;
        let box = host.querySelector('.blue-steps');
        if (!box) {
            box = document.createElement('div');
            box.className = 'blue-steps';
            box.style.cssText = 'margin-top:10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;';
            host.appendChild(box);
        }
        const steps = splitSteps(host.getAttribute('data-blue-explain'));
        box.innerHTML = '<strong style="color:#1E40AF;">🪜 الحل خطوة خطوة</strong>' +
            steps.map((s, i) =>
                `<div class="blue-step" style="display:none;margin-top:8px;line-height:1.8;"><span style="display:inline-block;background:#2563EB;color:#fff;border-radius:50%;width:24px;height:24px;line-height:24px;text-align:center;font-weight:bold;margin-left:6px;">${i + 1}</span>${fmt(s)}</div>`
            ).join('') +
            '<button onclick="__blueSteps(this)" style="margin-top:10px;background:#e0f2fe;color:#075985;border:none;padding:7px 16px;border-radius:16px;font-weight:bold;cursor:pointer;font-family:inherit;">↻ إعادة الخطوات</button>';
        const items = box.querySelectorAll('.blue-step');
        items.forEach((el, i) => setTimeout(() => { el.style.display = 'block'; }, 350 * (i + 1)));
    };

    // تركيب أزرار الصوت والخطوات على أي صندوق شرح ظاهر
    function enhance(el, text) {
        if (!el || el.querySelector(':scope > .blue-explain-tools')) return;
        el.setAttribute('data-blue-explain', text);
        const tools = document.createElement('div');
        tools.className = 'blue-explain-tools';
        tools.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';
        tools.innerHTML =
            '<button onclick="__blueSpeak(this)" style="background:#2563EB;color:#fff;border:none;padding:8px 18px;border-radius:18px;font-weight:bold;cursor:pointer;font-family:inherit;">🔊 اسمع الشرح</button>' +
            '<button onclick="__blueSteps(this)" style="background:#0284c7;color:#fff;border:none;padding:8px 18px;border-radius:18px;font-weight:bold;cursor:pointer;font-family:inherit;">🪜 الحل خطوة خطوة</button>' +
            '<span class="blue-speech-msg" style="color:#b45309;font-size:.9rem;line-height:1.7;"></span>';
        el.appendChild(tools);
    }
    function scanExplanations(root) {
        (root || document).querySelectorAll('.explanation-box.show, .blue-explanation').forEach(el => {
            const text = el.getAttribute('data-explanation') ||
                el.textContent.replace(/^\s*(💡\s*)?(التوضيح العلمي|الشرح)\s*:\s*/, '').trim();
            if (text) enhance(el, text);
        });
    }
    const observer = new MutationObserver(muts => {
        let need = false;
        muts.forEach(m => {
            if (m.type === 'attributes' && m.target.classList && m.target.classList.contains('explanation-box')) need = true;
            if (m.type === 'childList' && m.addedNodes.length) need = true;
        });
        if (need) scanExplanations(document);
    });

    // ---------- أسئلة اليوم الأربع ----------
    function dailyState() {
        let s;
        try { s = JSON.parse(localStorage.getItem(DAILY_KEY) || '{}'); } catch (e) { s = {}; }
        if (s.date !== todayStr()) s = { date: todayStr(), answers: {} };
        return s;
    }
    function saveDaily(s) { try { localStorage.setItem(DAILY_KEY, JSON.stringify(s)); } catch (e) {} }
    function dailyIndexFor(material) {
        const pool = [];
        questionsBank.forEach((q, i) => { if (materialOf(q) === material) pool.push(i); });
        if (!pool.length) return -1;
        const rnd = seededRand('blue-daily-' + todayStr() + '-' + material);
        return pool[Math.floor(rnd() * pool.length)];
    }
    function dailyOrderFor(q, idx, material) {
        const order = q.options.map((_, i) => i);
        const rnd = seededRand('blue-daily-options-' + todayStr() + '-' + material + '-' + idx);
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(rnd() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        return order;
    }
    window.__answerDaily4 = function (material, optPos) {
        const s = dailyState();
        if (s.answers[material]) return;
        const idx = dailyIndexFor(material);
        const q = questionsBank[idx];
        const originalIdx = dailyOrderFor(q, idx, material)[optPos];
        const ok = originalIdx === q.correctIndex;
        s.answers[material] = { idx, correct: ok, sel: originalIdx };
        saveDaily(s);
        if (typeof window.__motivationRecord === 'function') {
            window.__motivationRecord(idx, ok, q.options[originalIdx], 'daily4');
        }
        if (ok && typeof window.__addPoints === 'function') window.__addPoints(20);
        renderFeatures();
    };
    function daily4Html() {
        const s = dailyState();
        return MATERIALS.map(material => {
            const idx = dailyIndexFor(material);
            if (idx < 0) return '';
            const q = questionsBank[idx];
            const done = s.answers[material];
            if (done) {
                return `<div style="background:${done.correct ? '#f0fdf4' : '#fef2f2'};border:1px solid ${done.correct ? '#86efac' : '#fca5a5'};border-radius:10px;padding:12px;margin-bottom:10px;">
                    <strong>⭐ سؤال ${material} اليومي:</strong> ${done.correct ? 'أجبت صح ✅ +20 نقطة' : 'أجبت خطأ ❌'}<br>
                    <span style="color:#334155;">الإجابة الصحيحة: <strong>${fmt(q.options[q.correctIndex])}</strong></span>
                    <div class="blue-explanation" data-explanation="${esc(q.explanation || '')}" style="margin-top:6px;font-size:.92rem;color:#475569;">💡 الشرح: ${fmt(q.explanation || '')}</div>
                </div>`;
            }
            return `<div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:12px;margin-bottom:10px;">
                <strong>⭐ سؤال ${material} اليومي</strong> <span style="color:#92400e;font-size:.85rem;">(${esc(q.subject)} - ${esc(q.lesson || '')} · صح = +20 نقطة، ضعف التدريب)</span>
                <div style="margin:8px 0;font-weight:bold;">${fmt(q.question)}</div>
                ${q.image ? `<div style="text-align:center;margin:8px 0;"><img src="${q.image}" alt="${esc(q.alt || 'رسم توضيحي للسؤال')}" loading="lazy" style="max-width:100%;height:auto;border-radius:12px;border:1px solid #e2e8f0;"></div>` : ''}
                ${dailyOrderFor(q, idx, material).map((originalIdx, i) =>
                    `<button onclick="__answerDaily4('${material}', ${i})" style="display:block;width:100%;text-align:right;padding:9px 12px;margin-bottom:7px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;">${fmt(q.options[originalIdx])}</button>`).join('')}
            </div>`;
        }).join('');
    }

    // ---------- سؤال عشوائي ومحاكي سريع ----------
    window.__randomQuestion = function () {
        let material = 'all';
        try { material = currentMaterial || 'all'; } catch (e) { material = 'all'; }
        const pool = questionsBank.filter(q => material === 'all' || materialOf(q) === material);
        if (!pool.length) return;
        const q = pool[Math.floor(Math.random() * pool.length)];
        window.__launchCustomQuestions([q],
            '🎲 سؤال عشوائي' + (material === 'all' ? '' : ' من ' + material), 'random');
    };
    window.__quickSimulator = function () {
        let picked = [];
        MATERIALS.forEach(material => {
            const pool = questionsBank.filter(q => materialOf(q) === material).slice();
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [pool[i], pool[j]] = [pool[j], pool[i]];
            }
            picked = picked.concat(pool.slice(0, 3));
        });
        for (let i = picked.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [picked[i], picked[j]] = [picked[j], picked[i]];
        }
        window.__launchCustomQuestions(picked, '⚡ محاكي سريع: 12 سؤالًا في 12 دقيقة', 'quick', 12);
    };
    function quickBest() {
        try { return JSON.parse(localStorage.getItem(QUICK_BEST_KEY) || 'null'); } catch (e) { return null; }
    }

    // ---------- الاسم الأول الاختياري ----------
    window.__saveFirstName = function () {
        const inp = document.getElementById('blue-first-name');
        const name = inp ? inp.value.trim().slice(0, 30) : '';
        try {
            if (name) localStorage.setItem(NAME_KEY, name);
            else localStorage.removeItem(NAME_KEY);
        } catch (e) {}
        renderFeatures();
    };

    function renderFeatures() {
        let host = document.getElementById('blue-features-card');
        if (!host) {
            const mot = document.getElementById('motivation-card');
            if (!mot) return;
            host = document.createElement('div');
            host.id = 'blue-features-card';
            mot.parentNode.insertBefore(host, mot.nextSibling);
        }
        let name = '';
        try { name = localStorage.getItem(NAME_KEY) || ''; } catch (e) {}
        const best = quickBest();
        const s = dailyState();
        const doneCount = Object.keys(s.answers).length;
        host.innerHTML = `
        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:18px;margin:18px 0;box-shadow:0 2px 10px rgba(0,0,0,.05);">
            <h2 style="margin:0 0 6px;color:#2563EB;font-size:1.25rem;">✨ جديد في بلو${name ? ' يا ' + esc(name) : ''}</h2>
            <div style="color:#475569;line-height:1.8;margin-bottom:12px;">بعد كل إجابة هتلاقي «اسمع الشرح» و«الحل خطوة خطوة». وده سؤال يومي لكل مادة بنقاط مضاعفة (${doneCount}/4 النهاردة).</div>
            ${daily4Html()}
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0;">
                <button onclick="__quickSimulator()" style="background:#1D4ED8;color:#fff;border:none;padding:11px 20px;border-radius:20px;font-weight:bold;cursor:pointer;font-family:inherit;">⚡ محاكي سريع 12 سؤالًا / 12 دقيقة${best ? ' · أفضل نتيجة ' + best.score + '/' + best.total : ''}</button>
                <button onclick="__randomQuestion()" style="background:#0284c7;color:#fff;border:none;padding:11px 20px;border-radius:20px;font-weight:bold;cursor:pointer;font-family:inherit;">🎲 سؤال عشوائي</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:#475569;">
                <span>اسمك الأول (اختياري، بيتحفظ على جهازك بس):</span>
                <input id="blue-first-name" type="text" value="${esc(name)}" placeholder="اكتب اسمك الأول" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:16px;font-family:inherit;">
                <button onclick="__saveFirstName()" style="background:#e0f2fe;color:#075985;border:none;padding:8px 16px;border-radius:16px;font-weight:bold;cursor:pointer;font-family:inherit;">حفظ</button>
            </div>
        </div>`;
        scanExplanations(host);
    }
    window.__renderBlueFeatures = renderFeatures;

    function init() {
        renderFeatures();
        scanExplanations(document);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
