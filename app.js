// مخزن بيانات المواد والمقررات والدروس
const QUESTION_BANK = {
  biology: {
    name: "الأحياء",
      
    courses: [
      {
        id: "bio-1",
        name: "أحياء 1",
        lessons: [
          {
            id: "bio1-l1",
            name: "1. دراسة الحياة",
            questions: [
              {
                id: "bio1-l1-q1",
                year: 2024,
                text: "قام باحث أحياء بدراسة الهندسة الزراعية لبعض النباتات وإمكانية مقاومتها للحشرات والأمراض، فإن هذا الباحث يعمل على....",
                options: ["حماية البيئة", "البحث في الأمراض", "تحسين الزراعة", "دراسة الأنواع"],
                correctIndex: 2
              },
              {
                id: "bio1-l1-q2",
                year: 2021,
                text: "أول من كتب وصفاً للحصبة والجدري هو العالم:",
                options: ["ابن سينا", "ابن البيطار", "أبو بكر الرازي", "تشارلز درو"],
                correctIndex: 2
              },
              {
                id: "bio1-l1-q3",
                year: 2025,
                text: "أي الحالات الآتية تحدث للإنسان وتعد مثالاً للوصول إلى الاتزان الداخلي؟",
                options: ["زيادة كتلة الجسم ليصبح بالغاً", "إنتاج نسل قادر على التزاوج", "إفراز العرق لخفض درجة حرارة الجسم", "إحداث ردة فعل نتيجة مثير ما"],
                correctIndex: 2
              },
              {
                id: "bio1-l1-q4",
                year: 2025,
                text: "انخفاض مفاجئ في درجة حرارة الهواء جعلك تشعر بقشعريرة، أي العبارات التالية صحيح؟",
                options: ["انخفاض الحرارة مثير والقشعريرة استجابة", "انخفاض الحرارة استجابة والقشعريرة مثير", "انخفاض الحرارة مثير والقشعريرة مثير", "انخفاض الحرارة استجابة والقشعريرة استجابة"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q5",
                year: 2024,
                text: "تنظيم الظروف الداخلية للفرد من أجل الحفاظ على حياته يطلق عليه:",
                options: ["النمو", "الاتزان الداخلي", "الاستنتاج", "القانون العلمي"],
                correctIndex: 1
              },
              {
                id: "bio1-l1-q6",
                year: 2025,
                text: "في رحلة علمية لإحدى المستنقعات المائية شاهد الطلاب أنواعاً من الضفادع وأخذوا صوراً مختلفة لها، هذه الطريقة العلمية تسمى:",
                options: ["الملاحظة", "الفرضية", "الاستنتاج", "النظرية"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q7",
                year: 2025,
                text: "عندما تقوم بدراسة حقل ولفت انتباهك نبات غريب، أي الخطوات العلمية التالية تقوم بها أولاً للقيام بالبحث العلمي؟",
                options: ["الملاحظة", "فرض فرضية", "الاستنتاج", "التجربة"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q8",
                year: 2024,
                text: "قام عالم بمراقبة أسد لمعرفة سلوكه عند اصطياده الفريسة، ما الذي يمثل ما قام به العالم؟",
                options: ["ملاحظة", "فرضية", "استنتاج", "تجربة"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q9",
                year: 2025,
                text: "عندما يقوم باحث بدراسة وقراءة حول موضوع معين، ثم يعرض نتائجه على علماء آخرين ليقوموا بتجربتها، ويتم قبول صحتها في الوسط العلمي من خلال الدلائل والبراهين، الطريقة التي استعملها العالم تسمى؟",
                options: ["علم", "فرضية", "نظرية", "استقصاء"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q10",
                year: 2025,
                text: "عند دراسة أثر إضافة الغذاء على تكاثر طيور النورس، قسمت عينة الدراسة إلى مجموعتين: الأولى تركت تحصل على غذائها كالمعتاد والثانية أعطيت مزيداً من الغذاء، أي العبارات التالية ينطبق على هذه التجربة؟",
                options: ["المجموعة الأولى تجريبية والثانية ضابطة", "المجموعة الأولى ضابطة والثانية تجريبية", "المجموعة الأولى تعرضت لمتغير مستقل يراد اختباره", "الغذاء المضاف متغير تابع وطريقة التكاثر متغير مستقل"],
                correctIndex: 1
              },
              {
                id: "bio1-l1-q11",
                year: 2025,
                text: "لدينا نبتتان، النبتة الأولى يضاف عليها الماء مرة في الأسبوع، والثانية يضاف عليها الماء ثلاث مرات في الأسبوع. يعتبر الماء في هذه التجربة:",
                options: ["متغير مستقل", "متغير تابع", "ضابط", "معايرة"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q12",
                year: 2024,
                text: "في تجربة إطعام حيوان كمية غذاء إضافية لرؤية مدى تأثيرها على التفكير، ما هو العامل المستقل في التجربة؟",
                options: ["نوع الغذاء الإضافي", "كمية الغذاء الإضافي", "الفترة الزمنية", "القدرة على التفكير"],
                correctIndex: 1
              },
              {
                id: "bio1-l1-q13",
                year: 2024,
                text: "تفسير ظاهرة طبيعية بناءً على مشاهدات واستقصاءات مع مرور الزمن، هذا النص يعبر عن...",
                options: ["النظرية", "الفرضية", "الاستنتاج", "القانون العلمي"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q14",
                year: 2024,
                text: "كيف يستطيع الباحث الوصول إلى المعلومة في وقت قصير؟",
                options: ["الرسوم البيانية", "الفرضية", "تحليل الوحدات", "النظرية"],
                correctIndex: 0
              },
              {
                id: "bio1-l1-q15",
                year: 2024,
                text: "ظاهرة مدعومة بالأدلة والتجارب يسمى تفسير...",
                options: ["التكيف", "التأقلم", "النظرية العلمية", "الاستقصاء"],
                correctIndex: 2
              },
              {
                id: "bio1-l1-q16",
                year: 2024,
                text: "كيف يمكن لعالم التأكد من صحة نتائج تجربة ما؟",
                options: ["استخدام النظام المتري", "مراجعة الأقران", "الاستنتاج", "تكوين فرضية جديدة"],
                correctIndex: 1
              },
              {
                id: "bio1-l1-q17",
                year: 2020,
                text: "يتم التأكد من صحة الفرضية من عدمها عن طريق:",
                options: ["التصميم", "التجربة", "التحليل", "الملاحظة"],
                correctIndex: 1
              },
              {
                id: "bio1-l1-q18",
                year: 2023,
                text: "جملة (المادة لا تفنى ولا تستحدث) تمثل:",
                options: ["التجربة", "الفرضية", "القانون العلمي", "النظرية"],
                correctIndex: 2
              },
              {
                id: "bio1-l1-q19",
                year: 2023,
                text: "عند دراسة أثر الضوء على إنتاج الثمار مع ثبات درجة الحرارة وكمية الماء فإن العامل...",
                options: ["المستقل هو إنتاج الثمار", "المستقل هو الضوء", "التابع هو كمية الماء", "التابع هو درجة الحرارة"],
                correctIndex: 1
              },
              {
                id: "bio1-l1-q20",
                year: 2023,
                text: "في تجربة ما على نباتين (أ) و(ب)، تم تغطية النبات (أ) بكيس أسود، وترك الآخر دون تغطية، وتوفرت نفس الظروف للنباتين، وبعد عدة أيام ضعف نمو النبات (أ)، ونما بشكل جيد (ب)، أي من العبارات الآتية يمثل المتغير المستقل؟",
                options: ["التربة والماء", "ضوء الشمس", "الفترة الزمنية", "تغير نمو النبات"],
                correctIndex: 1
              }
            ]
          }
        ]
      }
    ]
  },

  },
  chemistry: {
    name: "الكيمياء",
    courses: []
  },
  physics: {
    name: "الفيزياء",
    courses: []
  },
  math: {
    name: "الرياضيات",
    courses: []
  }
};

const MISTAKES_STORAGE_KEY = "tahseel_mistakes_v1";

const state = {
  questions: [],
  currentIndex: 0,
  answers: {},
  title: "اختبار تحصيلي",
  badge: "اختبار",
  durationSeconds: 0,
  remainingSeconds: 0,
  timerId: null
};

// تجميع كل الأسئلة مع بيانات المادة والمقرر والدرس
function getAllQuestions() {
  const list = [];
  Object.entries(QUESTION_BANK).forEach(([subjectKey, subjectObj]) => {
    (subjectObj.courses || []).forEach((course) => {
      (course.lessons || []).forEach((lesson) => {
        (lesson.questions || []).forEach((q, idx) => {
          list.push({
            id: q.id || `${subjectKey}-${course.id || course.name}-${lesson.id || lesson.name}-${idx + 1}`,
            subjectKey,
            subjectName: subjectObj.name,
            courseName: course.name,
            lessonName: lesson.name,
            text: q.text,
            options: q.options,
            correctIndex: q.correctIndex
          });
        });
      });
    });
  });
  return list;
}

function getMistakesIds() {
  try {
    return JSON.parse(localStorage.getItem(MISTAKES_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveMistakeIds(ids) {
  const current = new Set(getMistakesIds());
  ids.forEach((id) => current.add(id));
  localStorage.setItem(MISTAKES_STORAGE_KEY, JSON.stringify([...current]));
  updateMistakesBadge();
}

function updateMistakesBadge() {
  const badge = document.getElementById("mistakesCountBadge");
  if (badge) badge.textContent = getMistakesIds().length;
}

function updateSubjectCounts() {
  Object.keys(QUESTION_BANK).forEach((subj) => {
    const count = getAllQuestions().filter((q) => q.subjectKey === subj).length;
    const meta = document.getElementById(`meta-${subj}`);
    if (meta) {
      const coursesCount = (QUESTION_BANK[subj].courses || []).length;
      meta.textContent = `${coursesCount} مقررات • ${count} سؤال`;
    }
  });
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// تعبئة قوائم المقررات والدروس حسب المادة
function populateCoursesAndLessons(subjectKey, courseSelectId, lessonSelectId) {
  const courseSelect = document.getElementById(courseSelectId);
  const lessonSelect = document.getElementById(lessonSelectId);
  if (!courseSelect || !lessonSelect) return;

  const courses = QUESTION_BANK[subjectKey]?.courses || [];
  courseSelect.innerHTML = "";
  lessonSelect.innerHTML = "";

  if (!courses.length) {
    courseSelect.innerHTML = `<option value="">لا توجد مقررات مضافة بعد</option>`;
    lessonSelect.innerHTML = `<option value="">لا توجد دروس مضافة بعد</option>`;
    return;
  }

  courses.forEach((course, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = course.name;
    courseSelect.appendChild(opt);
  });

  fillLessonsForCourse(subjectKey, 0, lessonSelect);
}

function fillLessonsForCourse(subjectKey, courseIndex, lessonSelect) {
  const lessons = QUESTION_BANK[subjectKey]?.courses?.[courseIndex]?.lessons || [];
  lessonSelect.innerHTML = "";
  if (!lessons.length) {
    lessonSelect.innerHTML = `<option value="">لا توجد دروس مضافة بعد</option>`;
    return;
  }
  lessons.forEach((lesson, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = `${lesson.name} (${(lesson.questions || []).length} سؤال)`;
    lessonSelect.appendChild(opt);
  });
}

// فتح مستعرض المقررات والدروس لمادة معينة
function openSubjectExplorer(subjectKey) {
  const explorer = document.getElementById("curriculumExplorer");
  const titleEl = document.getElementById("explorerTitle");
  const listEl = document.getElementById("coursesList");
  const subjObj = QUESTION_BANK[subjectKey];

  titleEl.textContent = `مقررات ودروس ${subjObj.name}`;
  listEl.innerHTML = "";

  if (!subjObj.courses.length) {
    listEl.innerHTML = `<p class="panel-desc">لم تُضف مقررات ودروس في ${subjObj.name} بعد. سنبدأ بإضافتها خطوة بخطوة.</p>`;
  } else {
    subjObj.courses.forEach((course, cIdx) => {
      const block = document.createElement("div");
      block.className = "course-block";

      const head = document.createElement("div");
      head.className = "course-title-bar";
      head.innerHTML = `<strong>${course.name}</strong>`;

      const startCourseBtn = document.createElement("button");
      startCourseBtn.type = "button";
      startCourseBtn.className = "btn-secondary btn-sm";
      startCourseBtn.textContent = "اختبار المقرر (15 د)";
      startCourseBtn.addEventListener("click", () => {
        const pool = getAllQuestions().filter(
          (q) => q.subjectKey === subjectKey && q.courseName === course.name
        );
        launchQuiz({
          questions: shuffleArray(pool),
          title: `${subjObj.name} - ${course.name}`,
          badge: "مقرر محدد",
          durationMinutes: 15
        });
      });
      head.appendChild(startCourseBtn);

      const lessonsGrid = document.createElement("div");
      lessonsGrid.className = "lessons-grid";

      (course.lessons || []).forEach((lesson) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "lesson-chip-btn";
        chip.textContent = `${lesson.name} (${(lesson.questions || []).length})`;
        chip.addEventListener("click", () => {
          const pool = getAllQuestions().filter(
            (q) =>
              q.subjectKey === subjectKey &&
              q.courseName === course.name &&
              q.lessonName === lesson.name
          );
          launchQuiz({
            questions: shuffleArray(pool),
            title: `${course.name} • ${lesson.name}`,
            badge: "درس محدد",
            durationMinutes: 10
          });
        });
        lessonsGrid.appendChild(chip);
      });

      block.appendChild(head);
      block.appendChild(lessonsGrid);
      listEl.appendChild(block);
    });
  }

  explorer.classList.remove("hidden");
  explorer.scrollIntoView({ behavior: "smooth" });
}

// تشغيل الاختبار مع المؤقت
function launchQuiz({ questions, title, badge, durationMinutes }) {
  if (!questions.length) {
    alert("لا توجد أسئلة متاحة لهذا الاختيار حاليًا. سنضيف الأسئلة خطوة بخطوة.");
    return;
  }

  clearInterval(state.timerId);
  state.questions = questions;
  state.currentIndex = 0;
  state.answers = {};
  state.title = title;
  state.badge = badge;
  state.durationSeconds = Math.max(0, Number(durationMinutes || 0) * 60);
  state.remainingSeconds = state.durationSeconds;

  document.getElementById("resultPanel").classList.add("hidden");
  document.getElementById("quizRunnerPanel").classList.remove("hidden");
  document.getElementById("quizModeBadge").textContent = badge;
  document.getElementById("quizRunnerTitle").textContent = title;

  renderTimer();
  if (state.durationSeconds > 0) {
    state.timerId = setInterval(() => {
      state.remainingSeconds -= 1;
      renderTimer();
      if (state.remainingSeconds <= 0) {
        clearInterval(state.timerId);
        finishQuiz(true);
      }
    }, 1000);
  }

  renderQuestion();
  document.getElementById("quizRunnerPanel").scrollIntoView({ behavior: "smooth" });
}

function renderTimer() {
  const timerEl = document.getElementById("quizTimerText");
  if (state.durationSeconds <= 0) {
    timerEl.textContent = "⏱️ وقت مفتوح";
    timerEl.classList.remove("warning");
    return;
  }
  const mins = Math.floor(state.remainingSeconds / 60);
  const secs = state.remainingSeconds % 60;
  timerEl.textContent = `⏱️ ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  timerEl.classList.toggle("warning", state.remainingSeconds <= 60);
}

function renderQuestion() {
  const q = state.questions[state.currentIndex];
  document.getElementById("quizProgressText").textContent =
    `سؤال ${state.currentIndex + 1} من ${state.questions.length}`;

  document.getElementById("questionTags").innerHTML = `
    <span class="tag-chip">${q.subjectName}</span>
    <span class="tag-chip">${q.courseName}</span>
    <span class="tag-chip">${q.lessonName}</span>
  `;

  document.getElementById("questionText").textContent = q.text;
  const optionsList = document.getElementById("optionsList");
  optionsList.innerHTML = "";

  q.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn" + (state.answers[q.id] === idx ? " selected" : "");
    btn.textContent = optText;
    btn.addEventListener("click", () => {
      state.answers[q.id] = idx;
      renderQuestion();
    });
    optionsList.appendChild(btn);
  });

  document.getElementById("prevQuestionBtn").disabled = state.currentIndex === 0;
  const isLast = state.currentIndex === state.questions.length - 1;
  document.getElementById("nextQuestionBtn").classList.toggle("hidden", isLast);
  document.getElementById("submitQuizBtn").classList.toggle("hidden", !isLast);
}

let lastSessionMistakes = [];

function finishQuiz(autoByTimer = false) {
  clearInterval(state.timerId);
  let correctCount = 0;
  const mistakes = [];

  state.questions.forEach((q) => {
    if (state.answers[q.id] === q.correctIndex) {
      correctCount += 1;
    } else {
      mistakes.push({
        question: q,
        chosenIndex: state.answers[q.id]
      });
    }
  });

  lastSessionMistakes = mistakes.map((m) => m.question);
  saveMistakeIds(lastSessionMistakes.map((q) => q.id));

  document.getElementById("quizRunnerPanel").classList.add("hidden");
  const resultPanel = document.getElementById("resultPanel");
  resultPanel.classList.remove("hidden");

  const percent = Math.round((correctCount / state.questions.length) * 100);
  const timerNote = autoByTimer ? " (انتهى الوقت وتم التسليم تلقائيًا)" : "";
  document.getElementById("scoreSummary").textContent =
    `الدرجة: ${correctCount} من ${state.questions.length} (${percent}%)${timerNote}`;

  const reviewEl = document.getElementById("reviewMistakesList");
  reviewEl.innerHTML = "";
  if (!mistakes.length) {
    reviewEl.innerHTML = `<p class="panel-desc">ممتاز! لم ترتكب أخطاء في هذا الاختبار.</p>`;
  } else {
    mistakes.forEach(({ question, chosenIndex }) => {
      const item = document.createElement("div");
      item.className = "review-item";
      const chosenText = chosenIndex !== undefined ? question.options[chosenIndex] : "لم تتم الإجابة";
      const correctText = question.options[question.correctIndex];
      item.innerHTML = `
        <div><strong>${question.text}</strong></div>
        <div>إجابتك: ${chosenText}</div>
        <div>الإجابة الصحيحة: <strong>${correctText}</strong></div>
      `;
      reviewEl.appendChild(item);
    });
  }

  resultPanel.scrollIntoView({ behavior: "smooth" });
}

// ربط الأحداث
document.addEventListener("DOMContentLoaded", () => {
  updateMistakesBadge();
  updateSubjectCounts();

  populateCoursesAndLessons("biology", "selfCourseSelect", "selfLessonSelect");
  populateCoursesAndLessons("biology", "teacherCourseSelect", "teacherLessonSelect");

  document.querySelectorAll(".subject-card").forEach((card) => {
    card.addEventListener("click", () => openSubjectExplorer(card.dataset.subject));
  });
  document.getElementById("closeExplorerBtn").addEventListener("click", () => {
    document.getElementById("curriculumExplorer").classList.add("hidden");
  });

  // إعداد اختبر نفسك
  const selfScopeSelect = document.getElementById("selfScopeSelect");
  const toggleSelfFields = () => {
    const scope = selfScopeSelect.value;
    document.getElementById("selfSubjectGroup").classList.toggle("hidden", scope === "comprehensive" || scope === "multi_subject");
    document.getElementById("selfMultiSubjectGroup").classList.toggle("hidden", scope !== "multi_subject");
    document.getElementById("selfCourseGroup").classList.toggle("hidden", scope !== "course" && scope !== "lesson");
    document.getElementById("selfLessonGroup").classList.toggle("hidden", scope !== "lesson");
  };
  selfScopeSelect.addEventListener("change", toggleSelfFields);
  toggleSelfFields();

  document.getElementById("selfSubjectSelect").addEventListener("change", (e) => {
    populateCoursesAndLessons(e.target.value, "selfCourseSelect", "selfLessonSelect");
  });
  document.getElementById("selfCourseSelect").addEventListener("change", (e) => {
    const subj = document.getElementById("selfSubjectSelect").value;
    fillLessonsForCourse(subj, Number(e.target.value || 0), document.getElementById("selfLessonSelect"));
  });

  document.getElementById("startSelfQuizBtn").addEventListener("click", () => {
    const scope = selfScopeSelect.value;
    const subjKey = document.getElementById("selfSubjectSelect").value;
    const courseIdx = Number(document.getElementById("selfCourseSelect").value || 0);
    const lessonIdx = Number(document.getElementById("selfLessonSelect").value || 0);
    const count = Math.max(1, Number(document.getElementById("selfQuestionCount").value || 15));
    const duration = Math.max(0, Number(document.getElementById("selfDurationMinutes").value || 0));

    let pool = getAllQuestions();
    let label = "اختبر نفسك";

    if (scope === "single_subject") {
      pool = pool.filter((q) => q.subjectKey === subjKey);
      label = `اختبار ${QUESTION_BANK[subjKey].name}`;
    } else if (scope === "multi_subject") {
      const checked = [...document.querySelectorAll("#selfMultiSubjectGroup input:checked")].map((i) => i.value);
      pool = pool.filter((q) => checked.includes(q.subjectKey));
      label = "اختبار مدمج للمواد";
    } else if (scope === "course") {
      const courseName = QUESTION_BANK[subjKey]?.courses?.[courseIdx]?.name;
      pool = pool.filter((q) => q.subjectKey === subjKey && q.courseName === courseName);
      label = courseName || "مقرر محدد";
    } else if (scope === "lesson") {
      const courseObj = QUESTION_BANK[subjKey]?.courses?.[courseIdx];
      const lessonObj = courseObj?.lessons?.[lessonIdx];
      pool = pool.filter(
        (q) => q.subjectKey === subjKey && q.courseName === courseObj?.name && q.lessonName === lessonObj?.name
      );
      label = lessonObj?.name || "درس محدد";
    } else {
      label = "اختبار تحصيلي شامل";
    }

    launchQuiz({
      questions: shuffleArray(pool).slice(0, count),
      title: label,
      badge: "اختبر نفسك",
      durationMinutes: duration
    });
  });

  document.getElementById("practiceMistakesBtn").addEventListener("click", () => {
    const ids = new Set(getMistakesIds());
    const pool = getAllQuestions().filter((q) => ids.has(q.id));
    const duration = Math.max(0, Number(document.getElementById("selfDurationMinutes").value || 0));
    launchQuiz({
      questions: shuffleArray(pool),
      title: "التدرب على الأخطاء السابقة",
      badge: "مراجعة الأخطاء",
      durationMinutes: duration
    });
  });

  // إعداد المحاكي الشامل
  document.getElementById("startSimBtn").addEventListener("click", () => {
    const count = Math.max(1, Number(document.getElementById("simQuestionCount").value || 20));
    const duration = Math.max(0, Number(document.getElementById("simDurationMinutes").value || 15));
    launchQuiz({
      questions: shuffleArray(getAllQuestions()).slice(0, count),
      title: "محاكي الاختبار التحصيلي الشامل",
      badge: "محاكي شامل",
      durationMinutes: duration
    });
  });

  document.getElementById("cancelSimBtn").addEventListener("click", () => {
    document.getElementById("simSetupPanel").scrollIntoView({ behavior: "smooth" });
  });

  // بوابة المعلم وواتساب
  const teacherTypeSelect = document.getElementById("teacherExamType");
  const toggleTeacherFields = () => {
    const t = teacherTypeSelect.value;
    document.getElementById("teacherSubjectGroup").classList.toggle("hidden", t === "comprehensive");
    document.getElementById("teacherCourseGroup").classList.toggle("hidden", t !== "course" && t !== "lesson");
    document.getElementById("teacherLessonGroup").classList.toggle("hidden", t !== "lesson");
  };
  teacherTypeSelect.addEventListener("change", toggleTeacherFields);
  toggleTeacherFields();

  document.getElementById("teacherTimeMode").addEventListener("change", (e) => {
    document.getElementById("teacherDurationGroup").classList.toggle("hidden", e.target.value === "untimed");
  });

  document.getElementById("generateWhatsappBtn").addEventListener("click", () => {
    const title = document.getElementById("teacherExamTitle").value.trim() || "اختبار تحصيلي تجريبي";
    const timeMode = document.getElementById("teacherTimeMode").value;
    const mins = timeMode === "untimed" ? 0 : Math.max(1, Number(document.getElementById("teacherDurationMinutes").value || 10));
    const count = Math.max(1, Number(document.getElementById("teacherQuestionCount").value || 15));
    const type = teacherTypeSelect.value;

    const params = new URLSearchParams({
      title,
      type,
      minutes: String(mins),
      count: String(count)
    });

    if (type !== "comprehensive") {
      params.set("subject", document.getElementById("teacherSubjectSelect").value);
    }
    if (type === "course" || type === "lesson") {
      params.set("courseIdx", document.getElementById("teacherCourseSelect").value || "0");
    }
    if (type === "lesson") {
      params.set("lessonIdx", document.getElementById("teacherLessonSelect").value || "0");
    }

    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const fullUrl = `${baseUrl}?${params.toString()}`;

    document.getElementById("generatedShareUrl").value = fullUrl;
    const waText = encodeURIComponent(`${title}\nالمدة: ${mins > 0 ? mins + " دقيقة" : "وقت مفتوح"}\nرابط الاختبار:\n${fullUrl}`);
    document.getElementById("directWhatsappAnchor").href = `https://wa.me/?text=${waText}`;
    document.getElementById("whatsappShareBox").classList.remove("hidden");
  });

  document.getElementById("copyShareUrlBtn").addEventListener("click", () => {
    const input = document.getElementById("generatedShareUrl");
    input.select();
    navigator.clipboard?.writeText(input.value);
  });

  // أزرار التنقل في الاختبار
  document.getElementById("prevQuestionBtn").addEventListener("click", () => {
    if (state.currentIndex > 0) {
      state.currentIndex -= 1;
      renderQuestion();
    }
  });
  document.getElementById("nextQuestionBtn").addEventListener("click", () => {
    if (state.currentIndex < state.questions.length - 1) {
      state.currentIndex += 1;
      renderQuestion();
    }
  });
  document.getElementById("submitQuizBtn").addEventListener("click", () => finishQuiz(false));
  document.getElementById("exitQuizBtn").addEventListener("click", () => {
    clearInterval(state.timerId);
    document.getElementById("quizRunnerPanel").classList.add("hidden");
  });

  document.getElementById("backToHomeBtn").addEventListener("click", () => {
    document.getElementById("resultPanel").classList.add("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("retryMistakesFromResultBtn").addEventListener("click", () => {
    launchQuiz({
      questions: shuffleArray(lastSessionMistakes),
      title: "إعادة التدرب على أخطاء الاختبار",
      badge: "تصحيح الأخطاء",
      durationMinutes: 10
    });
  });

  // اختصارات الأزرار العلوية
  document.getElementById("openSelfBtn").addEventListener("click", () => {
    document.getElementById("selfSetupPanel").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("openSimBtn").addEventListener("click", () => {
    document.getElementById("simSetupPanel").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("openTeacherBtn").addEventListener("click", () => {
    document.getElementById("teacherPanel").scrollIntoView({ behavior: "smooth" });
  });
});
