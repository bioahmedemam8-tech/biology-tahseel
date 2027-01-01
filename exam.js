(function() {
    const TEACHER_PIN = "2026";
    const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/AKfycbwn0rjUKvXuow5P1D1TmZT7fUKX32BGXR1H1EInH9F0W81HA3zF980NqLHD71Jk5VaRSA/exec";
    const GOOGLE_DRIVE_SHEET_SEARCH = "https://docs.google.com/spreadsheets/u/0/";

    let examQuestions = [];
    let currentExamIndex = 0;
    let userAnswers = [];
    let examTimer = null;
    let timeRemaining = 0;
    let isUntimedExam = false;
    let studentInfo = { name: "", school: "" };
    let activeExamTitle = "اختبار تحصيلي ذاتي";
    let selectedForExam = new Set();
    let selfSelectedLessons = new Set();
    let lastWrongQuestions = [];
    let teacherSelectedLessons = new Set();
    let teacherCurrentFilteredIndices = [];
    let lastGeneratedUrl = "";
    let isComprehensiveExam = false;
    let examKind = 'exam';
    let examFinished = false;

    // === formatMathText:start ===
    // Lightweight math display formatter. Input is plain text from the question
    // bank; output is safe HTML. The original text is HTML-escaped FIRST, then
    // math transforms are applied, so tags in the data can never be injected.
    // Sole exception, preserved deliberately: an exact <span dir="ltr">...</span>
    // (no other attributes, non-nested) is kept as a direction wrapper, while
    // its inner text is still escaped and formatted. Any other tag/attribute
    // (e.g. <span dir="ltr" onclick=...>) is escaped like everything else.
    // Note: [[x]] (single cell, no comma) is the greatest-integer notation in
    // the bank, NOT a matrix, so it is left untouched.
    const MATH_TEXT_CSS = [
        '.math-matrix{display:inline-table;vertical-align:middle;direction:ltr;border-left:2px solid currentColor;border-right:2px solid currentColor;border-radius:6px;padding:2px 4px;margin:0 4px;border-collapse:separate;}',
        '.math-matrix-row{display:table-row;}',
        '.math-matrix-cell{display:table-cell;padding:1px 6px;text-align:center;white-space:nowrap;}',
        '.math-sqrt{white-space:nowrap;}',
        '.math-sqrt-radicand{border-top:1px solid currentColor;padding:0 2px;}',
        'sub,sup{font-size:0.75em;line-height:0;}'
    ].join('\n');

    function ensureMathTextStyles() {
        if (typeof document === 'undefined' || document.getElementById('math-text-styles')) return;
        const st = document.createElement('style');
        st.id = 'math-text-styles';
        st.textContent = MATH_TEXT_CSS;
        (document.head || document.documentElement).appendChild(st);
    }

    function escapeHtmlText(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // === chemical formulas:start ===
    // Chemical-formula display normalization (display layer only; bank text is
    // never changed). A candidate is parsed as a sequence of real element
    // symbols (H, He, Li, ...) and parenthesised groups, e.g. H2SO4, Ca(OH)2,
    // (NH4)2SO4, CH3-CH2-OH segments. Plain subscript digits become Unicode
    // subscripts (H2SO4 -> H₂SO₄, matching the bank's dominant style) and a
    // trailing charge becomes Unicode superscript (NH4+ -> NH₄⁺, Ca2+ -> Ca²⁺,
    // SO4^2- -> SO₄²⁻). Conservative by design, so look-alikes are left alone:
    //  - a lone element+digit converts only for common diatomic/elemental forms
    //    (H2, O2, N2, F2, Cl2, Br2, I2, O3, S8, P4, C60); V2/P1 (gas-law
    //    variables), S10 (sequence sum), B12 (vitamin), C4 (plant pathway)
    //    stay as written;
    //  - lowercase variables/units (v2, a1, x1, m/s², sin30), years and plain
    //    numbers, coefficients (2H2O keeps the leading 2 at full size),
    //    exponents (x^2, [NH3]^2), a_23/log_2 and matrices are untouched;
    //  - a trailing '-' is a bond, not a charge, when the formula itself is
    //    preceded by '-' (-COO-, -O-) or followed by a letter (CH3-COO-CH3);
    //  - abbreviations that are not element sequences (DNA, ATP, NAD+, FADH2)
    //    are left as written.
    const CHEM_ELEMENTS = new Set(('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' '));
    const CHEM_LONE = new Set(['H2', 'O2', 'N2', 'F2', 'Cl2', 'Br2', 'I2', 'O3', 'S8', 'P4', 'C60']);
    const CHEM_SUB_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
    const CHEM_SUP_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

    function chemSubscript(digits) {
        return digits.replace(/[0-9]/g, d => CHEM_SUB_DIGITS[Number(d)]);
    }
    function chemSuperscript(text) {
        return text.replace(/[0-9]/g, d => CHEM_SUP_DIGITS[Number(d)])
                   .replace(/\+/g, '⁺').replace(/-/g, '⁻');
    }

    function formatChemicalFormulas(s) {
        // Subscript right after an element/group: plain digits (to convert),
        // Unicode subscript digits/n (already correct, kept), or group 'n'.
        function parseSubscript(pos, allowN) {
            let m = /^[0-9]+/.exec(s.slice(pos));
            if (m) {
                if (m[0].length > 3) return null; // year-like, not a subscript
                return { end: pos + m[0].length, plain: m[0], rendered: chemSubscript(m[0]) };
            }
            m = /^[₀-₉ₙ₊₋]+/.exec(s.slice(pos));
            if (m) return { end: pos + m[0].length, plain: null, rendered: m[0] };
            if (allowN && s[pos] === 'n' && !/[A-Za-z0-9]/.test(s[pos + 1] || '')) {
                return { end: pos + 1, plain: 'n', rendered: 'ₙ' };
            }
            return { end: pos, plain: null, rendered: '' };
        }

        // Sequence of element/group units starting at pos.
        function parseUnits(pos, depth) {
            let units = 0, rendered = '', hasPlainSub = false, last = null;
            let badSub = false, allGasVars = true, badGroup = false;
            while (pos < s.length) {
                if (s[pos] === '(' && depth < 2) {
                    const inner = parseUnits(pos + 1, depth + 1);
                    if (!inner.units || s[inner.end] !== ')') break;
                    const sub = parseSubscript(inner.end + 1, true);
                    if (!sub) break;
                    last = { group: true, symbol: null, subPlain: sub.plain,
                             beforeSub: rendered + '(' + inner.rendered + ')' };
                    rendered = last.beforeSub + sub.rendered;
                    if (sub.plain || inner.hasPlainSub) hasPlainSub = true;
                    if (inner.badSub || sub.plain === '0' || sub.plain === '1') badSub = true;
                    // (C4)/(B12)/(V2) in parentheses are no more formulas than
                    // the bare tokens: a lone non-whitelisted element+digit
                    // inside a group stays ambiguous.
                    if (inner.badGroup || (inner.units === 1 && inner.last &&
                        !inner.last.group && inner.last.subPlain &&
                        !CHEM_LONE.has(inner.last.symbol + inner.last.subPlain))) {
                        badGroup = true;
                    }
                    allGasVars = false;
                    units++; pos = sub.end;
                    continue;
                }
                let symbol = null;
                const two = s.slice(pos, pos + 2);
                if (/^[A-Z][a-z]$/.test(two) && CHEM_ELEMENTS.has(two)) symbol = two;
                else if (CHEM_ELEMENTS.has(s[pos])) symbol = s[pos];
                else break;
                const sub = parseSubscript(pos + symbol.length, false);
                if (!sub) break;
                last = { group: false, symbol: symbol, subPlain: sub.plain,
                         beforeSub: rendered + symbol };
                rendered = last.beforeSub + sub.rendered;
                if (sub.plain) hasPlainSub = true;
                // A written subscript 0/1 is a variable index (P1, V1, F1), never
                // a chemical subscript, which omits 1.
                if (sub.plain === '0' || sub.plain === '1') badSub = true;
                if (!(symbol === 'P' || symbol === 'V') || !sub.plain) allGasVars = false;
                units++; pos = sub.end;
            }
            return { end: pos, units: units, rendered: rendered,
                     hasPlainSub: hasPlainSub, last: last,
                     badSub: badSub, badGroup: badGroup,
                     allGasVars: units > 1 && allGasVars };
        }

        // Try to parse one formula at pos; return {end, rendered} or null.
        function parseFormula(pos) {
            const u = parseUnits(pos, 0);
            if (!u.units || u.badSub || u.badGroup || u.allGasVars) return null; // P1V1, P2V2: gas variables
            let end = u.end, rendered = u.rendered, charge = '';
            const afterSignOk = idx => !/[A-Za-z0-9]/.test(s[idx] || '');
            let m;
            if ((m = /^\^([0-9]*)([+\-])/.exec(s.slice(end))) && afterSignOk(end + m[0].length)) {
                charge = chemSuperscript(m[1] + m[2]); end += m[0].length; // SO4^2-, Fe^3+
            } else if ((m = /^[⁰-⁹]*[⁺⁻]/.exec(s.slice(end))) && afterSignOk(end + m[0].length)) {
                charge = m[0]; end += m[0].length; // already Unicode: NH₄⁺, Ca²⁺
                if (u.units === 1 && u.last && !u.last.group && u.last.subPlain &&
                    /^[⁺⁻]$/.test(m[0])) {
                    // Mixed Ca2⁺: the plain digit is the charge magnitude.
                    rendered = u.last.beforeSub;
                    charge = chemSuperscript(u.last.subPlain) + m[0];
                }
            } else if ((s[end] === '+' || s[end] === '-') && afterSignOk(end + 1) &&
                       !(s[end] === '-' && s[pos - 1] === '-')) {
                const sign = s[end];
                if (u.units === 1 && u.last && !u.last.group && u.last.subPlain &&
                    u.last.subPlain !== 'n' &&
                    !(sign === '+' && CHEM_LONE.has(u.last.symbol + u.last.subPlain))) {
                    // Single element: Ca2+ -> Ca²⁺, Fe2+ -> Fe²⁺, O2- -> O²⁻.
                    rendered = u.last.beforeSub;
                    charge = chemSuperscript(u.last.subPlain + sign);
                } else if (u.last && u.last.subPlain && /^[0-9]{2,}$/.test(u.last.subPlain) &&
                           (u.last.group || u.last.symbol === 'O') &&
                           /[2-4]/.test(u.last.subPlain.slice(-1))) {
                    // Plain oxyanion/complex charge: CO32- -> CO₃²⁻, (CN)64- style.
                    rendered = u.last.beforeSub +
                        chemSubscript(u.last.subPlain.slice(0, -1));
                    charge = chemSuperscript(u.last.subPlain.slice(-1) + sign);
                } else {
                    charge = chemSuperscript(sign); // NH4+ -> NH₄⁺, NO3-, Na+, Cl-
                }
                end += 1;
            }
            if (/[A-Za-z0-9_]/.test(s[end] || '')) return null; // longer word/number
            const plainCharge = charge && /[+\-^]/.test(s.slice(u.end, end));
            if (!u.hasPlainSub && !plainCharge) {
                return rendered + charge === s.slice(pos, end)
                    ? { end: end, rendered: rendered + charge } : null;
            }
            if (u.units >= 2 || plainCharge) return { end: end, rendered: rendered + charge };
            if (u.last && u.last.group) return { end: end, rendered: rendered + charge };
            if (u.last && u.last.subPlain &&
                CHEM_LONE.has(u.last.symbol + u.last.subPlain)) {
                return { end: end, rendered: rendered + charge };
            }
            return null; // lone ambiguous element+digit: V2, P1, S10, B12, C4...
        }

        let out = '', i = 0;
        while (i < s.length) {
            const ch = s[i];
            if (/[A-Z(]/.test(ch)) {
                const prev = s[i - 1] || '';
                let boundary = !/[A-Za-z_^Δ°]/.test(prev);
                if (/[0-9]/.test(prev)) {
                    // Coefficient (2H2O, 0.5O2): allowed unless the digits belong
                    // to a preceding variable/word (x2H2).
                    let j = i - 1;
                    while (j >= 0 && /[0-9.]/.test(s[j])) j--;
                    boundary = !/[A-Za-z]/.test(s[j] || '');
                }
                if (boundary) {
                    const f = parseFormula(i);
                    if (f && f.end > i) { out += f.rendered; i = f.end; continue; }
                }
            }
            out += ch; i++;
        }
        return out;
    }
    // === chemical formulas:end ===

    // Chemical formulas first (so SO4^2- charge is not read as an
    // exponent), then sqrt / subscript / superscript on already-escaped
    // text (no matrices here; matrix cells pass through here too).
    function formatInlineMath(s) {
        s = formatChemicalFormulas(s);
        s = s.replace(/sqrt\(\s*((?:[^()]|\([^()]*\))*)\)/g, function(m, inner) {
            inner = inner.trim();
            if (!inner) return m;
            return '<span class="math-sqrt" dir="ltr">√<span class="math-sqrt-radicand">' +
                   formatInlineMath(inner) + '</span></span>';
        });
        // Subscript: a_23, a_{23}, a_n, log_2. The base must be a single letter
        // not preceded by another letter (or the word log), so snake_case words
        // in ordinary text are not mangled.
        s = s.replace(/(^|[^A-Za-z])(log|[A-Za-z])_\{([^{}]+)\}/g, '$1$2<sub>$3</sub>');
        s = s.replace(/(^|[^A-Za-z])(log|[A-Za-z])_(-?\d+|-?[A-Za-z])/g, function(m, pre, base, sub, offset, str) {
            let rest = '';
            // a_23b is ambiguous; take one digit as the subscript, keep the rest.
            if (/^\d{2,}$/.test(sub) && /[A-Za-z]/.test(str[offset + m.length] || '')) {
                rest = sub.slice(1); sub = sub[0];
            }
            return pre + base + '<sub>' + sub + '</sub>' + rest;
        });
        // Superscript: x^2, x^(n-1), x^{...}, f^-1(x), e^x, a^2b^2.
        s = s.replace(/([A-Za-z0-9\)\]>\uE001\uE003])\^\{([^{}]+)\}/g, '$1<sup>$2</sup>');
        s = s.replace(/([A-Za-z0-9\)\]>\uE001\uE003])\^\(([^()]*)\)/g, function(m, base, exp) {
            exp = exp.trim();
            return exp ? base + '<sup>' + formatInlineMath(exp) + '</sup>' : m;
        });
        s = s.replace(/([A-Za-z0-9\)\]>\uE001\uE003])\^(-?\d+(?:\.\d+)?|-?[A-Za-z])/g, function(m, base, exp, offset, str) {
            let rest = '';
            // a^23b is ambiguous; take one digit as the exponent, keep the rest.
            if (/^\d{2,}$/.test(exp) && /[A-Za-z]/.test(str[offset + m.length] || '')) {
                rest = exp.slice(1); exp = exp[0];
            }
            return base + '<sup>' + exp + '</sup>' + rest;
        });
        return s;
    }

    // [[1,2],[3,4]] -> HTML matrix. Generated HTML is parked behind private-use
    // placeholders so later transforms cannot touch the markup itself.
    function formatMatrices(s) {
        const placeholders = [];
        const text = s.replace(/\[\[([^\[\]]*)\](?:\s*,\s*\[[^\[\]]*\])*\]/g, function(m) {
            const rows = Array.from(m.matchAll(/\[([^\[\]]*)\]/g))
                .map(r => r[1].split(',').map(c => c.trim()));
            const isMatrix = rows.length > 1 || rows[0].length > 1;
            if (!isMatrix) return m; // [[x]] = greatest integer, leave as is
            const cols = rows[0].length;
            const valid = rows.every(r => r.length === cols &&
                r.every(c => c !== '' && /^[A-Za-z0-9+\-*/.^_() ]+$/.test(c)));
            if (!valid) return m; // ragged or unexpected content: leave untouched
            const html = '<span class="math-matrix" dir="ltr">' + rows.map(r =>
                '<span class="math-matrix-row">' + r.map(c =>
                    '<span class="math-matrix-cell">' + formatInlineMath(c) + '</span>'
                ).join('') + '</span>'
            ).join('') + '</span>';
            placeholders.push(html);
            return '\uE002' + (placeholders.length - 1) + '\uE003';
        });
        return { text: text, placeholders: placeholders };
    }

    function formatMathText(text) {
        if (text === null || text === undefined) return '';
        ensureMathTextStyles();
        const spans = [];
        let s = String(text).replace(/<span\s+dir\s*=\s*(["'])ltr\1\s*>([\s\S]*?)<\/span>/gi,
            function(m, quote, inner) {
                spans.push(inner);
                return '\uE000' + (spans.length - 1) + '\uE001';
            });
        s = escapeHtmlText(s);
        const mx = formatMatrices(s);
        s = formatInlineMath(mx.text);
        s = s.replace(/\uE002(\d+)\uE003/g, (m, i) => mx.placeholders[Number(i)] || m);
        s = s.replace(/\uE000(\d+)\uE001/g,
            (m, i) => '<span dir="ltr">' + formatMathText(spans[Number(i)] || '') + '</span>');
        return s;
    }
    // === formatMathText:end ===

    // === shuffleOptions:start ===
    // Return a COPY of the question with its options shuffled (Fisher-Yates)
    // and correctIndex recomputed to follow the correct option. The original
    // bank object is never mutated. Tracking is by original index, so
    // duplicate option texts are handled correctly.
    function shuffledQuestionCopy(q) {
        if (!q || !Array.isArray(q.options)) return q;
        const copy = Object.assign({}, q, { options: q.options.slice(), __bankIndex: (typeof q.__bankIndex === 'number' ? q.__bankIndex : questionsBank.indexOf(q)) });
        if (!Number.isInteger(q.correctIndex) ||
            q.correctIndex < 0 || q.correctIndex >= q.options.length) {
            return copy; // invalid correctIndex: leave order/index as they were
        }
        const order = q.options.map(function(_, i) { return i; });
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
        }
        copy.options = order.map(function(i) { return q.options[i]; });
        copy.correctIndex = order.indexOf(q.correctIndex);
        return copy;
    }

    function prepareExamQuestions(list) {
        return Array.isArray(list) ? list.map(shuffledQuestionCopy) : [];
    }
    // === shuffleOptions:end ===

    function materialOf(q) {
        if (q.material) return q.material;
        if (q.subject && q.subject.startsWith('كيمياء')) return 'كيمياء';
        if (q.subject && q.subject.startsWith('فيزياء')) return 'فيزياء';
        if (q.subject && q.subject.startsWith('رياضيات')) return 'رياضيات';
        return 'أحياء';
    }

const BIO48_LESSON_ORDER = ["دراسة الحياة", "تنظيم تنوع الحياة", "البكتيريا والفيروسات", "الطلائعيات", "الفطريات", "مدخل إلى الحيوانات", "الديدان والرخويات", "المفصليات", "شوكيات الجلد واللافقاريات الحبلية", "طائفة الأسماك", "طائفة البرمائيات", "طائفة الزواحف", "طائفة الطيور", "طائفة الثدييات", "أسئلة المقارنات بين الفقاريات", "النباتات الوعائية واللاوعائية", "الخلايا والأنسجة النباتية", "الهرمونات واستجابة النباتات", "النباتات الزهرية وتكاثرها", "التراكيب الخلوية والعضيات", "كيمياء الخلية", "الطاقة الخلوية", "البناء الضوئي والتنفس الخلوي", "الجهاز الهيكلي", "الجهاز العضلي", "الجهاز العصبي", "تنظيم الجهاز العصبي", "الجهاز الدوراني", "الجهازان التنفسي والإخراجي", "الجهاز الهضمي", "التغذية", "جهاز الغدد الصم", "جهاز التكاثر في الإنسان", "مراحل نمو الجنين", "جهاز المناعة", "التكاثر الخلوي", "الانقسام المنصف", "الوراثة المندلية", "الوراثة المعقدة والبشرية", "المادة الوراثية", "المخلوقات الحية وعلاقاتها المتبادلة", "انتقال الطاقة في النظام البيئي", "تدوير المواد", "المجتمعات والمناطق الحيوية", "الأنظمة البيئية المائية", "علم بيئة الجماعات الحيوية", "التنوع الحيوي والمحافظة عليه", "سلوك الحيوان"];
    function sortBio48Lessons(lessons){return lessons.slice().sort((a,b)=>{const ia=BIO48_LESSON_ORDER.indexOf(a),ib=BIO48_LESSON_ORDER.indexOf(b);return (ia===-1?999:ia)-(ib===-1?999:ib);});}
    function coursesForMaterial(material) {
        const preferredOrder = ['أحياء 1', 'أحياء 2-1', 'أحياء 2-2', 'علم البيئة', 'كيمياء 1', 'كيمياء 2', 'كيمياء 3', 'كيمياء 4', 'كيمياء ثالث ثانوي', 'فيزياء أولى ثانوي', 'فيزياء ثاني ثانوي', 'فيزياء ثالث ثانوي', 'رياضيات أولى ثانوي', 'رياضيات ثاني ثانوي', 'رياضيات ثالث ثانوي'];
        const courses = [...new Set(questionsBank
            .filter(q => material === 'all' || materialOf(q) === material)
            .map(q => q.subject).filter(Boolean))];
        courses.sort((a, b) => {
            const ia = preferredOrder.indexOf(a), ib = preferredOrder.indexOf(b);
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        });
        return courses;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const sharedExamData = urlParams.get('exam');

    async function syncExamCounterFromSheet() {
        try {
            const res = await fetch(GOOGLE_SHEET_URL);
            const data = await res.json();
            if (typeof data.count === 'number') {
                localStorage.setItem('bio_exam_count', data.count);
                const badge = document.getElementById('exam-counter-val');
                if (badge) badge.textContent = data.count;
            }
        } catch (err) {}
    }

    async function sendResultToGoogleSheet(payload) {
        const statusEl = document.getElementById('sheet-sync-status');
        try {
            const res = await fetch(GOOGLE_SHEET_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data && data.status === 'success') {
                if (typeof data.count === 'number') {
                    localStorage.setItem('bio_exam_count', data.count);
                    const badge = document.getElementById('exam-counter-val');
                    if (badge) badge.textContent = data.count;
                }
                if (statusEl) {
                    statusEl.innerHTML = '✅ تم حفظ نتيجتك في سجل منصة بلو بنجاح';
                    statusEl.style.background = 'rgba(22, 163, 74, 0.25)';
                }
            }
        } catch (err) {
            if (statusEl) {
                statusEl.innerHTML = '⚠️ تعذر الحفظ السحابي التلقائي (يرجى تصوير الشاشة)';
                statusEl.style.background = 'rgba(234, 179, 8, 0.25)';
            }
        }
    }

    function initExamPlatform() {
        const header = document.querySelector('header');
        if (!header || document.getElementById('exam-top-bar')) return;

        let savedCount = 0; try { savedCount = parseInt(localStorage.getItem('bio_exam_count') || '0', 10) || 0; } catch (e) {}
        const bar = document.createElement('div');
        bar.id = 'exam-top-bar';
        bar.style.cssText = 'margin-top:15px; display:flex; flex-wrap:wrap; gap:10px; justify-content:center; align-items:center;';
        bar.innerHTML = `
            <span id="visitors-badge" style="background:rgba(255,255,255,0.2); padding:6px 14px; border-radius:20px; font-size:0.9rem; font-weight:bold;">
                👥 عدد الاختبارات المُنجزة: <strong id="exam-counter-val">${savedCount}</strong>
            </span>
            <button onclick="openComprehensiveSetup()" style="background:#0F2B5B; color:#fff; border:none; padding:10px 22px; border-radius:20px; font-weight:bold; font-size:1.02rem; cursor:pointer; font-family:inherit; box-shadow:0 2px 6px rgba(0,0,0,0.25);">
                🎯 اختبار تحصيلي شامل
            </button>
            <button onclick="openSelfExamSetup()" style="background:#2563EB; color:#fff; border:none; padding:10px 22px; border-radius:20px; font-weight:bold; font-size:1.02rem; cursor:pointer; font-family:inherit; box-shadow:0 2px 6px rgba(0,0,0,0.2);">
                📚 اختبار في مادة واحدة
            </button>
            <button onclick="openTeacherPanel()" style="background:#1e293b; color:#fff; border:1px solid rgba(255,255,255,0.3); padding:8px 16px; border-radius:20px; font-weight:bold; cursor:pointer; font-family:inherit;">
                🔐 لوحة المعلم (إنشاء اختبار)
            </button>
        `;
        header.appendChild(bar);
        syncExamCounterFromSheet();

        const modal = document.createElement('div');
        modal.id = 'exam-overlay';
        modal.style.cssText = 'display:none; position:fixed; inset:0; background:#f8fafc; z-index:9999; overflow-y:auto; padding:20px; direction:rtl;';
        document.body.appendChild(modal);

        if (sharedExamData) {
            try {
                const decoded = JSON.parse(decodeURIComponent(escape(atob(sharedExamData))));
                activeExamTitle = decoded.t || "اختبار مقرر الأحياء";
                const mins = decoded.m !== undefined ? decoded.m : 15;
                const indices = decoded.q || [];
                setTimeout(() => {
                    // Phase 1 removed 11 exact-duplicate biology questions.
                    // Old teacher links (no version marker) store positions in
                    // the 2510-question bank, so translate them to positions
                    // in the 2499-question bank; a removed duplicate maps to
                    // its surviving first occurrence. New links carry v:2 and
                    // already store current positions.
                    const REMOVED_TO_FIRST = {51:4, 53:3, 82:10, 326:258, 408:271, 616:528, 650:540, 655:541, 661:543, 677:546, 909:749};
                    const REMOVED = Object.keys(REMOVED_TO_FIRST).map(Number).sort((a,b)=>a-b);
                    const translateLegacy = (i) => {
                        const target = (i in REMOVED_TO_FIRST) ? REMOVED_TO_FIRST[i] : i;
                        return target - REMOVED.filter(r => r < target).length;
                    };
                    const effective = decoded.v === 2 ? indices : indices.map(translateLegacy);
                    examQuestions = effective.map(i => questionsBank[i]).filter(Boolean);
                    if (examQuestions.length > 0) showStudentLoginScreen(mins);
                }, 600);
            } catch (e) {}
        }
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', initExamPlatform);
    } else {
        initExamPlatform();
    }

    window.openSelfExamSetup = function() { examKind = 'exam';
        selfSelectedLessons.clear();
        const modal = document.getElementById('exam-overlay');
        modal.style.display = 'block';
        const materials = [...new Set(questionsBank.map(q => materialOf(q)))];
        const materialOptions = materials.map(m => `<option value="${m}">${m}</option>`).join('');
        const subjOptions = coursesForMaterial('all').map(s => `<option value="${s}">${s}</option>`).join('');

        modal.innerHTML = `
            <div style="max-width:600px; margin:25px auto; background:#fff; padding:25px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
                    <h2 style="margin:0; color:#2563EB;">📝 إعداد اختبار تحصيلي ذاتي</h2>
                    <button onclick="closeExamOverlay()" style="background:#ef4444; color:#fff; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-weight:bold;">إغلاق ✖</button>
                </div>
                <label style="display:block; font-weight:bold; margin-bottom:6px;">اسم الطالب الثلاثي (مطلوب):</label>
                <input id="stu-name" type="text" placeholder="اكتب اسمك الثلاثي هنا..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:12px; font-family:inherit;">
                <label style="display:block; font-weight:bold; margin-bottom:6px;">المدرسة أو الفصل (اختياري):</label>
                <input id="stu-school" type="text" placeholder="مثال: ثانوية أضواء البيان..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:12px; font-family:inherit;">
                <label style="display:block; font-weight:bold; margin-bottom:6px;">1️⃣ اختر المادة:</label>
                <select id="self-material" onchange="onSelfMaterialChange()" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:12px; font-family:inherit;">
                    <option value="all">كل المواد</option>
                    ${materialOptions}
                </select>
                <label style="display:block; font-weight:bold; margin-bottom:6px;">2️⃣ اختر المقرر:</label>
                <select id="self-subject" onchange="onSelfSubjectChange()" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:12px; font-family:inherit;">
                    <option value="all">شامل جميع المقررات</option>
                    ${subjOptions}
                </select>
                <div id="self-lessons-wrapper" style="display:none; margin-bottom:14px; background:#f8fafc; border:1px solid #e2e8f0; padding:10px; border-radius:10px;">
                    <label style="display:block; font-weight:bold; margin-bottom:6px; color:#2563EB; font-size:0.9rem;">3️⃣ حدد درساً أو أكثر (أو اتركها فارغة لاختبار شامل للمقرر):</label>
                    <div id="self-lessons-box" style="display:flex; flex-wrap:wrap; gap:6px; max-height:130px; overflow-y:auto;"></div>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:20px;">
                    <div>
                        <label style="display:block; font-weight:bold; margin-bottom:6px; font-size:0.9rem;">4️⃣ عدد الأسئلة (المتاح: <span id="self-avail-count">${questionsBank.length}</span>):</label>
                        <select id="self-count" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">
                            <option value="5">5 أسئلة</option>
                            <option value="10" selected>10 أسئلة</option>
                            <option value="15">15 سؤالاً</option>
                            <option value="20">20 سؤالاً</option>
                            <option value="30">30 سؤالاً</option>
                            <option value="50">50 سؤالاً</option>
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-weight:bold; margin-bottom:6px; font-size:0.9rem;">5️⃣ مدة الاختبار:</label>
                        <select id="self-time" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">
                            <option value="0">مفتوح (بدون مؤقت)</option>
                            <option value="5">5 دقائق</option>
                            <option value="10" selected>10 دقائق</option>
                            <option value="15">15 دقيقة</option>
                            <option value="20">20 دقيقة</option>
                            <option value="30">30 دقيقة</option>
                            <option value="45">45 دقيقة</option>
                            <option value="60">60 دقيقة</option>
                        </select>
                    </div>
                </div>
                <button onclick="startSelfExam()" style="width:100%; background:#2563EB; color:#fff; border:none; padding:12px; border-radius:10px; font-size:1.05rem; font-weight:bold; cursor:pointer; font-family:inherit;">🚀 ابدأ الاختبار الآن</button>
            </div>
        `;
    };

    window.onSelfMaterialChange = function() {
        const material = document.getElementById('self-material').value;
        selfSelectedLessons.clear();
        const subjectSelect = document.getElementById('self-subject');
        const courses = coursesForMaterial(material);
        subjectSelect.innerHTML = '<option value="all">شامل جميع المقررات</option>' +
            courses.map(c => `<option value="${c}">${c}</option>`).join('');
        subjectSelect.value = 'all';
        document.getElementById('self-lessons-wrapper').style.display = 'none';
        updateSelfAvailableCount();
    };

    window.onSelfSubjectChange = function() {
        const subj = document.getElementById('self-subject').value;
        selfSelectedLessons.clear();
        const wrapper = document.getElementById('self-lessons-wrapper');
        const box = document.getElementById('self-lessons-box');
        if (subj === 'all') {
            wrapper.style.display = 'none';
            updateSelfAvailableCount();
            return;
        }
        const filtered = questionsBank.filter(q => q.subject === subj);
        const lessons = sortBio48Lessons([...new Set(filtered.map(q => q.lesson))]);
        wrapper.style.display = 'block';
        box.innerHTML = lessons.map(lesson => `
            <label style="display:inline-flex; align-items:center; gap:5px; background:#fff; padding:5px 10px; border-radius:20px; font-size:0.83rem; cursor:pointer; border:1px solid #cbd5e1;">
                <input type="checkbox" value="${lesson}" onchange="toggleSelfLesson(this.value, this.checked)">
                <span>${lesson}</span>
            </label>
        `).join('');
        updateSelfAvailableCount();
    };

    window.toggleSelfLesson = function(lesson, checked) {
        if (checked) selfSelectedLessons.add(lesson); else selfSelectedLessons.delete(lesson);
        updateSelfAvailableCount();
    };

    function updateSelfAvailableCount() {
        const materialEl = document.getElementById('self-material');
        const material = materialEl ? materialEl.value : 'all';
        const subj = document.getElementById('self-subject').value;
        let pool = questionsBank.filter(q =>
            (material === 'all' || materialOf(q) === material) &&
            (subj === 'all' || q.subject === subj));
        if (selfSelectedLessons.size > 0) pool = pool.filter(q => selfSelectedLessons.has(q.lesson));
        document.getElementById('self-avail-count').textContent = pool.length;
    }

    function showStudentLoginScreen(mins) {
        const modal = document.getElementById('exam-overlay');
        modal.style.display = 'block';
        const timeText = mins > 0 ? `<strong>${mins}</strong> دقيقة` : `<strong>مفتوح (بدون مؤقت)</strong>`;
        modal.innerHTML = `
            <div style="max-width:500px; margin:40px auto; background:#fff; padding:25px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08); text-align:right;">
                <h2 style="margin-top:0; color:#2563EB;">📋 ${activeExamTitle}</h2>
                <p style="color:#475569;">عدد الأسئلة: <strong>${examQuestions.length}</strong> سؤال | المدة: ${timeText}</p>
                <hr style="border:none; border-top:1px solid #e2e8f0; margin:15px 0;">
                <label style="display:block; font-weight:bold; margin-bottom:6px;">اسم الطالب الثلاثي (مطلوب):</label>
                <input id="stu-name" type="text" placeholder="اكتب اسمك الثلاثي..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:14px; font-family:inherit;">
                <label style="display:block; font-weight:bold; margin-bottom:6px;">المدرسة أو الفصل (اختياري):</label>
                <input id="stu-school" type="text" placeholder="اكتب مدرستك أو فصلك..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:20px; font-family:inherit;">
                <button onclick="beginSharedExam(${mins})" style="width:100%; background:#2563EB; color:#fff; border:none; padding:12px; border-radius:10px; font-size:1.05rem; font-weight:bold; cursor:pointer; font-family:inherit;">✅ دخول الاختبار والبدء</button>
            </div>
        `;
    }

    window.startSelfExam = function() {
        const name = document.getElementById('stu-name').value.trim();
        if (!name) { alert("يرجى كتابة اسمك الثلاثي أولاً"); return; }
        studentInfo.name = name;
        studentInfo.school = document.getElementById('stu-school').value.trim() || "غير محدد";
        const materialEl = document.getElementById('self-material');
        const material = materialEl ? materialEl.value : 'all';
        const subj = document.getElementById('self-subject').value;
        const count = parseInt(document.getElementById('self-count').value, 10);
        const chosenMins = parseInt(document.getElementById('self-time').value, 10);
        let pool = questionsBank.filter(q =>
            (material === 'all' || materialOf(q) === material) &&
            (subj === 'all' || q.subject === subj));
        if (selfSelectedLessons.size > 0) pool = pool.filter(q => selfSelectedLessons.has(q.lesson));
        if (pool.length === 0) { alert("لا توجد أسئلة متاحة في هذا الاختيار"); return; }
        pool.sort(() => Math.random() - 0.5);
        examQuestions = pool.slice(0, Math.min(count, pool.length));
        const lessonsLabel = selfSelectedLessons.size > 0 ? ` (${Array.from(selfSelectedLessons).join('، ')})` : '';
        isComprehensiveExam = false;
        activeExamTitle = (material === 'all' && subj === 'all')
            ? "اختبار تحصيلي شامل"
            : `اختبار ذاتي: ${subj === 'all' ? material : subj}${lessonsLabel}`;
        launchExamEngine(chosenMins);
    };


    function shuffledCopy(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }


    window.openComprehensiveSetup = function() { examKind = 'exam';
        const modal = document.getElementById('exam-overlay');
        modal.style.display = 'block';
        modal.innerHTML = `
            <div style="max-width:600px; margin:25px auto; background:#fff; padding:25px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
                    <h2 style="margin:0; color:#0F2B5B;">🎯 اختبار تحصيلي شامل</h2>
                    <button onclick="closeExamOverlay()" style="background:#ef4444; color:#fff; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-weight:bold;">إغلاق ✖</button>
                </div>
                <p style="color:#475569; margin-top:0; line-height:1.7;">اختبار محاكاة موزّع بالتساوي تقريباً على المواد الأربع: <strong>الأحياء، الكيمياء، الفيزياء، الرياضيات</strong>. اختر عدد الأسئلة والمدة وابدأ.</p>
                <label style="display:block; font-weight:bold; margin-bottom:6px;">اسم الطالب الثلاثي (مطلوب):</label>
                <input id="stu-name" type="text" placeholder="اكتب اسمك الثلاثي هنا..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:12px; font-family:inherit;">
                <label style="display:block; font-weight:bold; margin-bottom:6px;">المدرسة أو الفصل (اختياري):</label>
                <input id="stu-school" type="text" placeholder="مثال: ثانوية أضواء البيان..." style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:12px; font-family:inherit;">
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:20px;">
                    <div>
                        <label style="display:block; font-weight:bold; margin-bottom:6px; font-size:0.9rem;">عدد الأسئلة:</label>
                        <select id="comp-count" onchange="onComprehensiveCountChange()" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">
                            <option value="20">20 سؤالاً (5 من كل مادة)</option>
                            <option value="40" selected>40 سؤالاً (10 من كل مادة)</option>
                            <option value="60">60 سؤالاً (15 من كل مادة)</option>
                            <option value="80">80 سؤالاً (20 من كل مادة)</option>
                            <option value="100">100 سؤال (25 من كل مادة)</option>
                            <option value="110">110 أسئلة (أحياء 28، كيمياء 28، فيزياء 27، رياضيات 27)</option>
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-weight:bold; margin-bottom:6px; font-size:0.9rem;">مدة الاختبار:</label>
                        <select id="comp-time" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">
                            <option value="0">مفتوح (بدون مؤقت)</option>
                            <option value="15">15 دقيقة</option>
                            <option value="30" selected>30 دقيقة</option>
                            <option value="45">45 دقيقة</option>
                            <option value="60">60 دقيقة</option>
                            <option value="90">90 دقيقة</option>
                            <option value="120">120 دقيقة</option>
                            <option value="125">125 دقيقة</option>
                        </select>
                    </div>
                </div>
                <button onclick="startComprehensiveExam()" style="width:100%; background:#2563EB; color:#fff; border:none; padding:12px; border-radius:10px; font-size:1.05rem; font-weight:bold; cursor:pointer; font-family:inherit;">🚀 ابدأ الاختبار الشامل الآن</button>
            </div>
        `;
    };

    window.onComprehensiveCountChange = function() {
        const countSelect = document.getElementById('comp-count');
        const timeSelect = document.getElementById('comp-time');
        if (countSelect && timeSelect && countSelect.value === '110') {
            timeSelect.value = '125';
        }
    };

    window.startComprehensiveExam = function() {
        const name = document.getElementById('stu-name').value.trim();
        if (!name) { alert("يرجى كتابة اسمك الثلاثي أولاً"); return; }
        studentInfo.name = name;
        studentInfo.school = document.getElementById('stu-school').value.trim() || "غير محدد";
        const count = parseInt(document.getElementById('comp-count').value, 10);
        const chosenMins = parseInt(document.getElementById('comp-time').value, 10);
        const materials = ['أحياء', 'كيمياء', 'فيزياء', 'رياضيات'];
        const quotas = {};
        if (count === 110) {
            // Fixed, clearly labelled split across the four subjects only.
            quotas['أحياء'] = 28;
            quotas['كيمياء'] = 28;
            quotas['فيزياء'] = 27;
            quotas['رياضيات'] = 27;
        } else {
            const base = Math.floor(count / materials.length);
            let remainder = count - base * materials.length;
            materials.forEach(m => { quotas[m] = base; });
            // distribute the remainder one by one in random material order (fair when count % 4 != 0)
            shuffledCopy(materials).forEach(m => { if (remainder > 0) { quotas[m]++; remainder--; } });
        }
        let picked = [];
        const distribution = {};
        materials.forEach(m => {
            const pool = shuffledCopy(questionsBank.filter(q => materialOf(q) === m));
            const take = pool.slice(0, Math.min(quotas[m], pool.length));
            distribution[m] = take.length;
            picked = picked.concat(take);
        });
        if (picked.length === 0) { alert("لا توجد أسئلة متاحة"); return; }
        examQuestions = shuffledCopy(picked);
        window.__lastExamDistribution = distribution;
        isComprehensiveExam = true;
        activeExamTitle = "اختبار تحصيلي شامل (الأحياء، الكيمياء، الفيزياء، الرياضيات)";
        launchExamEngine(chosenMins);
    };

    window.beginSharedExam = function(mins) {
        const name = document.getElementById('stu-name').value.trim();
        if (!name) { alert("يرجى كتابة اسمك الثلاثي أولاً"); return; }
        studentInfo.name = name;
        studentInfo.school = document.getElementById('stu-school').value.trim() || "غير محدد";
        launchExamEngine(mins);
    };

    function launchExamEngine(minutes) {
        // Shuffle each question's options ONCE, here at launch. Every exam
        // path funnels through this function (self / single-material,
        // comprehensive, shared teacher link, retry-wrong), and rendering,
        // selecting, prev/next, scoring and review all reuse these copies,
        // so a question's option order never changes mid-exam.
        examFinished = false;
        examQuestions = prepareExamQuestions(examQuestions);
        currentExamIndex = 0;
        userAnswers = new Array(examQuestions.length).fill(null);
        clearInterval(examTimer);
        if (!minutes || minutes <= 0) {
            isUntimedExam = true;
            timeRemaining = 0;
        } else {
            isUntimedExam = false;
            timeRemaining = minutes * 60;
            examTimer = setInterval(() => {
                timeRemaining--;
                const timerEl = document.getElementById('exam-timer-display');
                if (timerEl) {
                    const m = Math.floor(timeRemaining / 60);
                    const s = timeRemaining % 60;
                    timerEl.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
                }
                if (timeRemaining <= 0) {
                    clearInterval(examTimer);
                    finishExam(true);
                }
            }, 1000);
        }
        renderExamQuestion();
    }

    function renderExamQuestion() {
        const q = examQuestions[currentExamIndex];
        const modal = document.getElementById('exam-overlay');
        const m = Math.floor(timeRemaining / 60);
        const s = timeRemaining % 60;
        const timerBadge = isUntimedExam
            ? `<span style="background:#e0f2fe; color:#1D4ED8; padding:4px 12px; border-radius:8px; font-weight:bold;">⏱ وقت مفتوح</span>`
            : `<span style="background:#fee2e2; color:#b91c1c; padding:4px 12px; border-radius:8px; font-weight:bold;">⏱ <span id="exam-timer-display">${m}:${s < 10 ? '0' : ''}${s}</span></span>`;

        let optionsHtml = q.options.map((opt, idx) => {
            const isSelected = userAnswers[currentExamIndex] === idx;
            return `<button onclick="selectExamOption(${idx})" style="display:block; width:100%; text-align:right; padding:12px 15px; margin-bottom:10px; border-radius:10px; border:2px solid ${isSelected ? '#2563EB' : '#e2e8f0'}; background:${isSelected ? '#EFF6FF' : '#fff'}; font-weight:${isSelected ? 'bold' : 'normal'}; cursor:pointer; font-family:inherit; font-size:1rem;">${formatMathText(opt)}</button>`;
        }).join('');

        modal.innerHTML = `
            <div style="max-width:700px; margin:20px auto; background:#fff; padding:25px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
                <div style="display:flex; justify-content:space-between; align-items:center; background:#f1f5f9; padding:12px 16px; border-radius:10px; margin-bottom:20px;">
                    <span>👤 <strong>${studentInfo.name}</strong></span>
                    <span style="font-weight:bold;color:#2563EB;">${activeExamTitle}</span>
                    ${timerBadge}
                    <span>سؤال <strong>${currentExamIndex + 1}</strong> من <strong>${examQuestions.length}</strong></span>
                    <button onclick="confirmExitExam()" style="background:#ef4444; color:#fff; border:none; padding:7px 16px; border-radius:8px; cursor:pointer; font-weight:bold; font-family:inherit;">🚪 خروج من الاختبار</button>
                </div>
                <div style="font-size:0.85rem; color:#0284c7; margin-bottom:8px; font-weight:bold;">${q.subject} - ${q.lesson}${q.year ? ` <span style="background:#e0f2fe; color:#1D4ED8; padding:2px 8px; border-radius:999px; font-size:0.78rem; margin-right:6px;">${q.year}</span>` : ''}</div>

                <h3 style="margin-top:0; margin-bottom:20px; line-height:1.6;">${formatMathText(q.question)}</h3>
                ${q.image ? `<div style="text-align:center;margin:10px 0;"><img src="${q.image}" alt="${q.alt || 'رسم توضيحي للسؤال'}" loading="lazy" style="max-width:100%;height:auto;border-radius:12px;border:1px solid #e2e8f0;"></div>` : ''}
                <div>${optionsHtml}</div>
                <div style="display:flex; justify-content:space-between; margin-top:25px; gap:10px;">
                    <button onclick="prevExamQ()" ${currentExamIndex === 0 ? 'disabled' : ''} style="padding:10px 20px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; cursor:pointer; font-family:inherit;">السابق</button>
                    ${currentExamIndex < examQuestions.length - 1 
                        ? `<button onclick="nextExamQ()" style="padding:10px 24px; border-radius:8px; border:none; background:#0284c7; color:#fff; font-weight:bold; cursor:pointer; font-family:inherit;">التالي ⬅</button>`
                        : `<button onclick="finishExam()" style="padding:10px 24px; border-radius:8px; border:none; background:#16a34a; color:#fff; font-weight:bold; cursor:pointer; font-family:inherit;">✅ تسليم الاختبار وعرض النتيجة</button>`
                    }
                </div>
            </div>
        `;
    }

    window.confirmExitExam = function() {
        const answeredCount = userAnswers.filter(a => a !== null && a !== undefined).length;
        const msg = answeredCount > 0
            ? `أجبت عن ${answeredCount} من ${examQuestions.length} سؤالًا. لو خرجت دلوقتي إجاباتك هتضيع ومش هتتحسب نتيجة. متأكد إنك عاوز تخرج؟`
            : 'متأكد إنك عاوز تخرج من الاختبار؟';
        if (confirm(msg)) closeExamOverlay();
    };

    window.__gotoExamQuestion = function(i) { currentExamIndex = i; renderExamQuestion(); };
    window.selectExamOption = function(idx) { userAnswers[currentExamIndex] = idx; renderExamQuestion(); };
    window.nextExamQ = function() { if (currentExamIndex < examQuestions.length - 1) { currentExamIndex++; renderExamQuestion(); } };
    window.prevExamQ = function() { if (currentExamIndex > 0) { currentExamIndex--; renderExamQuestion(); } };

    window.finishExam = function(force) {
        if (examFinished) return;
        const unanswered = userAnswers.filter(a => a === null || a === undefined).length;
        if (!force && unanswered > 0) {
            const firstEmpty = userAnswers.findIndex(a => a === null || a === undefined);
            let dlg = document.getElementById('submit-warning');
            if (!dlg) {
                dlg = document.createElement('div');
                dlg.id = 'submit-warning';
                dlg.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:10002;display:flex;align-items:center;justify-content:center;padding:16px;';
                document.body.appendChild(dlg);
            }
            dlg.innerHTML = `<div style="background:#fff;border-radius:16px;padding:26px;max-width:420px;width:100%;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.3);">
                <div style="font-size:2.2rem;">⚠️</div>
                <h3 style="margin:8px 0;color:#1E40AF;">لسه فيه أسئلة فاضية</h3>
                <p style="color:#334155;line-height:1.8;">عندك <strong>${unanswered}</strong> سؤال من غير إجابة من أصل ${examQuestions.length}. لو سلّمت دلوقتي هيتحسبوا غلط.</p>
                <button onclick="document.getElementById('submit-warning').remove(); __gotoExamQuestion(${firstEmpty});" style="width:100%;background:#2563EB;color:#fff;border:none;padding:13px;border-radius:10px;font-weight:bold;cursor:pointer;font-family:inherit;font-size:1rem;margin-bottom:10px;">أكمل الحل ✏️</button>
                <button onclick="document.getElementById('submit-warning').remove(); finishExam(true);" style="width:100%;background:#e2e8f0;color:#334155;border:none;padding:12px;border-radius:10px;font-weight:bold;cursor:pointer;font-family:inherit;">سلّم كده</button>
            </div>`;
            return;
        }
        examFinished = true;
        clearInterval(examTimer);
        if (typeof window.__motivationExam === 'function') {
            try { window.__motivationExam(examQuestions, userAnswers, activeExamTitle, examKind); } catch (e) {}
        }
        let score = 0;
        lastWrongQuestions = [];
        examQuestions.forEach((q, i) => {
            if (userAnswers[i] === q.correctIndex) score++;
            else lastWrongQuestions.push(q);
        });
        const total = examQuestions.length;
        const percent = Math.round((score / total) * 100);

        if (examKind === 'exam') {
            let count = 1;
            try { count = parseInt(localStorage.getItem('bio_exam_count') || '0', 10) + 1; localStorage.setItem('bio_exam_count', count); } catch (e) {}
            const badge = document.getElementById('exam-counter-val');
            if (badge) badge.textContent = count;
        }

        let reviewHtml = examQuestions.map((q, i) => {
            const uAns = userAnswers[i];
            const isCorrect = uAns === q.correctIndex;
            return `
                <div style="border:1px solid ${isCorrect ? '#86efac' : '#fca5a5'}; background:${isCorrect ? '#f0fdf4' : '#fef2f2'}; padding:15px; border-radius:10px; margin-bottom:12px;">
                    <div style="font-size:0.82rem; color:#0284c7; font-weight:bold; margin-bottom:4px;">${q.subject} - ${q.lesson || ''}</div>
                    <div style="font-weight:bold; margin-bottom:6px;">${i + 1}. ${formatMathText(q.question)}</div>
                    ${q.image ? `<div style="text-align:center;margin:10px 0;"><img src="${q.image}" alt="${q.alt || 'رسم توضيحي للسؤال'}" loading="lazy" style="max-width:100%;height:auto;border-radius:12px;border:1px solid #e2e8f0;"></div>` : ''}
                        <div>إجابتك: <strong>${uAns !== null ? formatMathText(q.options[uAns]) : 'لم تُجب'}</strong> ${isCorrect ? '✅' : '❌'}</div>
                    ${!isCorrect ? `<div style="color:#15803d; margin-top:4px;">الإجابة الصحيحة: <strong>${formatMathText(q.options[q.correctIndex])}</strong></div>` : ''}
                    <div class="blue-explanation" data-explanation="${String(q.explanation || '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}" style="margin-top:8px; font-size:0.9rem; color:#334155; background:#fff; padding:8px; border-radius:6px;">💡 <strong>الشرح:</strong> ${formatMathText(q.explanation)}</div>
                </div>
            `;
        }).join('');

        const certBtn = percent >= 85
            ? `<button onclick="openCertificateModal(${score}, ${total}, ${percent})" style="background:#0F2B5B; color:#fff; border:none; padding:10px 20px; border-radius:8px; font-weight:bold; cursor:pointer; font-family:inherit;">🏅 عرض وطباعة شهادة التفوق</button>`
            : '';

        const retryWrongBtn = lastWrongQuestions.length > 0
            ? `<button onclick="retryWrongQuestions()" style="background:#dc2626; color:#fff; border:none; padding:10px 20px; border-radius:8px; font-weight:bold; cursor:pointer; font-family:inherit;">🔁 تدرب على أخطائك فقط (${lastWrongQuestions.length})</button>`
            : '';


        const materialLabels = { 'أحياء': 'الأحياء', 'كيمياء': 'الكيمياء', 'فيزياء': 'الفيزياء', 'رياضيات': 'الرياضيات' };
        const matStats = {};
        examQuestions.forEach((q, i) => {
            const m = materialOf(q);
            if (!matStats[m]) matStats[m] = { correct: 0, total: 0 };
            matStats[m].total++;
            if (userAnswers[i] === q.correctIndex) matStats[m].correct++;
        });
        const breakdownRows = ['أحياء', 'كيمياء', 'فيزياء', 'رياضيات']
            .filter(m => matStats[m])
            .map(m => {
                const st = matStats[m];
                const pct = Math.round((st.correct / st.total) * 100);
                return `<tr>
                    <td style="padding:8px 10px; border-bottom:1px solid #e2e8f0; font-weight:bold;">${materialLabels[m]}</td>
                    <td style="padding:8px 10px; border-bottom:1px solid #e2e8f0; text-align:center;">${st.correct} / ${st.total}</td>
                    <td style="padding:8px 10px; border-bottom:1px solid #e2e8f0; text-align:center;">${pct}%</td>
                    <td style="padding:8px 10px; border-bottom:1px solid #e2e8f0; min-width:120px;"><div style="background:#e2e8f0; border-radius:999px; height:10px; overflow:hidden;"><div style="background:${pct >= 70 ? '#16a34a' : pct >= 50 ? '#f59e0b' : '#dc2626'}; width:${pct}%; height:100%;"></div></div></td>
                </tr>`;
            }).join('');
        const breakdownHtml = `
            <h3 style="color:#2563EB; border-bottom:2px solid #e2e8f0; padding-bottom:8px;">📊 تحليل النتيجة حسب المادة:</h3>
            <table style="width:100%; border-collapse:collapse; margin-bottom:20px; background:#f8fafc; border-radius:10px; overflow:hidden;">
                <thead><tr style="background:#e0f2fe;">
                    <th style="padding:8px 10px; text-align:right;">المادة</th>
                    <th style="padding:8px 10px;">الصحيح</th>
                    <th style="padding:8px 10px;">النسبة</th>
                    <th style="padding:8px 10px;"></th>
                </tr></thead>
                <tbody>${breakdownRows}</tbody>
            </table>`;

        const modal = document.getElementById('exam-overlay');
        modal.innerHTML = `
            <div style="max-width:750px; margin:20px auto; background:#fff; padding:25px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
                <div style="text-align:center; background:linear-gradient(135deg, #2563EB, #0284c7); color:#fff; padding:25px; border-radius:14px; margin-bottom:20px;">
                    <h2 style="margin:0 0 10px 0;">🎓 بطاقة نتيجة الاختبار</h2>
                    <div style="font-size:1.1rem; margin-bottom:6px;">الطالب: <strong>${studentInfo.name}</strong> (${studentInfo.school})</div>
                    <div style="font-size:0.95rem; opacity:0.9; margin-bottom:15px;">${activeExamTitle}</div>
                    <div style="font-size:2.2rem; font-weight:bold; margin-bottom:12px;">${score} / ${total} (${percent}%)</div>
                    <div id="sheet-sync-status" style="display:inline-block; background:rgba(255,255,255,0.2); padding:6px 14px; border-radius:20px; font-size:0.88rem;">⏳ جاري تسجيل نتيجتك في سجل منصة بلو...</div>
                </div>
                <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-bottom:20px;">
                    ${certBtn}
                    ${retryWrongBtn}
                    <button onclick="closeExamOverlay()" style="background:#1e293b; color:#fff; border:none; padding:10px 24px; border-radius:8px; font-weight:bold; cursor:pointer; font-family:inherit;">العودة لبنك الأسئلة</button>
                </div>
                ${examKind === 'quick' ? (() => { let best = null; try { best = JSON.parse(localStorage.getItem('blue_quick_best_v1') || 'null'); } catch (e) {} if (!best || score > best.score) { best = { score, total, date: new Date().toISOString().slice(0,10) }; try { localStorage.setItem('blue_quick_best_v1', JSON.stringify(best)); } catch (e) {} } const weakMat = Object.keys(matStats).sort((a,b) => (matStats[a].correct/matStats[a].total) - (matStats[b].correct/matStats[b].total))[0]; return '<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px;margin-bottom:16px;line-height:1.9;"><strong>⚡ المحاكي السريع:</strong> نتيجتك ' + score + '/' + total + ' · أفضل نتيجة محفوظة على جهازك: ' + best.score + '/' + best.total + (weakMat ? '<br>🎯 ركّز على: <strong>' + ({'أحياء':'الأحياء','كيمياء':'الكيمياء','فيزياء':'الفيزياء','رياضيات':'الرياضيات'})[weakMat] + '</strong>، هي الأضعف في المحاولة دي.' : '') + (lastWrongQuestions.length ? '<br>تقدر تعيد محاولة أسئلتك الغلط من زر «تدرب على أخطائك فقط» فوق.' : '') + '</div>'; })() : ''}
                ${breakdownHtml}
                <h3 style="color:#2563EB; border-bottom:2px solid #e2e8f0; padding-bottom:8px;">📋 مراجعة الإجابات والشرح التفصيلي:</h3>
                ${reviewHtml}
            </div>
        `;

        if (examKind !== 'exam') {
            const st = document.getElementById('sheet-sync-status');
            if (st) st.textContent = '📓 اتحفظ تقدمك على جهازك';
        } else sendResultToGoogleSheet({
            name: studentInfo.name,
            school: studentInfo.school,
            examTitle: activeExamTitle,
            score: score,
            total: total,
            percent: percent
        });
    };

    window.__launchCustomQuestions = function(list, title, kind, minutes) {
        if (!list || !list.length) return;
        examKind = kind || 'exam';
        isComprehensiveExam = false;
        examQuestions = list.slice();
        activeExamTitle = title || 'تدريب';
        if (!studentInfo.name) studentInfo.name = 'طالب المنصة';
        const modal = document.getElementById('exam-overlay');
        if (modal) modal.style.display = 'block';
        launchExamEngine(minutes || 0);
    };

    window.retryWrongQuestions = function() {
        if (lastWrongQuestions.length === 0) return;
        examKind = 'mistakes';
        isComprehensiveExam = false;
        examQuestions = [...lastWrongQuestions];
        activeExamTitle = "مراجعة الأخطاء: " + activeExamTitle;
        launchExamEngine(0);
    };

    window.openCertificateModal = function(score, total, percent) {
        const today = new Date().toLocaleDateString('ar-SA');
        const certWindow = window.open('', '_blank', 'width=850,height=620');
        certWindow.document.write(`
            <!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>شهادة تفوق - ${studentInfo.name}</title>
            <style>body{font-family:Tahoma,sans-serif;background:#f1f5f9;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;}.cert{width:760px;background:#fff;border:12px double #2563EB;padding:40px;text-align:center;}h1{color:#2563EB;font-size:2.2rem;}.name{font-size:1.9rem;font-weight:bold;color:#1e293b;border-bottom:2px solid #eab308;display:inline-block;padding:5px 30px;margin:15px 0;}.details{font-size:1.15rem;color:#334155;line-height:1.9;margin:20px 0;}.footer{display:flex;justify-content:space-between;margin-top:40px;padding:0 30px;font-weight:bold;color:#2563EB;}@media print{body{background:#fff;}.no-print{display:none;}}</style>
            </head><body><div class="cert"><div style="font-size:3rem;">🏅</div><h1>شهادة شكر وتفوق</h1><div>منصة بلو - قفّل التحصيلي</div>
            <p>تُمنح هذه الشهادة بكل فخر واعتزاز للطالب المتميز:</p><div class="name">${studentInfo.name}</div>
            <div class="details">وذلك لتفوقه واجتيازه <strong>(${activeExamTitle})</strong><br>بدرجة <strong>${score} من ${total}</strong> وبنسبة مئوية قدرها <strong>${percent}%</strong></div>
            <div class="footer"><div>التاريخ: ${today}</div><div>منصة بلو — قفّل التحصيلي</div></div>
            <button class="no-print" onclick="window.print()" style="margin-top:25px;background:#2563EB;color:#fff;border:none;padding:10px 25px;border-radius:8px;font-size:1rem;cursor:pointer;">🖨️ طباعة أو حفظ الشهادة PDF</button></div></body></html>
        `);
        certWindow.document.close();
    };

    window.closeExamOverlay = function() { clearInterval(examTimer); if (typeof window.__blueStopSpeech === 'function') window.__blueStopSpeech(); document.getElementById('exam-overlay').style.display = 'none'; if (typeof window.__renderBlueFeatures === 'function') window.__renderBlueFeatures(); };

    window.openTeacherPanel = function() {
        const modal = document.getElementById('exam-overlay');
        modal.style.display = 'block';
        modal.innerHTML = `
            <div style="max-width:420px; margin:60px auto; background:#fff; padding:28px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08); text-align:center;">
                <div style="font-size:2.4rem; margin-bottom:8px;">🔐</div>
                <h2 style="margin:0 0 8px; color:#1e293b;">لوحة المعلم</h2>
                <p style="color:#475569; margin:0 0 18px; line-height:1.7;">اللوحة دي خاصة بالمعلم لإنشاء الاختبارات.<br>أدخل كلمة المرور للمتابعة:</p>
                <input id="teacher-pass" type="password" inputmode="numeric" placeholder="كلمة المرور" style="width:100%; padding:12px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit; font-size:1.05rem; text-align:center; margin-bottom:10px;" onkeydown="if(event.key==='Enter') unlockTeacherPanel()">
                <div id="teacher-pass-error" style="display:none; color:#dc2626; font-weight:bold; margin-bottom:10px;">كلمة المرور غير صحيحة، حاول مرة أخرى</div>
                <button onclick="unlockTeacherPanel()" style="width:100%; background:#2563EB; color:#fff; border:none; padding:12px; border-radius:10px; font-weight:bold; cursor:pointer; font-family:inherit; font-size:1rem; margin-bottom:10px;">دخول</button>
                <button onclick="closeExamOverlay()" style="width:100%; background:#e2e8f0; color:#1e293b; border:none; padding:11px; border-radius:10px; font-weight:bold; cursor:pointer; font-family:inherit;">إلغاء والعودة</button>
            </div>
        `;
        const inp = document.getElementById('teacher-pass');
        if (inp) inp.focus();
    };

    window.unlockTeacherPanel = function() {
        const inp = document.getElementById('teacher-pass');
        if (!inp || inp.value !== TEACHER_PIN) {
            const err = document.getElementById('teacher-pass-error');
            if (err) err.style.display = 'block';
            if (inp) { inp.value = ''; inp.focus(); }
            return;
        }
        selectedForExam.clear();
        teacherSelectedLessons.clear();
        const modal = document.getElementById('exam-overlay');
        modal.style.display = 'block';
        const subjects = [...new Set(questionsBank.map(q => q.subject))];
        const subjOptions = subjects.map(s => `<option value="${s}">${s}</option>`).join('');

        modal.innerHTML = `
            <div style="max-width:800px; margin:20px auto; background:#fff; padding:25px; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:15px;">
                    <h2 style="margin:0; color:#1e293b;">🔐 لوحة المعلم - إنشاء اختبار مخصص</h2>
                    <div style="display:flex; gap:8px;">
                        <a href="${GOOGLE_DRIVE_SHEET_SEARCH}" target="_blank" style="background:#16a34a; color:#fff; text-decoration:none; padding:6px 12px; border-radius:8px; font-weight:bold; font-size:0.88rem;">📊 جدول نتائج الطلاب</a>
                        <button onclick="closeExamOverlay()" style="background:#ef4444; color:#fff; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-weight:bold;">إغلاق ✖</button>
                    </div>
                </div>
                <div style="display:grid; grid-template-columns:2fr 1fr; gap:10px; margin-bottom:14px;">
                    <input id="t-exam-title" type="text" placeholder="عنوان الاختبار" style="padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">
                    <input id="t-exam-mins" type="number" value="15" min="0" max="120" placeholder="المدة بالدقائق" style="padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">
                </div>
                <div style="background:#f8fafc; border:1px solid #e2e8f0; padding:12px; border-radius:10px; margin-bottom:14px;">
                    <label style="display:block; font-weight:bold; margin-bottom:6px; color:#2563EB;">1️⃣ اختر المقرر الدراسي:</label>
                    <select id="t-subject-filter" onchange="onTeacherSubjectChange()" style="width:100%; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit; margin-bottom:10px;">
                        <option value="all">جميع المقررات</option>
                        ${subjOptions}
                    </select>
                    <label style="display:block; font-weight:bold; margin-bottom:6px; color:#2563EB;">2️⃣ حدد درساً واحداً أو أكثر:</label>
                    <div id="t-lessons-box" style="display:flex; flex-wrap:wrap; gap:6px; max-height:130px; overflow-y:auto; padding:6px; background:#fff; border:1px solid #cbd5e1; border-radius:8px;"></div>
                </div>
                <input id="t-search" type="search" placeholder="🔍 ابحث بالكلمة في الأسئلة والدروس..." oninput="renderTeacherFilteredQuestions()" style="width:100%; padding:11px 14px; border:2px solid #2563EB; border-radius:10px; font-family:inherit; font-size:1rem; margin-bottom:12px; box-sizing:border-box;">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                    <div style="font-weight:bold;">3️⃣ الأسئلة المطابقة (<span id="filtered-q-total">0</span>) | المختار: <span id="sel-q-count" style="color:#2563EB; font-size:1.1rem;">0</span></div>
                    <div style="display:flex; gap:6px;">
                        <button type="button" onclick="selectAllFilteredQ(true)" style="background:#0284c7; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-size:0.85rem; cursor:pointer; font-family:inherit;">تحديد الكل</button>
                        <button type="button" onclick="selectRandomFilteredQ()" style="background:#2563EB; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-size:0.85rem; cursor:pointer; font-family:inherit;">🎲 اختيار عشوائي</button>
                        <button type="button" onclick="selectAllFilteredQ(false)" style="background:#64748b; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-size:0.85rem; cursor:pointer; font-family:inherit;">إلغاء التحديد</button>
                    </div>
                </div>
                <div id="t-questions-list" style="max-height:260px; overflow-y:auto; border:1px solid #cbd5e1; border-radius:8px; padding:10px; margin-bottom:15px;"></div>
                <button onclick="generateExamLink()" style="width:100%; background:#2563EB; color:#fff; border:none; padding:12px; border-radius:10px; font-weight:bold; cursor:pointer; font-family:inherit; font-size:1rem;">🔗 توليد رابط الاختبار لنسخه وإرساله للطلاب</button>
                <div id="generated-link-box" style="display:none; margin-top:15px; background:#f0fdf4; border:1px solid #86efac; padding:12px; border-radius:8px;">
                    <div style="font-weight:bold; color:#15803d; margin-bottom:8px;">✅ تم إنشاء الرابط ونسخه! أرسله لطلابك:</div>
                    <input id="final-exam-url" type="text" readonly style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px; direction:ltr; margin-bottom:10px;">
                    <button type="button" onclick="shareExamWhatsApp()" style="width:100%; background:#25D366; color:#fff; border:none; padding:10px; border-radius:8px; font-weight:bold; cursor:pointer; font-family:inherit; font-size:0.95rem;">📲 إرسال الاختبار مباشرة عبر واتساب</button>
                </div>
            </div>
        `;
        onTeacherSubjectChange();
    };

    window.onTeacherSubjectChange = function() {
        const subj = document.getElementById('t-subject-filter').value;
        teacherSelectedLessons.clear();
        const filteredBySubj = subj === 'all' ? questionsBank : questionsBank.filter(q => q.subject === subj);
        const lessons = sortBio48Lessons([...new Set(filteredBySubj.map(q => q.lesson))]);
        const lessonsBox = document.getElementById('t-lessons-box');
        lessonsBox.innerHTML = lessons.map(lesson => `
            <label style="display:inline-flex; align-items:center; gap:5px; background:#f1f5f9; padding:5px 10px; border-radius:20px; font-size:0.85rem; cursor:pointer; border:1px solid #cbd5e1;">
                <input type="checkbox" value="${lesson}" onchange="toggleTeacherLesson(this.value, this.checked)">
                <span>${lesson}</span>
            </label>
        `).join('');
        renderTeacherFilteredQuestions();
    };

    window.toggleTeacherLesson = function(lesson, checked) {
        if (checked) teacherSelectedLessons.add(lesson); else teacherSelectedLessons.delete(lesson);
        renderTeacherFilteredQuestions();
    };

    function normalizeSearchText(t) {
        return String(t || '').toLowerCase()
            .replace(/[\u064B-\u0652\u0640]/g, '')
            .replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
            .replace(/\s+/g, ' ').trim();
    }
    window.renderTeacherFilteredQuestions = function() {
        const subj = document.getElementById('t-subject-filter').value;
        const searchEl = document.getElementById('t-search');
        const term = searchEl ? normalizeSearchText(searchEl.value) : '';
        teacherCurrentFilteredIndices = [];
        questionsBank.forEach((q, idx) => {
            if ((subj === 'all' || q.subject === subj) && (teacherSelectedLessons.size === 0 || teacherSelectedLessons.has(q.lesson))) {
                if (term) {
                    const hay = normalizeSearchText([q.question, q.lesson, q.subject, materialOf(q)].join(' '));
                    if (!term.split(' ').every(w => hay.includes(w))) return;
                }
                teacherCurrentFilteredIndices.push(idx);
            }
        });
        document.getElementById('filtered-q-total').textContent = teacherCurrentFilteredIndices.length;
        const listEl = document.getElementById('t-questions-list');
        if (teacherCurrentFilteredIndices.length === 0) {
            listEl.innerHTML = `<div style="text-align:center; color:#64748b; padding:20px;">لا توجد أسئلة مطابقة لهذا الاختيار.</div>`;
            return;
        }
        listEl.innerHTML = teacherCurrentFilteredIndices.map(idx => {
            const q = questionsBank[idx];
            const isChecked = selectedForExam.has(idx) ? 'checked' : '';
            return `<label style="display:block; padding:8px; border-bottom:1px solid #f1f5f9; cursor:pointer;"><input type="checkbox" ${isChecked} onchange="toggleQSelect(${idx}, this.checked)"> <span style="font-size:0.8rem; color:#0284c7; font-weight:bold;">[${q.subject} - ${q.lesson}]</span> ${formatMathText(q.question)}</label>`;
        }).join('');
    }

    window.selectAllFilteredQ = function(selectAll) {
        teacherCurrentFilteredIndices.forEach(idx => { if (selectAll) selectedForExam.add(idx); else selectedForExam.delete(idx); });
        document.getElementById('sel-q-count').textContent = selectedForExam.size;
        renderTeacherFilteredQuestions();
    };

    window.selectRandomFilteredQ = function() {
        if (teacherCurrentFilteredIndices.length === 0) return;
        const countStr = prompt(`كم سؤالاً عشوائياً تريد اختياره من هذه الدروس؟ (المتاح: ${teacherCurrentFilteredIndices.length})`, "10");
        const num = parseInt(countStr, 10);
        if (!num || num <= 0) return;
        const shuffled = [...teacherCurrentFilteredIndices].sort(() => Math.random() - 0.5);
        shuffled.slice(0, Math.min(num, shuffled.length)).forEach(idx => selectedForExam.add(idx));
        document.getElementById('sel-q-count').textContent = selectedForExam.size;
        renderTeacherFilteredQuestions();
    };

    window.toggleQSelect = function(idx, checked) {
        if (checked) selectedForExam.add(idx); else selectedForExam.delete(idx);
        document.getElementById('sel-q-count').textContent = selectedForExam.size;
    };

    window.generateExamLink = function() {
        if (selectedForExam.size === 0) { alert("اختر سؤالاً واحداً على الأقل"); return; }
        const title = document.getElementById('t-exam-title').value.trim() || "اختبار تحصيلي - منصة بلو";
        const minsVal = parseInt(document.getElementById('t-exam-mins').value, 10);
        const mins = isNaN(minsVal) ? 15 : minsVal;
        const payload = { v: 2, t: title, m: mins, q: Array.from(selectedForExam) };
        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
        const baseUrl = window.location.origin + window.location.pathname;
        lastGeneratedUrl = `${baseUrl}?exam=${encoded}`;
        document.getElementById('generated-link-box').style.display = 'block';
        const urlInput = document.getElementById('final-exam-url');
        urlInput.value = lastGeneratedUrl;
        urlInput.select();
        navigator.clipboard?.writeText(lastGeneratedUrl);
    };

    window.shareExamWhatsApp = function() {
        if (!lastGeneratedUrl) return;
        const title = document.getElementById('t-exam-title').value.trim() || "اختبار تحصيلي - منصة بلو";
        const minsVal = parseInt(document.getElementById('t-exam-mins').value, 10);
        const timeInfo = (!isNaN(minsVal) && minsVal > 0) ? `${minsVal} دقيقة` : "مفتوح";
        const msg = `📋 *${title}*\n👨‍🏫 إعداد: منصة بلو\n❓ عدد الأسئلة: ${selectedForExam.size} سؤال\n⏱ المدة: ${timeInfo}\n\n🔗 رابط الدخول للاختبار:\n${lastGeneratedUrl}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    };
})();
