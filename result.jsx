/* global React, FIRE, ExpenseDonut, ProjectionChart, CashflowWaterfall, FireTimeline, SensitivityChart, MonteCarloChart */
const { useState: useStateR, useMemo: useMemoR, useEffect: useEffectR } = React;

function ResultStep({ data, t, lang, onBack }) {
  const [activeTier, setActiveTier] = useStateR("regular");
  const [mcSeed, setMcSeed] = useStateR(0);

  // ----- Compute core values -----
  const calc = useMemoR(() => {
    const monthly = {
      lean: FIRE.tieredMonthly(data.expenses, "lean"),
      regular: FIRE.tieredMonthly(data.expenses, "regular"),
      fat: FIRE.tieredMonthly(data.expenses, "fat"),
    };
    const fireNum = {
      lean: FIRE.fireNumber(monthly.lean, data.swr),
      regular: FIRE.fireNumber(monthly.regular, data.swr),
      fat: FIRE.fireNumber(monthly.fat, data.swr),
    };
    const liquid =
      (data.cashSavings || 0) + (data.investmentPortfolio || 0) +
      (data.cpfBalance || 0) + (data.otherAssets || 0);

    const grossIncome =
      (data.salaryYou || 0) + (data.salaryPartner || 0) +
      (data.bonus || 0) / 12 + (data.rentalIncome || 0) + (data.sideHustle || 0);

    const cpfBoost = data.cpfAuto ? ((data.salaryYou || 0) + (data.salaryPartner || 0)) * 0.37 : 0;
    const totalMonthlyIncome = grossIncome;
    const monthlySavings = Math.max(0, totalMonthlyIncome - monthly.regular) + cpfBoost;

    const yrs = {
      lean: FIRE.yearsToFire({
        startAssets: liquid, monthlySavings: Math.max(0, totalMonthlyIncome - monthly.lean) + cpfBoost,
        salaryGrowth: data.salaryGrowth, annualReturn: data.annualReturn, inflation: data.inflation,
        monthlyExpensesToday: monthly.lean, swr: data.swr,
      }),
      regular: FIRE.yearsToFire({
        startAssets: liquid, monthlySavings: Math.max(0, totalMonthlyIncome - monthly.regular) + cpfBoost,
        salaryGrowth: data.salaryGrowth, annualReturn: data.annualReturn, inflation: data.inflation,
        monthlyExpensesToday: monthly.regular, swr: data.swr,
      }),
      fat: FIRE.yearsToFire({
        startAssets: liquid, monthlySavings: Math.max(0, totalMonthlyIncome - monthly.fat) + cpfBoost,
        salaryGrowth: data.salaryGrowth, annualReturn: data.annualReturn, inflation: data.inflation,
        monthlyExpensesToday: monthly.fat, swr: data.swr,
      }),
    };

    const groups = FIRE.groupTotals(data.expenses, "regular");
    return {
      monthly, fireNum, liquid, totalMonthlyIncome, monthlySavings,
      yrs, groups, cpfBoost,
    };
  }, [data]);

  // ----- Sensitivity (regular tier) -----
  const sens = useMemoR(() => FIRE.sensitivity({
    startAssets: calc.liquid,
    monthlySavings: calc.monthlySavings,
    salaryGrowth: data.salaryGrowth,
    annualReturn: data.annualReturn,
    inflation: data.inflation,
    monthlyExpensesToday: calc.monthly.regular,
    swr: data.swr,
  }), [calc, data]);

  // ----- Monte Carlo -----
  const mc = useMemoR(() => FIRE.monteCarlo({
    startBalance: calc.fireNum[activeTier],
    monthlyExpensesToday: calc.monthly[activeTier],
    meanReturn: data.annualReturn,
    inflationMean: data.inflation,
  }), [calc, activeTier, data, mcSeed]);

  // ----- Tier cards -----
  const tiers = [
    {
      id: "lean",
      name: t("leanFire"),
      desc: t("leanDesc"),
      monthly: calc.monthly.lean,
      target: calc.fireNum.lean,
      years: calc.yrs.lean.years,
      color: "#929FB1",
      bg: "linear-gradient(135deg, #F6F7F9 0%, #FFFFFF 60%)",
    },
    {
      id: "regular",
      name: t("regularFire"),
      desc: t("regularDesc"),
      monthly: calc.monthly.regular,
      target: calc.fireNum.regular,
      years: calc.yrs.regular.years,
      color: "#0A0D11",
      bg: "linear-gradient(135deg, #EBF0FF 0%, #FFFFFF 50%)",
      featured: true,
    },
    {
      id: "fat",
      name: t("fatFire"),
      desc: t("fatDesc"),
      monthly: calc.monthly.fat,
      target: calc.fireNum.fat,
      years: calc.yrs.fat.years,
      color: "#2B873F",
      bg: "linear-gradient(135deg, #F1FFF4 0%, #FFFFFF 50%)",
    },
  ];

  const breakdown = FIRE.tieredBreakdown(data.expenses, activeTier);
  const projection = calc.yrs[activeTier];

  return (
    <div>
      {/* Hero */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--fg-muted)", marginBottom: 8 }}>
          {t("stepResult")}
        </div>
        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 56, fontWeight: 800,
          letterSpacing: "-2px", lineHeight: 1.05, marginBottom: 12, maxWidth: 760,
        }}>
          {t("resultTitle")}
        </h1>
        <p style={{ color: "var(--fg-muted)", fontSize: 17, maxWidth: 680, lineHeight: 1.5 }}>
          {t("resultIntro")}
        </p>
      </div>

      {/* Three-tier headline cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 16, marginBottom: 40 }}>
        {tiers.map((tier) => {
          const onTrack = tier.years != null && data.currentAge + tier.years <= data.retireAge;
          const active = activeTier === tier.id;
          return (
            <button
              key={tier.id}
              onClick={() => setActiveTier(tier.id)}
              style={{
                textAlign: "left", padding: 28, borderRadius: 24,
                background: tier.bg,
                border: active ? `2px solid ${tier.color}` : "1px solid var(--border-muted-card)",
                boxShadow: active ? "var(--shadow-md)" : "var(--shadow-xs)",
                cursor: "pointer", fontFamily: "var(--font-sans)",
                position: "relative", transition: "all .15s ease",
                outline: "none",
              }}
            >
              {tier.featured && (
                <div style={{
                  position: "absolute", top: 14, right: 14, padding: "3px 10px",
                  background: "#0A0D11", color: "#70FC8E", borderRadius: 9999,
                  fontSize: 10, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase",
                }}>
                  {lang === "zh" ? "推荐" : "Recommended"}
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                <span style={{ width: 10, height: 10, borderRadius: 9999, background: tier.color }} />
                <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", color: "var(--fg-muted)" }}>
                  {tier.name}
                </span>
              </div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 44, fontWeight: 800,
                letterSpacing: "-1.5px", lineHeight: 1, marginBottom: 6,
              }}>
                {FIRE.fmtMoney(tier.target, { compact: true })}
              </div>
              <div style={{ fontSize: 13, color: "var(--fg-muted)", marginBottom: 16 }}>
                {FIRE.fmtMoney(tier.monthly)} {t("monthly")} {lang === "zh" ? "支出" : "spend"}
              </div>
              <p style={{ fontSize: 13, color: "var(--fg-default)", lineHeight: 1.5, margin: 0, marginBottom: 16 }}>
                {tier.desc}
              </p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: 0.4 }}>
                    {t("yearsToFire")}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 800, fontFamily: "var(--font-display)", letterSpacing: "-0.6px" }}>
                    {tier.years == null ? "30+" : tier.years === 0 ? t("alreadyThere") : `${tier.years}`}
                    {tier.years != null && tier.years > 0 && (
                      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg-muted)", marginLeft: 4 }}>
                        {t("yearsAway")}
                      </span>
                    )}
                  </div>
                </div>
                <div style={{
                  padding: "4px 12px", borderRadius: 9999,
                  background: tier.years === 0 ? "#E9FBEF" : onTrack ? "#E9FBEF" : "#FFEDED",
                  color: tier.years === 0 ? "#2B873F" : onTrack ? "#2B873F" : "#C32B2B",
                  fontSize: 11, fontWeight: 700,
                }}>
                  {tier.years === 0 ? "✓ " + t("alreadyThere") : onTrack ? "✓ " + t("onTrack") : t("behind")}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tier-aware section */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20, marginBottom: 20 }}>
        {/* Net worth projection */}
        <div style={{ padding: 28, borderRadius: 24, background: "var(--bg-default)", border: "1px solid var(--border-muted-card)", boxShadow: "var(--shadow-xs)" }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" }}>{t("chartProjection")}</h3>
            <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "4px 0 0" }}>{t("chartProjectionSub")}</p>
          </div>
          <ProjectionChart
            history={projection.history.slice(0, Math.min(projection.history.length, 41))}
            target={calc.fireNum[activeTier]}
            currentAge={data.currentAge}
            retireAge={data.retireAge}
            lang={lang}
          />
        </div>

        {/* Expense breakdown */}
        <div style={{ padding: 28, borderRadius: 24, background: "var(--bg-default)", border: "1px solid var(--border-muted-card)", boxShadow: "var(--shadow-xs)" }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" }}>{t("chartBreakdown")}</h3>
            <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "4px 0 0" }}>
              {tiers.find((x) => x.id === activeTier).name} · {t("chartBreakdownSub")}
            </p>
          </div>
          <ExpenseDonut breakdown={breakdown} t={t} lang={lang} />
        </div>
      </div>

      {/* Cash flow + Timeline */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20, marginBottom: 20 }}>
        <div style={{ padding: 28, borderRadius: 24, background: "var(--bg-default)", border: "1px solid var(--border-muted-card)", boxShadow: "var(--shadow-xs)" }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" }}>{t("chartCashflow")}</h3>
            <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "4px 0 0" }}>{t("chartCashflowSub")}</p>
          </div>
          <CashflowWaterfall
            t={t} lang={lang}
            income={calc.totalMonthlyIncome}
            fixed={calc.groups.fixed}
            flex={calc.groups.flex}
            risk={calc.groups.risk}
            savings={Math.max(0, calc.totalMonthlyIncome - calc.monthly.regular)}
          />
        </div>

        <div style={{ padding: 28, borderRadius: 24, background: "var(--bg-default)", border: "1px solid var(--border-muted-card)", boxShadow: "var(--shadow-xs)" }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" }}>{t("chartTimeline")}</h3>
          </div>
          <FireTimeline
            t={t} lang={lang}
            currentAge={data.currentAge} retireAge={data.retireAge}
            tiers={[
              { name: t("leanFire"), years: calc.yrs.lean.years, color: "#929FB1" },
              { name: t("regularFire"), years: calc.yrs.regular.years, color: "#0A0D11" },
              { name: t("fatFire"), years: calc.yrs.fat.years, color: "#2B873F" },
            ]}
          />
        </div>
      </div>

      {/* Sensitivity + Monte Carlo */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        <div style={{ padding: 28, borderRadius: 24, background: "var(--bg-default)", border: "1px solid var(--border-muted-card)", boxShadow: "var(--shadow-xs)" }}>
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" }}>{t("chartSensitivity")}</h3>
            <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "4px 0 0" }}>{t("chartSensitivitySub")}</p>
          </div>
          <SensitivityChart scenarios={sens} lang={lang} />
        </div>

        <div style={{ padding: 28, borderRadius: 24, background: "var(--bg-default)", border: "1px solid var(--border-muted-card)", boxShadow: "var(--shadow-xs)" }}>
          <div style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div>
              <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, letterSpacing: "-0.4px" }}>{t("chartMonteCarlo")}</h3>
              <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "4px 0 0" }}>{t("chartMonteCarloSub")}</p>
            </div>
            <button
              onClick={() => setMcSeed((s) => s + 1)}
              style={{
                padding: "7px 12px", borderRadius: 9999, border: "1px solid var(--border-default)",
                background: "var(--bg-default)", fontSize: 12, fontWeight: 600, cursor: "pointer",
                fontFamily: "var(--font-sans)", flexShrink: 0,
              }}
            >
              ↻ {t("runSim")}
            </button>
          </div>
          <MonteCarloChart result={mc} years={30} lang={lang} />
        </div>
      </div>

      {/* Footer actions */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "20px 0", borderTop: "1px solid var(--border-muted)",
      }}>
        <div style={{ fontSize: 12, color: "var(--fg-muted)", maxWidth: 480 }}>{t("note")}</div>
        <button onClick={onBack} style={{
          padding: "11px 20px", borderRadius: 12, border: "1px solid var(--border-default)",
          background: "var(--bg-default)", fontSize: 14, fontWeight: 600, cursor: "pointer",
          fontFamily: "var(--font-sans)",
        }}>
          ← {t("startOver")}
        </button>
      </div>
    </div>
  );
}

window.ResultStep = ResultStep;
