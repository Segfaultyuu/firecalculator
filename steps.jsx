/* global React, FIRE */
const { useState: useStateS, useMemo: useMemoS } = React;

// =============== Common form atoms ===============
function Field({ label, hint, children, suffix }) {
  return (
    <label style={{ display: "block", marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--fg-default)", marginBottom: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>{label}</span>
        {suffix && <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500 }}>{suffix}</span>}
      </div>
      {children}
      {hint && <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 6, lineHeight: 1.5 }}>{hint}</div>}
    </label>
  );
}

function MoneyInput({ value, onChange, prefix = "S$", placeholder = "0" }) {
  return (
    <div style={{ position: "relative" }}>
      <span style={{
        position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
        color: "var(--fg-muted)", fontSize: 14, fontWeight: 500, pointerEvents: "none",
      }}>{prefix}</span>
      <input
        type="number"
        value={value === 0 ? "" : value}
        placeholder={placeholder}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        style={{
          width: "100%", boxSizing: "border-box",
          padding: "11px 14px 11px 40px",
          border: "1px solid var(--border-muted-input)", borderRadius: 10,
          fontSize: 15, fontWeight: 600, fontFamily: "var(--font-sans)",
          background: "var(--bg-default)", color: "var(--fg-default)", outline: "none",
          fontVariantNumeric: "tabular-nums",
        }}
        onFocus={(e) => { e.target.style.borderColor = "var(--secondary-50)"; e.target.style.boxShadow = "var(--focus-ring)"; }}
        onBlur={(e) => { e.target.style.borderColor = "var(--border-muted-input)"; e.target.style.boxShadow = "none"; }}
      />
    </div>
  );
}

function PctSlider({ value, onChange, min = 0, max = 0.1, step = 0.0025, label }) {
  return (
    <div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: "#0A0D11" }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: "var(--fg-muted)" }}>
        <span>{(min * 100).toFixed(1)}%</span>
        <span style={{ fontWeight: 700, color: "var(--fg-default)", fontSize: 14 }}>{(value * 100).toFixed(2)}%</span>
        <span>{(max * 100).toFixed(1)}%</span>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "8px 12px", border: "1px solid var(--border-default)",
        borderRadius: 9999, background: checked ? "var(--gray-100)" : "var(--bg-default)",
        color: checked ? "#fff" : "var(--fg-default)", cursor: "pointer",
        fontSize: 13, fontWeight: 600, fontFamily: "var(--font-sans)",
      }}
    >
      <span style={{
        width: 28, height: 16, borderRadius: 9999,
        background: checked ? "#70FC8E" : "var(--gray-30)", position: "relative", transition: "background .2s",
      }}>
        <span style={{
          position: "absolute", top: 2, left: checked ? 14 : 2,
          width: 12, height: 12, borderRadius: 9999, background: "#fff",
          transition: "left .2s",
        }} />
      </span>
      {label}
    </button>
  );
}

// =============== Income step ===============
function IncomeStep({ data, set, t, lang }) {
  const totalMonthly =
    (data.salaryYou || 0) +
    (data.salaryPartner || 0) +
    (data.bonus || 0) / 12 +
    (data.rentalIncome || 0) +
    (data.sideHustle || 0);

  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 800, letterSpacing: "-1.2px", marginBottom: 8 }}>
        {t("incomeTitle")}
      </h2>
      <p style={{ color: "var(--fg-muted)", fontSize: 15, marginTop: 0, marginBottom: 32, maxWidth: 600 }}>{t("incomeIntro")}</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
        <Field label={t("salaryYou")} suffix={t("monthly")}>
          <MoneyInput value={data.salaryYou} onChange={(v) => set({ salaryYou: v })} />
        </Field>
        <Field label={t("salaryPartner")} suffix={t("monthly")}>
          <MoneyInput value={data.salaryPartner} onChange={(v) => set({ salaryPartner: v })} />
        </Field>
        <Field label={t("bonus")} suffix={t("yearly")}>
          <MoneyInput value={data.bonus} onChange={(v) => set({ bonus: v })} />
        </Field>
        <Field label={t("sideHustle")} suffix={t("monthly")}>
          <MoneyInput value={data.sideHustle} onChange={(v) => set({ sideHustle: v })} />
        </Field>
        <Field label={t("rentalIncome")} suffix={t("monthly")}>
          <MoneyInput value={data.rentalIncome} onChange={(v) => set({ rentalIncome: v })} />
        </Field>
        <Field label={t("salaryGrowth")} hint={lang === "zh" ? "每年加薪幅度" : "Annual raise expectation"}>
          <PctSlider value={data.salaryGrowth} onChange={(v) => set({ salaryGrowth: v })} min={0} max={0.1} step={0.005} />
        </Field>
      </div>

      <div style={{ marginTop: 16 }}>
        <Toggle checked={data.cpfAuto} onChange={(v) => set({ cpfAuto: v })} label={t("cpfAuto")} />
        <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 6 }}>{t("cpfAutoHint")}</div>
      </div>

      {/* Summary card */}
      <div style={{
        marginTop: 32, padding: 24, borderRadius: 20,
        background: "linear-gradient(135deg, #F1FFF4 0%, #FFFFFF 60%)",
        border: "1px solid var(--border-muted-card)",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24,
      }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--fg-muted)" }}>
            {t("monthlyTotal")}
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 44, fontWeight: 800, letterSpacing: "-1.5px", marginTop: 4 }}>
            {FIRE.fmtMoney(totalMonthly)}
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 13, color: "var(--fg-muted)" }}>
          <div>{lang === "zh" ? "年化" : "Annualized"}</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "var(--fg-default)", fontVariantNumeric: "tabular-nums" }}>
            {FIRE.fmtMoney(totalMonthly * 12, { compact: true })}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============== Assets step ===============
function AssetsStep({ data, set, t, lang }) {
  const liquid = (data.cashSavings || 0) + (data.investmentPortfolio || 0) + (data.cpfBalance || 0) + (data.otherAssets || 0);
  const netWorth = liquid + (data.propertyValue || 0) - (data.propertyLoan || 0);

  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 800, letterSpacing: "-1.2px", marginBottom: 8 }}>
        {t("assetsTitle")}
      </h2>
      <p style={{ color: "var(--fg-muted)", fontSize: 15, marginTop: 0, marginBottom: 32, maxWidth: 600 }}>{t("assetsIntro")}</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
        <Field label={t("cashSavings")}><MoneyInput value={data.cashSavings} onChange={(v) => set({ cashSavings: v })} /></Field>
        <Field label={t("investmentPortfolio")}><MoneyInput value={data.investmentPortfolio} onChange={(v) => set({ investmentPortfolio: v })} /></Field>
        <Field label={t("cpfBalance")} hint={lang === "zh" ? "OA 与 SA 通常计入" : "Counts toward retirement"}>
          <MoneyInput value={data.cpfBalance} onChange={(v) => set({ cpfBalance: v })} />
        </Field>
        <Field label={t("otherAssets")}><MoneyInput value={data.otherAssets} onChange={(v) => set({ otherAssets: v })} /></Field>
        <Field label={t("propertyValue")} hint={lang === "zh" ? "自住房不计入 FIRE 数字" : "Not part of FIRE number"}>
          <MoneyInput value={data.propertyValue} onChange={(v) => set({ propertyValue: v })} />
        </Field>
        <Field label={t("propertyLoan")}><MoneyInput value={data.propertyLoan} onChange={(v) => set({ propertyLoan: v })} /></Field>
      </div>

      <div style={{
        marginTop: 32, padding: 24, borderRadius: 20,
        background: "linear-gradient(135deg, #EBF0FF 0%, #FFFFFF 60%)",
        border: "1px solid var(--border-muted-card)",
        display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24,
      }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--fg-muted)" }}>
            {t("netLiquid")}
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 36, fontWeight: 800, letterSpacing: "-1.2px", marginTop: 4 }}>
            {FIRE.fmtMoney(liquid)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--fg-muted)" }}>
            {t("netWorth")}
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 36, fontWeight: 800, letterSpacing: "-1.2px", marginTop: 4, color: "#244FD4" }}>
            {FIRE.fmtMoney(netWorth)}
          </div>
        </div>
      </div>
    </div>
  );
}

// =============== Expenses step ===============
function ExpensesStep({ data, set, t, lang }) {
  const tierLabels = [
    { id: "lean", name: t("leanFire"), color: "#929FB1" },
    { id: "regular", name: t("regularFire"), color: "#0A0D11" },
    { id: "fat", name: t("fatFire"), color: "#2B873F" },
  ];

  const groups = [
    {
      id: "fixed", label: t("catFixed"),
      items: ["housing", "utilities", "insurance", "school", "childcare", "helper", "parents", "transport", "groceries"],
    },
    {
      id: "flex", label: t("catFlex"),
      items: ["eatOut", "travel", "entertainment", "shopping", "other"],
    },
    {
      id: "risk", label: t("catRisk"),
      items: ["healthSmall", "healthMajor"],
    },
  ];

  const labelMap = {
    housing: t("expHousing"), utilities: t("expUtilities"), groceries: t("expGroceries"),
    eatOut: t("expEatOut"), transport: t("expTransport"), insurance: t("expInsurance"),
    school: t("expSchool"), childcare: t("expChildcare"), helper: t("expHelper"),
    parents: t("expParents"), entertainment: t("expEntertainment"), travel: t("expTravel"),
    shopping: t("expShopping"), healthSmall: t("expHealthSmall"), healthMajor: t("expHealthMajor"),
    other: t("expOther"),
  };

  const totalLean = FIRE.tieredMonthly(data.expenses, "lean");
  const totalReg = FIRE.tieredMonthly(data.expenses, "regular");
  const totalFat = FIRE.tieredMonthly(data.expenses, "fat");

  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 800, letterSpacing: "-1.2px", marginBottom: 8 }}>
        {t("expensesTitle")}
      </h2>
      <p style={{ color: "var(--fg-muted)", fontSize: 15, marginTop: 0, marginBottom: 32, maxWidth: 640 }}>{t("expensesIntro")}</p>

      {/* tier preview cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 32 }}>
        {[["lean", totalLean, "#929FB1", t("leanFire")], ["regular", totalReg, "#0A0D11", t("regularFire")], ["fat", totalFat, "#2B873F", t("fatFire")]].map(([id, val, color, name]) => (
          <div key={id} style={{
            padding: 16, borderRadius: 16, border: "1px solid var(--border-muted-card)",
            background: "var(--bg-default)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 9999, background: color }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: 0.4 }}>
                {name}
              </span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, fontFamily: "var(--font-display)", letterSpacing: "-0.8px" }}>
              {FIRE.fmtMoney(val)}
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--fg-muted)", marginLeft: 4 }}>/mo</span>
            </div>
          </div>
        ))}
      </div>

      {/* Expense groups */}
      {groups.map((g) => {
        const groupTotal = g.items.reduce((a, k) => a + (data.expenses[k] || 0), 0);
        return (
          <div key={g.id} style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, letterSpacing: "-0.3px" }}>{g.label}</h3>
              <div style={{ fontSize: 13, color: "var(--fg-muted)" }}>
                {FIRE.fmtMoney(groupTotal)}<span style={{ marginLeft: 4 }}>{t("monthly")}</span>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              {g.items.map((k) => {
                const def = FIRE.TIER_DEFAULTS[k];
                return (
                  <div key={k} style={{
                    padding: 14, borderRadius: 12, border: "1px solid var(--border-muted-card)",
                    background: "var(--bg-default)",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{labelMap[k]}</span>
                      <div style={{ display: "flex", gap: 3 }}>
                        {/* visual chip showing which tiers include this */}
                        {["lean", "regular", "fat"].map((tier) => {
                          const w = def[tier];
                          return (
                            <span key={tier} title={`${tier}: ${(w * 100).toFixed(0)}%`} style={{
                              width: 6, height: 6, borderRadius: 9999,
                              background: w >= 1 ? "#2B873F" : w > 0 ? "#FF902E" : "var(--gray-30)",
                            }} />
                          );
                        })}
                      </div>
                    </div>
                    <MoneyInput
                      value={data.expenses[k] || 0}
                      onChange={(v) => set({ expenses: { ...data.expenses, [k]: v } })}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Tier indicator legend */}
      <div style={{
        marginTop: 16, padding: 14, background: "var(--bg-muted)", borderRadius: 12,
        fontSize: 12, color: "var(--fg-muted)", display: "flex", gap: 20, flexWrap: "wrap",
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: "#2B873F" }} />
          {lang === "zh" ? "完全计入" : "Fully included"}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: "#FF902E" }} />
          {lang === "zh" ? "部分计入" : "Partial"}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: "var(--gray-30)" }} />
          {lang === "zh" ? "不计入" : "Excluded"}
        </span>
        <span style={{ marginLeft: "auto" }}>
          {lang === "zh" ? "三个圆点对应 Lean / Regular / Fat 三档" : "Three dots = Lean / Regular / Fat tiers"}
        </span>
      </div>
    </div>
  );
}

// =============== Lifestyle / Risk step ===============
function LifestyleStep({ data, set, t, lang }) {
  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 800, letterSpacing: "-1.2px", marginBottom: 8 }}>
        {t("lifestyleTitle")}
      </h2>
      <p style={{ color: "var(--fg-muted)", fontSize: 15, marginTop: 0, marginBottom: 32, maxWidth: 600 }}>
        {lang === "zh"
          ? "微调通胀、回报和安全边际。新加坡最近三年通胀偏高，建议留更多空间。"
          : "Tune inflation, returns, and your safety margin. SG inflation has run hotter recently — leave headroom."}
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
        <Field label={t("inflationLabel")} hint={t("inflationHint")}>
          <PctSlider value={data.inflation} onChange={(v) => set({ inflation: v })} min={0.01} max={0.07} step={0.0025} />
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            {[
              { label: lang === "zh" ? "长期 2.5%" : "Long-term 2.5%", v: 0.025 },
              { label: lang === "zh" ? "近年 4%" : "Recent 4%", v: 0.04 },
              { label: lang === "zh" ? "保守 5%" : "Cautious 5%", v: 0.05 },
            ].map((p) => (
              <button key={p.v} onClick={() => set({ inflation: p.v })} style={{
                padding: "5px 10px", borderRadius: 9999,
                border: "1px solid var(--border-default)",
                background: Math.abs(data.inflation - p.v) < 0.001 ? "var(--gray-100)" : "var(--bg-default)",
                color: Math.abs(data.inflation - p.v) < 0.001 ? "#fff" : "var(--fg-default)",
                fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-sans)",
              }}>{p.label}</button>
            ))}
          </div>
        </Field>

        <Field label={t("returnsLabel")} hint={lang === "zh" ? "全球股票长期约 7% 名义。债券组合更低。" : "Global equities ~7% nominal long-term. Bond mix lower."}>
          <PctSlider value={data.annualReturn} onChange={(v) => set({ annualReturn: v })} min={0.02} max={0.12} step={0.0025} />
        </Field>

        <Field label={t("sworLabel")} hint={t("sworHint")}>
          <PctSlider value={data.swr} onChange={(v) => set({ swr: v })} min={0.025} max={0.06} step={0.0025} />
        </Field>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Field label={t("currentAge")}>
            <input
              type="number"
              value={data.currentAge}
              onChange={(e) => set({ currentAge: parseInt(e.target.value) || 0 })}
              style={{
                width: "100%", boxSizing: "border-box", padding: "11px 14px",
                border: "1px solid var(--border-muted-input)", borderRadius: 10,
                fontSize: 15, fontWeight: 600, fontFamily: "var(--font-sans)",
                background: "var(--bg-default)",
              }}
            />
          </Field>
          <Field label={t("retireAge")}>
            <input
              type="number"
              value={data.retireAge}
              onChange={(e) => set({ retireAge: parseInt(e.target.value) || 0 })}
              style={{
                width: "100%", boxSizing: "border-box", padding: "11px 14px",
                border: "1px solid var(--border-muted-input)", borderRadius: 10,
                fontSize: 15, fontWeight: 600, fontFamily: "var(--font-sans)",
                background: "var(--bg-default)",
              }}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { IncomeStep, AssetsStep, ExpensesStep, LifestyleStep, Field, MoneyInput, PctSlider, Toggle });
