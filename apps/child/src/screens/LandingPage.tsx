import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import type { ArtName } from "../art";
import { Art } from "../components/Art";
import { backState } from "../navigation";
import "./landing.css";

type SectionId = "idea" | "how" | "programs" | "family";

/** The vivid card families from the design system (`.tone-*`). */
type Tone = "blue" | "orange" | "green" | "purple" | "pink" | "teal";

const TONE_CYCLE: ReadonlyArray<Tone> = ["blue", "orange", "green", "purple", "pink", "teal"];

function toneAt(index: number): Tone {
  return TONE_CYCLE[index % TONE_CYCLE.length];
}

const NAV_LINKS: ReadonlyArray<{ id: SectionId; label: string }> = [
  { id: "idea", label: "الفكرة" },
  { id: "how", label: "كيف يعمل" },
  { id: "programs", label: "البرامج" },
  { id: "family", label: "للأسرة والمختص" },
];

const HERO_POINTS = ["برامج مبنية على دراسة متأنية من المختصين", "بالعربية وبالصوت", "بلا إحباط ولا مقارنة"];

interface ArtCard {
  art: ArtName;
  title: string;
  text: string;
}

const IDEA_CARDS: ReadonlyArray<ArtCard> = [
  { art: "ui-pin", title: "يبدأ من مستوى طفلك", text: "اختبار قصير يحدّد نقطة البداية في كل مهارة." },
  { art: "ui-games", title: "يتعلّم وهو يلعب", text: "أنشطة قصيرة ومحطات ونجوم تجعل التدريب اليومي ممتعًا." },
  { art: "ui-chart", title: "تقدّم يمكن قياسه", text: "مستوى لكل مهارة يتحسّن مع كل نشاط ينجح فيه الطفل." },
];

const STEPS: ReadonlyArray<{ title: string; text: string }> = [
  { title: "اختبار تشخيصي قصير", text: "لعبة قصيرة بلا علامات خطأ تحدّد نقطة البداية." },
  { title: "خطة مناسبة لكل طفل", text: "مستوى خاص لكل مهارة يتكيّف تلقائيًا مع تقدّمه." },
  { title: "رحلات وأنشطة متدرّجة", text: "جزر ومحطات ونجوم وأوسمة في كل خطوة." },
  { title: "متابعة مستمرة", text: "تقارير للأسرة والمختص تُظهر التقدّم وتساعد على تعديل الخطة." },
];

const PROGRAM_POINTS: ReadonlyArray<{ art: ArtName; text: string }> = [
  { art: "world-books", text: "تسع مهارات أساسية للقراءة" },
  { art: "ui-map", text: "تدرّج مدروس في الصعوبة" },
  { art: "ui-check", text: "شروط إتقان لكل مرحلة" },
  { art: "ui-gear", text: "متابعة وتعديل من المختص" },
];

const SKILLS: ReadonlyArray<{ art: ArtName; name: string }> = [
  { art: "game-ear", name: "تنمية الإدراك السمعي" },
  { art: "game-picture", name: "الإدراك البصري" },
  { art: "game-brain", name: "التمييز بين الحروف المتشابهة" },
  { art: "game-puzzle", name: "فك الرموز القرائية" },
  { art: "game-headphone", name: "الوعي الصوتي" },
  { art: "world-castle", name: "تكوين المفردات" },
  { art: "world-palette", name: "التهجئة" },
  { art: "world-books", name: "الاسترسال القرائي" },
  { art: "game-bulb", name: "الفهم القرائي" },
];

const SAFE_CARDS: ReadonlyArray<ArtCard> = [
  { art: "ui-seedling", title: "بلا علامات خطأ حمراء", text: "تُسجَّل الأخطاء بهدوء للمتابعة فقط، ويسمع الطفل التشجيع دائمًا." },
  { art: "ui-sparkles", title: "بلا مقارنة بين الأطفال", text: "يقارن الطفل نفسه بنفسه فقط." },
  { art: "game-headphone", title: "بالعربية وبالصوت", text: "تعليمات مسموعة وأيقونات واضحة، لأن القراءة هي التحدّي." },
  { art: "ui-moon", title: "وقت شاشة متوازن", text: "يحدّد الأهل وقتًا يوميًا، وتنتهي الجلسة بلطف." },
];

const AUDIENCES: ReadonlyArray<{ art: ArtName; tone: Tone; title: string; items: ReadonlyArray<string> }> = [
  {
    art: "ui-home",
    tone: "orange",
    title: "للأسرة",
    items: ["ملف خاص لكل طفل", "ملخص أسبوعي للتقدّم", "تحديد وقت اللعب اليومي", "ربط الطفل بمختصه برمز دعوة"],
  },
  {
    art: "ui-chart",
    tone: "blue",
    title: "للمختص",
    items: ["متابعة الحالات في لوحة واحدة", "منحنى تقدّم لكل مهارة", "سجل الأنشطة والمحاولات", "تعديل خطة كل طفل ومستواه"],
  },
];

/** Decorative letter tiles on the hero card. */
const FLOATING_LETTERS = ["أ", "ب", "ت", "ج", "د", "س"];

/**
 * In-page navigation by scrolling, so no `#` ever enters the URL. Focus
 * follows the scroll so keyboard and screen reader users land on the section too.
 */
function scrollToSection(id: SectionId): void {
  const section = document.getElementById(id);
  if (section === null) {
    return;
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  section.focus({ preventScroll: true });
}

function CheckList({ items }: { items: ReadonlyArray<string> }) {
  return (
    <ul className="landing-checks">
      {items.map((item) => (
        <li key={item}>
          <span className="landing-check-mark" aria-hidden="true">
            ✓
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Public landing page: explains the product; the header pill is its only way in. */
export function LandingPage() {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);

  // Sections fade up as they enter the viewport (CSS skips the effect under reduced motion).
  useEffect(() => {
    const root = rootRef.current;
    if (root === null) {
      return;
    }
    const targets = Array.from(root.querySelectorAll<HTMLElement>(".landing-reveal"));
    if (typeof IntersectionObserver === "undefined") {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  const year = new Date().getFullYear();

  return (
    <div className="landing" ref={rootRef}>
      <header className="landing-header">
        <div className="landing-container landing-header-row">
          <span className="landing-logo">
            <Art name="ui-owl" className="landing-logo-owl" />
            <span className="landing-logo-text">رفيق</span>
          </span>
          <nav className="landing-nav" aria-label="أقسام الصفحة">
            {NAV_LINKS.map((link) => (
              <button key={link.id} type="button" className="landing-nav-link" onClick={() => scrollToSection(link.id)}>
                {link.label}
              </button>
            ))}
          </nav>
          <button type="button" className="landing-login" onClick={() => void navigate("/login", { state: backState("/") })}>
            <Art name="ui-key" className="landing-login-icon" />
            تسجيل الدخول
          </button>
        </div>
      </header>

      <main>
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <span className="landing-chip">
                <Art name="ui-sparkles" className="landing-chip-icon" />
                لصعوبات التعلّم عند الأطفال
              </span>
              <h1 id="landing-title" className="landing-title">
                رحلة ممتعة نحو <span className="landing-title-mark">قراءة أسهل</span>
              </h1>
              <p className="landing-lead">
                رفيق تطبيق عربي يساعد الأطفال الذين يواجهون صعوبات التعلّم على التقدّم خطوة بخطوة،
                من خلال ألعاب وأنشطة ممتعة، بمتابعة الأسرة والمختص.
              </p>
              <CheckList items={HERO_POINTS} />
              <button type="button" className="landing-text-link" onClick={() => scrollToSection("how")}>
                اكتشف كيف يعمل
                <span aria-hidden="true">←</span>
              </button>
            </div>

            <div className="landing-hero-visual" aria-hidden="true">
              <div className="landing-hero-card tone-blue">
                <Art name="ui-owl" className="landing-hero-owl" />
                <p className="landing-hero-name">رفيق</p>
                <div className="landing-hero-letters">
                  {FLOATING_LETTERS.map((letter, index) => (
                    <span key={letter} className={`landing-letter tone-${toneAt(index + 1)}`}>
                      {letter}
                    </span>
                  ))}
                </div>
              </div>
              <span className="landing-float-chip landing-float-chip-stars">
                <Art name="ui-star" />3 نجوم
              </span>
              <span className="landing-float-chip landing-float-chip-badge">
                <Art name="ui-medal" />
                وسام جديد
              </span>
              <Art name="ui-sparkles" className="landing-hero-spark" />
            </div>
          </div>
        </section>

        <section id="idea" className="landing-section" aria-labelledby="idea-title" tabIndex={-1}>
          <div className="landing-container landing-reveal">
            <h2 id="idea-title" className="landing-h2">
              كل طفل يستطيع أن يقرأ… بطريقته
            </h2>
            <p className="landing-section-lead">
              صعوبات التعلّم لا تعني ضعف الذكاء. يحتاج الطفل إلى تدريب مناسب لمستواه، يتكرّر بلطف ويُشعره بالنجاح؛ لذلك
              حوّلنا التدريب العلاجي إلى رحلة يلعبها الطفل كل يوم، ويتابعها الكبار بوضوح.
            </p>
            <ul className="landing-grid landing-grid-3 landing-worlds">
              {IDEA_CARDS.map((card, index) => (
                <li key={card.title} className={`landing-world tone-${toneAt(index)}`}>
                  <Art name={card.art} className="landing-world-art" />
                  <h3 className="landing-world-title">{card.title}</h3>
                  <p className="landing-world-text">{card.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="landing-section" aria-labelledby="how-title" tabIndex={-1}>
          <div className="landing-container landing-reveal">
            <h2 id="how-title" className="landing-h2">
              كيف يعمل رفيق؟
            </h2>
            <ol className="landing-grid landing-grid-4 landing-steps">
              {STEPS.map((step, index) => (
                <li key={step.title} className={`landing-card landing-step tone-${toneAt(index)}`}>
                  <span className="landing-step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <h3 className="landing-card-title">{step.title}</h3>
                  <p className="landing-card-text">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="programs" className="landing-section" aria-labelledby="programs-title" tabIndex={-1}>
          <div className="landing-container landing-reveal">
            <h2 id="programs-title" className="landing-h2">
              برامج مبنية على دراسة متأنية من المختصين
            </h2>
            <p className="landing-section-lead">
              لم تُصمَّم الأنشطة عشوائيًا: كل برنامج في رفيق أُعدّ بعد دراسة متأنية من مختصين في صعوبات التعلّم،
              ورُتّبت مهاراته من الأسهل إلى الأصعب، ولكل مرحلة شروط إتقان واضحة قبل الانتقال إلى ما بعدها.
            </p>
            <ul className="landing-grid landing-grid-4 landing-points">
              {PROGRAM_POINTS.map((point) => (
                <li key={point.text} className="landing-point">
                  <Art name={point.art} className="landing-point-icon" />
                  {point.text}
                </li>
              ))}
            </ul>
            <ol className="landing-grid landing-grid-3 landing-skills" aria-label="المهارات التسع">
              {SKILLS.map((skill, index) => (
                <li key={skill.name} className={`landing-skill tone-${toneAt(index)}`}>
                  <Art name={skill.art} className="landing-skill-icon" />
                  <span className="landing-skill-name">{skill.name}</span>
                  <span className="landing-skill-number" aria-hidden="true">
                    {index + 1}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing-section" aria-labelledby="safe-title">
          <div className="landing-container landing-reveal">
            <h2 id="safe-title" className="landing-h2">
              مصمَّم ليشعر الطفل بالنجاح
            </h2>
            <ul className="landing-grid landing-grid-4">
              {SAFE_CARDS.map((card, index) => (
                <li key={card.title} className={`landing-card landing-safe tone-${toneAt(index + 2)}`}>
                  <span className="landing-card-icon">
                    <Art name={card.art} />
                  </span>
                  <h3 className="landing-card-title">{card.title}</h3>
                  <p className="landing-card-text">{card.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="family" className="landing-section" aria-labelledby="family-title" tabIndex={-1}>
          <div className="landing-container landing-reveal">
            <h2 id="family-title" className="landing-h2">
              للأسرة والمختص
            </h2>
            <div className="landing-grid landing-grid-2">
              {AUDIENCES.map((audience) => (
                <article key={audience.title} className={`landing-card landing-audience tone-${audience.tone}`}>
                  <h3 className="landing-audience-title">
                    <span className="landing-card-icon">
                      <Art name={audience.art} />
                    </span>
                    {audience.title}
                  </h3>
                  <CheckList items={audience.items} />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-closing" aria-labelledby="closing-title">
          <div className="landing-container landing-reveal">
            <div className="landing-closing-box tone-purple">
              <Art name="ui-rocket" className="landing-closing-art" />
              <div>
                <h2 id="closing-title" className="landing-closing-title">
                  ابدأ رحلة طفلك اليوم
                </h2>
                <p className="landing-closing-text">سجّل الدخول، اختر ملف طفلك، وانطلقا معًا إلى أول محطة.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-row">
          <p>
            <Art name="ui-owl" className="landing-footer-owl" />
            رفيق — منصة عربية لتشخيص صعوبات التعلّم وعلاجها
          </p>
          <p>© {year}</p>
        </div>
      </footer>
    </div>
  );
}
