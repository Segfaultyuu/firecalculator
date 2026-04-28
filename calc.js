// FIRE Math — pure JS, no React
// All currency in SGD. Returns are nominal where noted.

(function () {
  // ----- Format helpers -----
  function fmtMoney(n, opts = {}) {
    if (n === null || n === undefined || isNaN(n)) n = 0;
    const abs = Math.abs(n);
    const sign = n < 0 ? "-" : "";
    if (opts.compact && abs >= 1_000_000) {
      return `${sign}S$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2)}M`;
    }
    if (opts.compact && abs >= 1_000) {
      return `${sign}S$${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
    }
    return `${sign}S$${abs.toLocaleString("en-SG", {
      maximumFractionDigits: opts.decimals ?? 0,
    })}`;
  }

  function fmtPct(n, decimals = 1) {
    return `${(n * 100).toFixed(decimals)}%`;
  }

  // ----- Tier definitions -----
  // Each expense item carries flags { lean, regular, fat } scaling 0..1
  // Lean = essentials only; Regular = essentials + most flex; Fat = everything
  const TIER_DEFAULTS = {
    // fixed essentials — full weight in all tiers
    housing: { lean: 1, regular: 1, fat: 1, group: "fixed" },
    utilities: { lean: 1, regular: 1, fat: 1, group: "fixed" },
    insurance: { lean: 1, regular: 1, fat: 1, group: "fixed" },
    school: { lean: 1, regular: 1, fat: 1, group: "fixed" },
    childcare: { lean: 1, regular: 1, fat: 1, group: "fixed" },
    helper: { lean: 0, regular: 1, fat: 1, group: "fixed" }, // lean drops helper
    parents: { lean: 1, regular: 1, fat: 1, group: "fixed" },
    transport: { lean: 0.5, regular: 1, fat: 1, group: "fixed" }, // lean = MRT only
    groceries: { lean: 0.7, regular: 1, fat: 1, group: "fixed" }, // cheaper basket

    // flex — heavily reduced in lean
    eatOut: { lean: 0, regular: 0.4, fat: 1, group: "flex" },
    travel: { lean: 0, regular: 0.5, fat: 1, group: "flex" },
    entertainment: { lean: 0.2, regular: 0.7, fat: 1, group: "flex" },
    shopping: { lean: 0.2, regular: 0.6, fat: 1, group: "flex" },
    other: { lean: 0.1, regular: 0.5, fat: 1, group: "flex" },

    // risk buffers — partial in lean
    healthSmall: { lean: 1, regular: 1, fat: 1, group: "risk" },
    healthMajor: { lean: 0.5, regular: 1, fat: 1.5, group: "risk" }, // fat oversizes the buffer
  };

  function tieredMonthly(expenses, tier) {
    let total = 0;
    for (const k of Object.keys(expenses)) {
      const def = TIER_DEFAULTS[k];
      if (!def) continue;
      total += (expenses[k] || 0) * def[tier];
    }
    return total;
  }

  function tieredBreakdown(expenses, tier) {
    // returns array of { key, group, value }
    const out = [];
    for (const k of Object.keys(expenses)) {
      const def = TIER_DEFAULTS[k];
      if (!def) continue;
      const v = (expenses[k] || 0) * def[tier];
      if (v > 0) out.push({ key: k, group: def.group, value: v });
    }
    return out;
  }

  function groupTotals(expenses, tier) {
    const totals = { fixed: 0, flex: 0, risk: 0 };
    for (const k of Object.keys(expenses)) {
      const def = TIER_DEFAULTS[k];
      if (!def) continue;
      totals[def.group] += (expenses[k] || 0) * def[tier];
    }
    return totals;
  }

  // ----- FIRE number -----
  // FIRE number = annual expenses / SWR (nominal, today's dollars)
  function fireNumber(monthlyExpenses, swr) {
    return (monthlyExpenses * 12) / swr;
  }

  // ----- Years to FIRE -----
  // Simulate net worth growth: invest savings monthly, returns compound, expenses inflate
  // Stop when investable assets >= inflated FIRE target.
  function yearsToFire({
    startAssets,
    monthlySavings,
    salaryGrowth,
    annualReturn,
    inflation,
    monthlyExpensesToday,
    swr,
    maxYears = 60,
  }) {
    let assets = startAssets;
    let monthlyExp = monthlyExpensesToday;
    let savings = monthlySavings;
    const history = [{ year: 0, assets, target: fireNumber(monthlyExp, swr) }];

    for (let y = 1; y <= maxYears; y++) {
      // monthly compounding within the year
      const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
      for (let m = 0; m < 12; m++) {
        assets = assets * (1 + monthlyReturn) + savings;
      }
      // grow savings & inflate expenses for next year
      savings = savings * (1 + salaryGrowth);
      monthlyExp = monthlyExp * (1 + inflation);
      const target = fireNumber(monthlyExp, swr);
      history.push({ year: y, assets, target });
      if (assets >= target) {
        return { years: y, history, achieved: true };
      }
    }
    return { years: null, history, achieved: false };
  }

  // ----- Sensitivity -----
  // Vary annualReturn in steps, return years-to-FIRE
  function sensitivity(params, returnDeltas = [-0.04, -0.02, 0, 0.02, 0.04]) {
    return returnDeltas.map((d) => {
      const r = Math.max(0, params.annualReturn + d);
      const out = yearsToFire({ ...params, annualReturn: r });
      return { delta: d, return: r, years: out.years, achieved: out.achieved };
    });
  }

  // ----- Monte Carlo -----
  // 1000 trials of 30-year retirement: starting from FIRE number, draw inflation-adjusted
  // monthly expenses, returns drawn from N(meanReturn, returnStdev).
  function monteCarlo({
    startBalance,
    monthlyExpensesToday,
    meanReturn = 0.06,
    returnStdev = 0.15,
    inflationMean = 0.025,
    inflationStdev = 0.015,
    years = 30,
    trials = 1000,
  }) {
    function randNorm() {
      // Box–Muller
      const u = 1 - Math.random();
      const v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    let successes = 0;
    const finalBalances = [];
    const trajectorySamples = []; // sample 50 trajectories for chart

    for (let t = 0; t < trials; t++) {
      let bal = startBalance;
      let monthlyExp = monthlyExpensesToday;
      const traj = [bal];
      let failed = false;

      for (let y = 0; y < years; y++) {
        const yearReturn = meanReturn + returnStdev * randNorm();
        const yearInflation = Math.max(-0.01, inflationMean + inflationStdev * randNorm());
        const monthlyR = Math.pow(1 + Math.max(-0.5, yearReturn), 1 / 12) - 1;
        for (let m = 0; m < 12; m++) {
          bal = bal * (1 + monthlyR) - monthlyExp;
          if (bal <= 0) {
            bal = 0;
            failed = true;
            break;
          }
        }
        monthlyExp *= 1 + yearInflation;
        traj.push(bal);
        if (failed) break;
      }
      if (!failed) successes++;
      finalBalances.push(bal);
      if (t < 50) trajectorySamples.push(traj);
    }

    finalBalances.sort((a, b) => a - b);
    return {
      successRate: successes / trials,
      median: finalBalances[Math.floor(trials / 2)],
      p10: finalBalances[Math.floor(trials * 0.1)],
      p90: finalBalances[Math.floor(trials * 0.9)],
      trajectories: trajectorySamples,
      trials,
    };
  }

  // ----- Sample personas -----
  const PERSONAS = {
    family: {
      name: "Family of 4",
      // Income (monthly)
      salaryYou: 9000,
      salaryPartner: 7000,
      bonus: 30000, // annual
      rentalIncome: 0,
      sideHustle: 500,
      cpfAuto: true,
      annualReturn: 0.06,
      salaryGrowth: 0.03,
      // Assets
      cashSavings: 80000,
      investmentPortfolio: 220000,
      cpfBalance: 280000,
      propertyValue: 1100000,
      propertyLoan: 600000,
      otherAssets: 30000,
      // Expenses
      expenses: {
        housing: 3200,
        utilities: 350,
        groceries: 1100,
        eatOut: 900,
        transport: 900,
        insurance: 1200,
        school: 1500,
        childcare: 600,
        helper: 950,
        parents: 800,
        entertainment: 300,
        travel: 1200,
        shopping: 500,
        healthSmall: 250,
        healthMajor: 400,
        other: 300,
      },
      // Lifestyle
      inflation: 0.035,
      swr: 0.035,
      currentAge: 38,
      retireAge: 55,
    },
    couple: {
      name: "Couple, no kids",
      salaryYou: 8500,
      salaryPartner: 7500,
      bonus: 25000,
      rentalIncome: 0,
      sideHustle: 0,
      cpfAuto: true,
      annualReturn: 0.06,
      salaryGrowth: 0.04,
      cashSavings: 60000,
      investmentPortfolio: 180000,
      cpfBalance: 200000,
      propertyValue: 850000,
      propertyLoan: 500000,
      otherAssets: 20000,
      expenses: {
        housing: 2400,
        utilities: 250,
        groceries: 700,
        eatOut: 800,
        transport: 700,
        insurance: 700,
        school: 0,
        childcare: 0,
        helper: 0,
        parents: 1000,
        entertainment: 400,
        travel: 1500,
        shopping: 600,
        healthSmall: 200,
        healthMajor: 300,
        other: 250,
      },
      inflation: 0.035,
      swr: 0.04,
      currentAge: 32,
      retireAge: 50,
    },
    single: {
      name: "Single professional",
      salaryYou: 7500,
      salaryPartner: 0,
      bonus: 18000,
      rentalIncome: 0,
      sideHustle: 800,
      cpfAuto: true,
      annualReturn: 0.07,
      salaryGrowth: 0.05,
      cashSavings: 35000,
      investmentPortfolio: 90000,
      cpfBalance: 90000,
      propertyValue: 0,
      propertyLoan: 0,
      otherAssets: 10000,
      expenses: {
        housing: 1800,
        utilities: 150,
        groceries: 350,
        eatOut: 600,
        transport: 250,
        insurance: 350,
        school: 0,
        childcare: 0,
        helper: 0,
        parents: 600,
        entertainment: 300,
        travel: 800,
        shopping: 400,
        healthSmall: 150,
        healthMajor: 200,
        other: 200,
      },
      inflation: 0.03,
      swr: 0.04,
      currentAge: 29,
      retireAge: 45,
    },
  };

  window.FIRE = {
    fmtMoney,
    fmtPct,
    TIER_DEFAULTS,
    tieredMonthly,
    tieredBreakdown,
    groupTotals,
    fireNumber,
    yearsToFire,
    sensitivity,
    monteCarlo,
    PERSONAS,
  };
})();
