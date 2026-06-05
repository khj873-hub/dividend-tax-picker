import React, { useState, useMemo } from "react";

// 커버드콜 ETF 계좌별 세금 비교 계산기
// 일반계좌 / ISA / 연금저축 세금을 입력값 기반으로 비교

export default function DividendTaxPicker() {
  const [price, setPrice] = useState(25945); // 현재가(매수 단가)
  const [shares, setShares] = useState(100); // 보유 주수
  const [distPerPay, setDistPerPay] = useState(196); // 1주당 배당금(1회)
  const [payCount, setPayCount] = useState(12); // 연 배당 횟수
  const [years, setYears] = useState(1); // 보유 기간(년)
  const [isaType, setIsaType] = useState("general"); // general | farmer
  const [pensionRate, setPensionRate] = useState(5.5); // 연금소득세율
  const [annualIncome, setAnnualIncome] = useState(0); // 기존 연간 금융소득(원)
  const [showQualify, setShowQualify] = useState(false); // 자격 기준 펼침

  const fmt = (n) => Math.round(n).toLocaleString("ko-KR");
  const fmt1 = (n) => (Math.round(n * 100) / 100).toLocaleString("ko-KR");

  const result = useMemo(() => {
    const invest = price * shares;
    const distPerShare = distPerPay * payCount; // 주당 연간 분배금
    const annualDist = distPerShare * shares;
    const totalDist = annualDist * years;
    const dividendYield = price > 0 ? (distPerShare / price) * 100 : 0; // 연 배당수익률

    // 1) 일반 주식계좌: 배당소득세 15.4% (매년)
    const normalTax = totalDist * 0.154;

    // 2) ISA: 비과세 한도(일반 200만 / 서민 400만), 초과분 9.9% 분리과세
    const isaLimit = isaType === "farmer" ? 4_000_000 : 2_000_000;
    const isaTaxable = Math.max(0, totalDist - isaLimit);
    const isaTax = isaTaxable * 0.099;

    // 3) 연금저축: 과세이연, 수령 시 연금소득세
    const pensionTax = totalDist * (pensionRate / 100);

    // 종합과세 합산 위험 (일반계좌만 금융소득 합산)
    const totalFinIncomeNormal = annualIncome + annualDist;
    const overThreshold = totalFinIncomeNormal > 20_000_000;

    const arr = [
      {
        key: "normal",
        name: "일반 주식계좌",
        tax: normalTax,
        net: totalDist - normalTax,
        note: "배당소득세 15.4% 즉시 과세 · 금융소득종합과세 합산",
        timing: "분배금 받을 때마다",
      },
      {
        key: "isa",
        name: "ISA",
        tax: isaTax,
        net: totalDist - isaTax,
        note:
          isaTaxable > 0
            ? `비과세 ${fmt(isaLimit)}원 초과분만 9.9% 분리과세`
            : `비과세 한도(${fmt(isaLimit)}원) 내 → 세금 0원`,
        timing: "만기/인출 시 정산",
      },
      {
        key: "pension",
        name: "연금저축",
        tax: pensionTax,
        net: totalDist - pensionTax,
        note: `과세이연 후 연금수령 시 ${pensionRate}% · 중도인출 시 16.5% 주의`,
        timing: "연금 수령 시",
      },
    ];

    const best = [...arr].sort((a, b) => a.tax - b.tax)[0];

    return { invest, annualDist, totalDist, dividendYield, distPerShare, arr, best, overThreshold, totalFinIncomeNormal };
  }, [price, shares, distPerPay, payCount, years, isaType, pensionRate, annualIncome]);

  const maxTax = Math.max(...result.arr.map((r) => r.tax), 1);

  return (
    <div style={styles.page}>
      <style>{globalCss}</style>

      <div style={styles.shell}>
        <header style={styles.header}>
          <div style={styles.kicker}>COVERED-CALL ETF · TAX SIMULATOR</div>
          <h1 style={styles.title}>절세 계좌 고르기 <span style={{ fontSize: 18, color: "#a39c84", fontWeight: 400 }}>(배당 ETF용)</span></h1>
          <p style={styles.sub}>
            일반계좌 · ISA · 연금저축, 어디서 사야 세금이 가장 적을까?
          </p>
        </header>

        <div className="cc-grid">
          {/* 입력부 */}
          <section style={styles.card}>
            <div style={styles.cardLabel}>입력</div>

            <Field label="현재가 / 매수 단가 (원)" value={price} onChange={setPrice} step={5} />
            <Field label="보유 주수 (주)" value={shares} onChange={setShares} step={10} />

            <div style={styles.divBox}>
              <div style={styles.divBoxTitle}>배당 정보</div>
              <Field
                label="1주당 배당금 (1회, 원)"
                value={distPerPay}
                onChange={setDistPerPay}
                step={1}
                hint="증권사 앱 '배당 정보'의 1주당 배당금"
              />
              <Field
                label="배당 횟수 (연)"
                value={payCount}
                onChange={setPayCount}
                step={1}
                min={1}
                hint="월배당이면 12, 분기배당이면 4"
              />
              <div style={styles.yieldRow}>
                <span style={styles.yieldLabel}>배당수익률 (자동)</span>
                <span style={styles.yieldValue}>연 {fmt1(result.dividendYield)}%</span>
              </div>
              <div style={styles.yieldSub}>
                주당 연간 배당금 {fmt(result.distPerShare)}원
              </div>
            </div>

            <Field label="보유 기간 (년)" value={years} onChange={setYears} step={1} min={1} />
            <Field
              label="기존 연간 금융소득 (원)"
              value={annualIncome}
              onChange={setAnnualIncome}
              step={1_000_000}
              hint="일반계좌 종합과세 합산 판단용"
            />

            <div style={styles.inlineRow}>
              <div style={{ flex: 1 }}>
                <div style={styles.miniLabelRow}>
                  <span style={styles.miniLabel}>ISA 유형</span>
                  <button
                    style={showQualify ? styles.helpBtnOn : styles.helpBtn}
                    onClick={() => setShowQualify((v) => !v)}
                    aria-label="자격 기준 보기"
                  >
                    ?
                  </button>
                </div>
                <div style={styles.toggle}>
                  <button
                    style={isaType === "general" ? styles.toggleOn : styles.toggleOff}
                    onClick={() => setIsaType("general")}
                  >
                    일반 200만
                  </button>
                  <button
                    style={isaType === "farmer" ? styles.toggleOn : styles.toggleOff}
                    onClick={() => setIsaType("farmer")}
                  >
                    서민 400만
                  </button>
                </div>
              </div>
            </div>

            {showQualify && (
              <div style={styles.qualifyBox}>
                <div style={styles.qualifyTitle}>나는 일반형? 서민형?</div>
                <div style={styles.qualifyDesc}>
                  직전 연도 소득 기준 · 자격 되면 비과세 한도 2배
                </div>

                <div
                  style={{
                    ...styles.qualifyRow,
                    ...(isaType === "farmer" ? styles.qualifyRowActive : {}),
                  }}
                >
                  <span style={styles.qualifyTag}>서민형</span>
                  <span style={styles.qualifyText}>
                    근로소득 총급여 5,000만원 이하 · 사업자 종합소득금액 3,800만원
                    이하 · 무소득자(전업주부·취준생 등)
                  </span>
                </div>
                <div
                  style={{
                    ...styles.qualifyRow,
                    ...(isaType === "general" ? styles.qualifyRowActive : {}),
                  }}
                >
                  <span style={styles.qualifyTag}>일반형</span>
                  <span style={styles.qualifyText}>
                    위 기준 초과 시 · 19세 이상 거주자 누구나
                  </span>
                </div>

                <ul style={styles.qualifyNotes}>
                  <li>사업자는 매출이 아닌 <b>경비 차감 후 소득금액</b> 기준</li>
                  <li>증빙: 홈택스 <b>소득확인증명서(ISA 가입용)</b></li>
                  <li>가입 당시 자격은 <b>만기까지 유지</b> → 자격 될 때 미리 개설 유리</li>
                  <li>일반형 가입자도 조건 충족 시 <b>서민형 전환</b> 가능</li>
                </ul>
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <div style={styles.miniLabel}>연금소득세율 ({pensionRate}%)</div>
              <input
                type="range"
                min={3.3}
                max={5.5}
                step={1.1}
                value={pensionRate}
                onChange={(e) => setPensionRate(parseFloat(e.target.value))}
                style={styles.range}
              />
              <div style={styles.rangeScale}>
                <span>3.3% (만 70세↑)</span>
                <span>5.5% (만 55~69세)</span>
              </div>
            </div>
          </section>

          {/* 결과부 */}
          <section style={styles.card}>
            <div style={styles.cardLabel}>요약</div>

            <div className="cc-summary">
              <SummaryStat label="투자 원금" value={`${fmt(result.invest)}원`} />
              <SummaryStat label="연 분배금" value={`${fmt(result.annualDist)}원`} />
              <SummaryStat
                label={`${years}년 누적 분배금`}
                value={`${fmt(result.totalDist)}원`}
                accent
              />
            </div>

            <div style={styles.bestBox}>
              <div style={styles.bestLabel}>최저 세금 계좌</div>
              <div style={styles.bestName}>{result.best.name}</div>
              <div style={styles.bestTax}>세금 {fmt(result.best.tax)}원</div>
            </div>

            {result.overThreshold && (
              <div style={styles.warn}>
                ⚠ 일반계좌 기준 연 금융소득 {fmt(result.totalFinIncomeNormal)}원 →
                2,000만원 초과로 금융소득종합과세 대상이 될 수 있습니다. ISA·연금
                활용을 강하게 권장합니다.
              </div>
            )}
          </section>
        </div>

        {/* 비교 막대 */}
        <section style={styles.cardWide}>
          <div style={styles.cardLabel}>계좌별 비교 ({years}년 누적 기준)</div>
          {result.arr.map((r) => {
            const isBest = r.key === result.best.key;
            return (
              <div key={r.key} style={styles.barBlock}>
                <div style={styles.barHead}>
                  <span style={styles.barName}>
                    {r.name}
                    {isBest && <span style={styles.bestTag}>BEST</span>}
                  </span>
                  <span style={isBest ? styles.barTaxBest : styles.barTax}>
                    세금 {fmt(r.tax)}원
                  </span>
                </div>
                <div style={styles.barTrack}>
                  <div
                    style={{
                      ...styles.barFill,
                      width: `${(r.tax / maxTax) * 100}%`,
                      background: isBest
                        ? "linear-gradient(90deg,#c9a84c,#e9d08a)"
                        : "linear-gradient(90deg,#5a4a2a,#8a7038)",
                    }}
                  />
                </div>
                <div style={styles.barMeta}>
                  <span>세후 수령액 {fmt(r.net)}원</span>
                  <span style={styles.barTiming}>{r.timing}</span>
                </div>
                <div style={styles.barNote}>{r.note}</div>
              </div>
            );
          })}
        </section>

        <footer style={styles.footer}>
          <p style={styles.disclaimer}>
            본 계산기는 2026년 현행 세율(배당소득세 15.4%, ISA 분리과세 9.9%,
            연금소득세 3.3~5.5%) 기준의 일반 정보 제공 도구이며 투자·세무 자문이
            아닙니다. 분배금은 운용 성과에 따라 매년 달라지고, 실제 세금은 개인
            금융소득 규모·계좌 조건에 따라 차이가 납니다. 큰 금액은 세무사 상담을
            권합니다.
          </p>
        </footer>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, step = 1, min = 0, hint }) {
  return (
    <div style={styles.field}>
      <div style={styles.miniLabel}>{label}</div>
      <input
        type="number"
        value={value}
        min={min}
        step={step}
        onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
        style={styles.input}
      />
      {hint && <div style={styles.hint}>{hint}</div>}
    </div>
  );
}

function SummaryStat({ label, value, accent }) {
  return (
    <div style={styles.stat}>
      <div style={styles.statLabel}>{label}</div>
      <div style={{ ...styles.statValue, color: accent ? "#e9d08a" : "#f3efe4" }}>
        {value}
      </div>
    </div>
  );
}

const globalCss = `
  * { box-sizing: border-box; }
  input[type=number]::-webkit-inner-spin-button { opacity: 0.4; }
  input[type=range] { -webkit-appearance: none; appearance: none; height: 4px; border-radius: 4px; background: #3a3424; outline: none; }
  input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #e9d08a; cursor: pointer; border: 2px solid #1a1710; }

  .cc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .cc-summary { display: flex; gap: 10px; margin-bottom: 18px; }
  @media (max-width: 720px) {
    .cc-grid { grid-template-columns: 1fr; }
    .cc-summary { flex-wrap: wrap; }
  }
`;

const styles = {
  page: {
    minHeight: "100vh",
    background: "radial-gradient(1200px 600px at 20% -10%, #232014 0%, #14110a 55%, #0d0b06 100%)",
    fontFamily: "'Georgia', 'Nanum Myeongjo', serif",
    color: "#f3efe4",
    padding: "32px 16px",
  },
  shell: { maxWidth: 880, margin: "0 auto" },
  header: { marginBottom: 28, borderBottom: "1px solid #34301f", paddingBottom: 20 },
  kicker: { fontFamily: "'Courier New', monospace", fontSize: 11, letterSpacing: 3, color: "#c9a84c", marginBottom: 10 },
  title: { fontSize: 30, margin: "0 0 8px", fontWeight: 700, letterSpacing: -0.5, color: "#f7f2e4" },
  sub: { margin: 0, fontSize: 15, color: "#a39c84", fontStyle: "italic" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }, // (deprecated, replaced by .cc-grid)
  card: { background: "rgba(28,25,16,0.72)", border: "1px solid #34301f", borderRadius: 14, padding: 22 },
  cardWide: { background: "rgba(28,25,16,0.72)", border: "1px solid #34301f", borderRadius: 14, padding: 22, marginBottom: 16 },
  cardLabel: { fontFamily: "'Courier New', monospace", fontSize: 11, letterSpacing: 2, color: "#8a7038", marginBottom: 16, textTransform: "uppercase" },
  field: { marginBottom: 14 },
  divBox: { background: "rgba(201,168,76,0.06)", border: "1px solid #3a3424", borderRadius: 10, padding: "14px 14px 10px", margin: "4px 0 16px" },
  divBoxTitle: { fontSize: 12, letterSpacing: 1, color: "#c9a84c", fontFamily: "'Courier New', monospace", marginBottom: 12 },
  yieldRow: { display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid #2c2818", paddingTop: 10, marginTop: 4 },
  yieldLabel: { fontSize: 12.5, color: "#b8b09a" },
  yieldValue: { fontSize: 18, fontWeight: 700, color: "#e9d08a", fontFamily: "'Courier New', monospace" },
  yieldSub: { fontSize: 11, color: "#8a8268", marginTop: 4, textAlign: "right", fontFamily: "'Courier New', monospace" },
  miniLabel: { fontSize: 12.5, color: "#b8b09a", marginBottom: 6 },
  miniLabelRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 },
  helpBtn: { width: 20, height: 20, borderRadius: "50%", border: "1px solid #5a4a2a", background: "transparent", color: "#9a8550", fontSize: 12, lineHeight: 1, cursor: "pointer", fontFamily: "'Courier New', monospace", padding: 0 },
  helpBtnOn: { width: 20, height: 20, borderRadius: "50%", border: "1px solid #c9a84c", background: "rgba(201,168,76,0.2)", color: "#e9d08a", fontSize: 12, lineHeight: 1, cursor: "pointer", fontFamily: "'Courier New', monospace", padding: 0 },
  input: { width: "100%", background: "#100e08", border: "1px solid #3a3424", borderRadius: 8, padding: "10px 12px", color: "#f3efe4", fontSize: 16, fontFamily: "'Courier New', monospace" },
  hint: { fontSize: 11, color: "#7d765f", marginTop: 4, fontStyle: "italic" },
  inlineRow: { display: "flex", gap: 12, marginTop: 4 },
  qualifyBox: { marginTop: 16, background: "rgba(201,168,76,0.05)", border: "1px solid #34301f", borderRadius: 10, padding: "14px 14px 8px" },
  qualifyTitle: { fontSize: 14, fontWeight: 700, color: "#e9d08a", marginBottom: 4 },
  qualifyDesc: { fontSize: 11.5, color: "#8a8268", fontStyle: "italic", marginBottom: 12 },
  qualifyRow: { display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", borderRadius: 8, marginBottom: 6, border: "1px solid transparent" },
  qualifyRowActive: { background: "rgba(201,168,76,0.12)", border: "1px solid #8a7038" },
  qualifyTag: { flexShrink: 0, fontSize: 11, fontFamily: "'Courier New', monospace", color: "#c9a84c", fontWeight: 700, minWidth: 42 },
  qualifyText: { fontSize: 12, color: "#c4bca6", lineHeight: 1.5 },
  qualifyNotes: { margin: "10px 0 4px", paddingLeft: 18, fontSize: 11.5, color: "#9a937d", lineHeight: 1.7 },
  toggle: { display: "flex", gap: 6 },
  toggleOn: { flex: 1, padding: "9px 8px", borderRadius: 8, border: "1px solid #c9a84c", background: "rgba(201,168,76,0.18)", color: "#e9d08a", fontSize: 13, cursor: "pointer", fontFamily: "inherit" },
  toggleOff: { flex: 1, padding: "9px 8px", borderRadius: 8, border: "1px solid #3a3424", background: "transparent", color: "#9a937d", fontSize: 13, cursor: "pointer", fontFamily: "inherit" },
  range: { width: "100%", marginTop: 4 },
  rangeScale: { display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "#7d765f", marginTop: 6 },
  summaryRow: { display: "flex", gap: 10, marginBottom: 18 },
  stat: { flex: "1 1 90px", minWidth: 90, background: "#100e08", border: "1px solid #2c2818", borderRadius: 10, padding: "12px 10px" },
  statLabel: { fontSize: 11, color: "#8a8268", marginBottom: 6 },
  statValue: { fontSize: 16, fontWeight: 700, fontFamily: "'Courier New', monospace" },
  bestBox: { background: "linear-gradient(135deg, rgba(201,168,76,0.16), rgba(201,168,76,0.04))", border: "1px solid #8a7038", borderRadius: 12, padding: "16px 18px" },
  bestLabel: { fontSize: 11, letterSpacing: 2, color: "#c9a84c", fontFamily: "'Courier New', monospace", marginBottom: 6 },
  bestName: { fontSize: 24, fontWeight: 700, color: "#f7f2e4", marginBottom: 4 },
  bestTax: { fontSize: 15, color: "#e9d08a", fontFamily: "'Courier New', monospace" },
  warn: { marginTop: 16, background: "rgba(140,60,40,0.18)", border: "1px solid #6e3a2a", borderRadius: 10, padding: "12px 14px", fontSize: 12.5, color: "#e0b8a8", lineHeight: 1.5 },
  barBlock: { padding: "14px 0", borderBottom: "1px solid #2a2618" },
  barHead: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 },
  barName: { fontSize: 16, color: "#f3efe4", fontWeight: 700 },
  bestTag: { marginLeft: 8, fontSize: 10, letterSpacing: 1, color: "#1a1710", background: "#e9d08a", padding: "2px 7px", borderRadius: 5, fontFamily: "'Courier New', monospace" },
  barTax: { fontSize: 14, color: "#a39c84", fontFamily: "'Courier New', monospace" },
  barTaxBest: { fontSize: 14, color: "#e9d08a", fontFamily: "'Courier New', monospace", fontWeight: 700 },
  barTrack: { height: 10, background: "#100e08", borderRadius: 6, overflow: "hidden", border: "1px solid #2c2818" },
  barFill: { height: "100%", borderRadius: 6, transition: "width 0.4s ease" },
  barMeta: { display: "flex", justifyContent: "space-between", fontSize: 12, color: "#b8b09a", marginTop: 8 },
  barTiming: { color: "#7d765f", fontStyle: "italic" },
  barNote: { fontSize: 11.5, color: "#8a8268", marginTop: 4 },
  footer: { marginTop: 8 },
  disclaimer: { fontSize: 11, color: "#6f6850", lineHeight: 1.6, fontStyle: "italic" },
};
