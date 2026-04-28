/* global React, ReactDOM, FIRE, I18N, IncomeStep, AssetsStep, ExpensesStep, LifestyleStep, ResultStep, TweaksPanel, useTweaks, TweakSection, TweakRadio, TweakSelect, TweakToggle */
const { useState, useMemo, useEffect } = React;

const STEPS = ["income", "assets", "expenses", "lifestyle", "result"];

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "persona": "family",
  "marketScenario": "neutral",
  "showTips": true
}/*EDITMODE-END*/;

function applyScenario(data, scenario) {
  if (scenario === "bull") return { ...data, annualReturn: 0.09, inflation: 0.025 };
  if (scenario === "bear") return { ...data, annualReturn: 0.04, inflation: 0.05 };
  return data;
}

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [lang, setLang] = useState("en");
  const [step, setStep] = useState(0);

  // Initialize from persona
  const [data, setData] = useState(() => {
    const base = JSON.parse(JSON.stringify(FIRE.PERSONAS.family));
    return base;
  });

  // Apply persona switch
  useEffect(() => {
    if (tweaks.persona && FIRE.PERSONAS[tweaks.persona]) {
      setData(JSON.parse(JSON.stringify(FIRE.PERSONAS[tweaks.persona])));
    }
  }, [tweaks.persona]);

  const effectiveData = useMemo(() => applyScenario(data, tweaks.marketScenario), [data, tweaks.marketScenario]);

  const t = (key) => I18N[lang][key] || key;
  const set = (patch) => setData((d) => ({ ...d, ...patch }));

  // Initialize lucide icons (in case any get used)
  useEffect(() => {
    if (window.lucide) window.lucide.createIcons();
  }, [step]);

  const stepNames = [t("stepIncome"), t("stepAssets"), t("stepExpenses"), t("stepLifestyle"), t("stepResult")];

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-muted)" }}>
      {/* Top nav */}
      <header style={{
        background: "var(--bg-default)", borderBottom: "1px solid var(--border-muted)",
        padding: "16px 32px", position: "sticky", top: 0, zIndex: 10,
      }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, background: "#0A0D11",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#70FC8E", fontWeight: 800, fontSize: 18, letterSpacing: "-0.5px",
            }}>
              F
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.3px" }}>{t("appName")}</div>
              <div style={{ fontSize: 11, color: "var(--fg-muted)", marginTop: -2 }}>{t("subtitle")}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* Persona quick-switch */}
            <div style={{ display: "flex", gap: 4, padding: 3, background: "var(--gray-10)", borderRadius: 9999 }} className="persona-switch">
              {[
                { id: "family", label: lang === "zh" ? "家庭" : "Family" },
                { id: "couple", label: lang === "zh" ? "夫妻" : "Couple" },
                { id: "single", label: lang === "zh" ? "单身" : "Single" },
              ].map((p) => (
                <button key={p.id} onClick={() => setTweak("persona", p.id)} style={{
                  padding: "6px 12px", borderRadius: 9999, border: "none",
                  background: tweaks.persona === p.id ? "var(--bg-default)" : "transparent",
                  boxShadow: tweaks.persona === p.id ? "var(--shadow-xs)" : "none",
                  color: "var(--fg-default)", fontSize: 12, fontWeight: 600, cursor: "pointer",
                  fontFamily: "var(--font-sans)",
                }}>{p.label}</button>
              ))}
            </div>
            <button onClick={() => setLang((l) => l === "en" ? "zh" : "en")} style={{
              padding: "8px 14px", borderRadius: 9999, border: "1px solid var(--border-default)",
              background: "var(--bg-default)", fontSize: 12, fontWeight: 700, cursor: "pointer",
              fontFamily: "var(--font-sans)",
            }}>
              {t("langToggle")}
            </button>
          </div>
        </div>
      </header>

      {/* Progress stepper */}
      <div style={{ background: "var(--bg-default)", borderBottom: "1px solid var(--border-muted)", padding: "20px 32px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", alignItems: "center", gap: 0, flexWrap: "wrap" }}>
          {stepNames.map((name, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <React.Fragment key={i}>
                <button
                  onClick={() => setStep(i)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 14px", borderRadius: 9999, border: "none",
                    background: active ? "var(--gray-100)" : "transparent",
                    color: active ? "#fff" : done ? "var(--fg-default)" : "var(--fg-muted)",
                    fontWeight: 600, fontSize: 13, cursor: "pointer",
                    fontFamily: "var(--font-sans)",
                  }}
                >
                  <span style={{
                    width: 22, height: 22, borderRadius: 9999,
                    background: active ? "#70FC8E" : done ? "#2B873F" : "var(--gray-20)",
                    color: active ? "#0A0D11" : done ? "#fff" : "var(--fg-muted)",
                    fontSize: 11, fontWeight: 800,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {done ? "✓" : i + 1}
                  </span>
                  {name}
                </button>
                {i < stepNames.length - 1 && (
                  <span style={{ flex: "0 0 24px", height: 1, background: "var(--gray-30)", margin: "0 4px" }} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "40px 32px 80px" }}>
        {step === 0 && <IncomeStep data={effectiveData} set={set} t={t} lang={lang} />}
        {step === 1 && <AssetsStep data={effectiveData} set={set} t={t} lang={lang} />}
        {step === 2 && <ExpensesStep data={effectiveData} set={set} t={t} lang={lang} />}
        {step === 3 && <LifestyleStep data={effectiveData} set={set} t={t} lang={lang} />}
        {step === 4 && <ResultStep data={effectiveData} t={t} lang={lang} onBack={() => setStep(0)} />}

        {/* Step nav buttons */}
        {step < 4 && (
          <div style={{
            display: "flex", justifyContent: "space-between", marginTop: 48, gap: 16,
          }}>
            <button onClick={back} disabled={step === 0} style={{
              padding: "13px 22px", borderRadius: 12, border: "1px solid var(--border-default)",
              background: "var(--bg-default)", fontSize: 14, fontWeight: 600,
              cursor: step === 0 ? "default" : "pointer", opacity: step === 0 ? 0.4 : 1,
              fontFamily: "var(--font-sans)",
            }}>
              ← {t("back")}
            </button>
            <button onClick={next} style={{
              padding: "13px 24px", borderRadius: 12, border: "none",
              background: "#0A0D11", color: "#fff", fontSize: 14, fontWeight: 700,
              cursor: "pointer", fontFamily: "var(--font-sans)",
              display: "inline-flex", alignItems: "center", gap: 8,
              boxShadow: "var(--shadow-md)",
            }}>
              {step === 3 ? t("seeResult") : t("next")} →
            </button>
          </div>
        )}
      </main>

      {/* Tweaks panel */}
      <TweaksPanel title="Tweaks">
        <TweakSection label="Sample household">
          <TweakRadio
            label="Persona"
            value={tweaks.persona}
            onChange={(v) => setTweak("persona", v)}
            options={[
              { value: "family", label: "Family" },
              { value: "couple", label: "Couple" },
              { value: "single", label: "Single" },
            ]}
          />
        </TweakSection>
        <TweakSection label="Market scenario">
          <TweakRadio
            label="Outlook"
            value={tweaks.marketScenario}
            onChange={(v) => setTweak("marketScenario", v)}
            options={[
              { value: "bear", label: "Bear" },
              { value: "neutral", label: "Plan" },
              { value: "bull", label: "Bull" },
            ]}
          />
          <div style={{ fontSize: 11, color: "var(--fg-muted)", marginTop: 4 }}>
            Bear = 4% returns, 5% inflation. Bull = 9% returns, 2.5% inflation.
          </div>
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
