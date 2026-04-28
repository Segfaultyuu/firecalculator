/* global React */
const { useState, useMemo, useEffect, useRef } = React;

// ============================================================
// Donut chart for expense breakdown
// ============================================================
function ExpenseDonut({ breakdown, t, lang }) {
  const labels = {
    housing: { en: "Mortgage / rent", zh: "房贷 / 房租", color: "#0A0D11" },
    utilities: { en: "Utilities", zh: "水电网", color: "#404B5A" },
    groceries: { en: "Groceries", zh: "买菜", color: "#606E80" },
    eatOut: { en: "Eating out", zh: "外食", color: "#FF902E" },
    transport: { en: "Transport", zh: "交通", color: "#929FB1" },
    insurance: { en: "Insurance", zh: "保险", color: "#3765F6" },
    school: { en: "School", zh: "学费", color: "#244FD4" },
    childcare: { en: "Childcare", zh: "幼托", color: "#658AFF" },
    helper: { en: "Helper", zh: "女佣", color: "#92ACFF" },
    parents: { en: "Parents", zh: "孝亲", color: "#5CDF78" },
    entertainment: { en: "Entertainment", zh: "娱乐", color: "#F07000" },
    travel: { en: "Travel", zh: "旅游", color: "#FF5252" },
    shopping: { en: "Shopping", zh: "购物", color: "#C32B2B" },
    healthSmall: { en: "Routine health", zh: "日常医疗", color: "#2B873F" },
    healthMajor: { en: "Major-illness buffer", zh: "重病缓冲", color: "#1E6A2F" },
    other: { en: "Other", zh: "其他", color: "#B0BECB" },
  };

  const segments = breakdown
    .filter((b) => b.value > 0)
    .map((b) => ({ ...b, color: labels[b.key]?.color || "#929FB1", label: labels[b.key]?.[lang] || b.key }))
    .sort((a, b) => b.value - a.value);

  const total = segments.reduce((a, s) => a + s.value, 0);
  const size = 220;
  const thickness = 28;
  const r = size / 2 - thickness / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div style={{ display: "flex", gap: 32, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--gray-20)" strokeWidth={thickness} fill="none" />
          {segments.map((s, i) => {
            const frac = s.value / (total || 1);
            const dash = frac * c;
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={s.color}
                strokeWidth={thickness}
                fill="none"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div
          style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", textAlign: "center",
          }}
        >
          <div style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>
            {lang === "zh" ? "每月" : "monthly"}
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-1px", marginTop: 2 }}>
            {window.FIRE.fmtMoney(total, { compact: true })}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 220, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px" }}>
        {segments.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color, flexShrink: 0 }} />
            <span style={{ color: "var(--fg-default)", flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {s.label}
            </span>
            <span style={{ color: "var(--fg-muted)", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {Math.round((s.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// Net worth projection — line chart with target line
// ============================================================
function ProjectionChart({ history, target, currentAge, retireAge, lang }) {
  const W = 720, H = 280, pad = { l: 56, r: 16, t: 16, b: 32 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const maxY = Math.max(...history.map((h) => Math.max(h.assets, h.target))) * 1.05;
  const xScale = (i) => pad.l + (i / (history.length - 1)) * innerW;
  const yScale = (v) => pad.t + innerH - (v / maxY) * innerH;

  const assetsPath = history.map((h, i) => `${i === 0 ? "M" : "L"}${xScale(i)},${yScale(h.assets)}`).join(" ");
  const areaPath = `${assetsPath} L${xScale(history.length - 1)},${pad.t + innerH} L${pad.l},${pad.t + innerH} Z`;
  const targetPath = history.map((h, i) => `${i === 0 ? "M" : "L"}${xScale(i)},${yScale(h.target)}`).join(" ");

  // Find crossover point (years to fire)
  const crossIdx = history.findIndex((h) => h.assets >= h.target);

  // Y-axis ticks
  const ticks = 4;
  const tickVals = Array.from({ length: ticks + 1 }, (_, i) => (maxY * i) / ticks);

  // X-axis age labels — every 5 years
  const xLabels = history.filter((_, i) => i % 5 === 0 || i === history.length - 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      <defs>
        <linearGradient id="assetsGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#70FC8E" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#70FC8E" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* gridlines */}
      {tickVals.map((v, i) => (
        <g key={i}>
          <line
            x1={pad.l} x2={W - pad.r}
            y1={yScale(v)} y2={yScale(v)}
            stroke="var(--gray-20)" strokeWidth="1"
          />
          <text
            x={pad.l - 8} y={yScale(v) + 4}
            textAnchor="end" fontSize="11" fill="var(--fg-muted)"
            fontFamily="var(--font-text)"
          >
            {window.FIRE.fmtMoney(v, { compact: true })}
          </text>
        </g>
      ))}

      {/* x labels (age) */}
      {xLabels.map((h, i) => (
        <text
          key={i}
          x={xScale(history.indexOf(h))}
          y={H - 10}
          textAnchor="middle"
          fontSize="11"
          fill="var(--fg-muted)"
          fontFamily="var(--font-text)"
        >
          {currentAge + h.year}
        </text>
      ))}

      {/* area + line */}
      <path d={areaPath} fill="url(#assetsGrad)" />
      <path d={assetsPath} fill="none" stroke="#2B873F" strokeWidth="2.5" strokeLinejoin="round" />

      {/* target line (dashed) */}
      <path d={targetPath} fill="none" stroke="#3765F6" strokeWidth="1.75" strokeDasharray="5 4" />

      {/* crossover marker */}
      {crossIdx > 0 && (
        <g>
          <line
            x1={xScale(crossIdx)} x2={xScale(crossIdx)}
            y1={pad.t} y2={pad.t + innerH}
            stroke="#0A0D11" strokeWidth="1" strokeDasharray="2 3"
          />
          <circle cx={xScale(crossIdx)} cy={yScale(history[crossIdx].assets)} r="6" fill="#70FC8E" stroke="#0A0D11" strokeWidth="2" />
          <rect x={xScale(crossIdx) - 36} y={pad.t + 4} width="72" height="22" rx="11" fill="#0A0D11" />
          <text x={xScale(crossIdx)} y={pad.t + 19} textAnchor="middle" fill="#70FC8E" fontSize="11" fontWeight="700">
            {lang === "zh" ? `${currentAge + crossIdx} 岁` : `Age ${currentAge + crossIdx}`}
          </text>
        </g>
      )}

      {/* legend */}
      <g transform={`translate(${pad.l}, ${pad.t})`}>
        <rect x="0" y="-2" width="11" height="11" rx="2" fill="#2B873F" />
        <text x="16" y="8" fontSize="11" fill="var(--fg-default)" fontWeight="600">
          {lang === "zh" ? "你的净流动资产" : "Your investable assets"}
        </text>
        <line x1="160" y1="3" x2="180" y2="3" stroke="#3765F6" strokeWidth="2" strokeDasharray="4 3" />
        <text x="186" y="8" fontSize="11" fill="var(--fg-default)" fontWeight="600">
          {lang === "zh" ? "FIRE 目标（含通胀）" : "FIRE target (inflated)"}
        </text>
      </g>
    </svg>
  );
}

// ============================================================
// Cash-flow waterfall
// ============================================================
function CashflowWaterfall({ income, fixed, flex, risk, savings, t, lang }) {
  const W = 720, H = 220, pad = { l: 16, r: 16, t: 28, b: 40 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const total = income;

  const bars = [
    { label: t("flowIncome"), value: income, type: "in", color: "#70FC8E", running: income },
    { label: t("flowFixed"), value: -fixed, type: "out", color: "#0A0D11", running: income - fixed },
    { label: t("flowFlex"), value: -flex, type: "out", color: "#404B5A", running: income - fixed - flex },
    { label: t("flowBuffer"), value: -risk, type: "out", color: "#929FB1", running: income - fixed - flex - risk },
    { label: t("flowSavings"), value: savings, type: "result", color: "#3765F6", running: savings },
  ];

  const maxV = total * 1.1;
  const bw = innerW / bars.length - 16;
  const yScale = (v) => pad.t + innerH - (v / maxV) * innerH;
  const yZero = pad.t + innerH;

  let runner = 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {bars.map((b, i) => {
        const x = pad.l + i * (innerW / bars.length) + 8;
        let yTop, h;
        if (b.type === "in" || b.type === "result") {
          yTop = yScale(b.value);
          h = yZero - yTop;
        } else {
          // outflow: from runner down by |value|
          const top = runner;
          const bottom = runner + b.value; // value negative
          yTop = yScale(top);
          h = yScale(bottom) - yTop;
        }
        const prevRunner = runner;
        if (b.type === "in") runner = b.value;
        else if (b.type === "out") runner = runner + b.value;

        return (
          <g key={i}>
            <rect x={x} y={yTop} width={bw} height={Math.max(h, 2)} rx="6" fill={b.color} />
            <text x={x + bw / 2} y={yTop - 8} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--fg-default)">
              {window.FIRE.fmtMoney(Math.abs(b.value), { compact: true })}
            </text>
            <text x={x + bw / 2} y={H - 18} textAnchor="middle" fontSize="11" fill="var(--fg-muted)" fontWeight="600">
              {b.label}
            </text>
            {/* connector dotted line */}
            {i < bars.length - 1 && b.type !== "result" && (
              <line
                x1={x + bw} x2={x + bw + 16}
                y1={b.type === "in" ? yScale(b.value) : yScale(prevRunner + b.value)}
                y2={b.type === "in" ? yScale(b.value) : yScale(prevRunner + b.value)}
                stroke="var(--gray-30)" strokeWidth="1" strokeDasharray="2 3"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================
// Years-to-FIRE timeline (3 tiers)
// ============================================================
function FireTimeline({ tiers, currentAge, retireAge, t, lang }) {
  // tiers: [{ name, years, color }]
  const maxYears = Math.max(...tiers.map((x) => x.years || 60), retireAge - currentAge, 30);
  const W = 720, H = 200, pad = { l: 90, r: 40, t: 20, b: 40 };
  const innerW = W - pad.l - pad.r;
  const rowH = (H - pad.t - pad.b) / tiers.length;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {/* x ticks every 5 years */}
      {Array.from({ length: Math.floor(maxYears / 5) + 1 }, (_, i) => i * 5).map((yr) => {
        const x = pad.l + (yr / maxYears) * innerW;
        return (
          <g key={yr}>
            <line x1={x} y1={pad.t} x2={x} y2={H - pad.b + 4} stroke="var(--gray-20)" strokeWidth="1" />
            <text x={x} y={H - pad.b + 18} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">
              {currentAge + yr}
            </text>
          </g>
        );
      })}

      {/* target retirement line */}
      <g>
        <line
          x1={pad.l + ((retireAge - currentAge) / maxYears) * innerW}
          x2={pad.l + ((retireAge - currentAge) / maxYears) * innerW}
          y1={pad.t - 8} y2={H - pad.b + 4}
          stroke="#3765F6" strokeWidth="1.5" strokeDasharray="4 3"
        />
        <text
          x={pad.l + ((retireAge - currentAge) / maxYears) * innerW}
          y={pad.t - 12}
          textAnchor="middle" fontSize="10" fontWeight="700" fill="#3765F6"
        >
          {lang === "zh" ? "目标" : "Goal"}
        </text>
      </g>

      {tiers.map((tier, i) => {
        const y = pad.t + i * rowH + rowH / 2;
        const yrs = tier.years;
        const x = yrs == null ? pad.l + innerW : pad.l + (yrs / maxYears) * innerW;
        const onTrack = yrs != null && currentAge + yrs <= retireAge;
        return (
          <g key={i}>
            <text x={pad.l - 12} y={y + 4} textAnchor="end" fontSize="13" fontWeight="700" fill="var(--fg-default)">
              {tier.name}
            </text>
            {/* track */}
            <rect x={pad.l} y={y - 6} width={innerW} height="12" rx="6" fill="var(--gray-10)" />
            {/* bar */}
            <rect x={pad.l} y={y - 6} width={Math.max(0, x - pad.l)} height="12" rx="6" fill={tier.color} />
            {/* end marker */}
            <circle cx={x} cy={y} r="8" fill="#0A0D11" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">
              {yrs == null ? "30+" : yrs}
            </text>
            {/* label */}
            <text x={x + 14} y={y + 4} fontSize="11" fill={onTrack ? "#2B873F" : "#C32B2B"} fontWeight="700">
              {yrs == null ? (lang === "zh" ? "30+ 年" : "30+ yrs") :
                lang === "zh" ? `${yrs} 年 · ${currentAge + yrs} 岁` : `${yrs}y · age ${currentAge + yrs}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================
// Sensitivity — bar chart of years vs return scenarios
// ============================================================
function SensitivityChart({ scenarios, lang }) {
  const W = 720, H = 220, pad = { l: 56, r: 16, t: 24, b: 56 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const maxYears = Math.max(...scenarios.map((s) => s.years || 60));
  const bw = innerW / scenarios.length - 16;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {/* gridlines */}
      {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
        const v = Math.round(maxYears * f);
        const y = pad.t + innerH - f * innerH;
        return (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="var(--gray-20)" />
            <text x={pad.l - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">{v}</text>
          </g>
        );
      })}

      {scenarios.map((s, i) => {
        const x = pad.l + i * (innerW / scenarios.length) + 8;
        const yrs = s.years || maxYears;
        const h = (yrs / maxYears) * innerH;
        const y = pad.t + innerH - h;
        const isBase = Math.abs(s.delta) < 0.001;
        const color = s.delta > 0 ? "#70FC8E" : s.delta < 0 ? "#FF902E" : "#0A0D11";
        return (
          <g key={i}>
            <rect x={x} y={y} width={bw} height={h} rx="8" fill={color} />
            <text x={x + bw / 2} y={y - 8} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--fg-default)">
              {s.years == null ? "30+" : `${s.years}y`}
            </text>
            <text x={x + bw / 2} y={H - 28} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--fg-default)">
              {(s.return * 100).toFixed(1)}%
            </text>
            <text x={x + bw / 2} y={H - 12} textAnchor="middle" fontSize="10" fill="var(--fg-muted)">
              {isBase ? (lang === "zh" ? "你的预期" : "Your plan")
                : s.delta > 0 ? (lang === "zh" ? "牛市" : "Bull")
                : (lang === "zh" ? "熊市" : "Bear")}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================
// Monte Carlo — scatter of trajectories + success rate dial
// ============================================================
function MonteCarloChart({ result, years, lang }) {
  const W = 720, H = 260, pad = { l: 56, r: 16, t: 16, b: 32 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const allMax = Math.max(
    ...result.trajectories.flat(),
    1
  );
  const xScale = (i) => pad.l + (i / years) * innerW;
  const yScale = (v) => pad.t + innerH - (v / allMax) * innerH;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 200px", gap: 24, alignItems: "center" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {/* gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
          const v = allMax * f;
          const y = pad.t + innerH - f * innerH;
          return (
            <g key={i}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="var(--gray-20)" />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--fg-muted)">
                {window.FIRE.fmtMoney(v, { compact: true })}
              </text>
            </g>
          );
        })}
        {/* x labels */}
        {[0, 5, 10, 15, 20, 25, 30].filter((y) => y <= years).map((y) => (
          <text key={y} x={xScale(y)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">
            {lang === "zh" ? `${y} 年` : `Yr ${y}`}
          </text>
        ))}

        {/* trajectories */}
        {result.trajectories.map((traj, ti) => {
          const path = traj.map((v, i) => `${i === 0 ? "M" : "L"}${xScale(i)},${yScale(v)}`).join(" ");
          const failed = traj[traj.length - 1] <= 0;
          return (
            <path
              key={ti}
              d={path}
              fill="none"
              stroke={failed ? "#FF5252" : "#70FC8E"}
              strokeWidth="0.8"
              opacity="0.4"
            />
          );
        })}
      </svg>

      <div style={{ textAlign: "center" }}>
        <div style={{ position: "relative", width: 160, height: 160, margin: "0 auto" }}>
          <svg width="160" height="160" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="80" cy="80" r="68" stroke="var(--gray-20)" strokeWidth="14" fill="none" />
            <circle
              cx="80" cy="80" r="68"
              stroke={result.successRate > 0.85 ? "#2B873F" : result.successRate > 0.65 ? "#F07000" : "#E53E3E"}
              strokeWidth="14" fill="none"
              strokeDasharray={`${result.successRate * 2 * Math.PI * 68} ${2 * Math.PI * 68}`}
              strokeLinecap="round"
            />
          </svg>
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
          }}>
            <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-1.5px" }}>
              {Math.round(result.successRate * 100)}%
            </div>
            <div style={{ fontSize: 10, color: "var(--fg-muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6 }}>
              {lang === "zh" ? "成功率" : "success rate"}
            </div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 8 }}>
          {lang === "zh"
            ? `1000 次模拟 · ${result.trials} 次完成`
            : `${result.trials} simulations`}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ExpenseDonut, ProjectionChart, CashflowWaterfall, FireTimeline, SensitivityChart, MonteCarloChart });
