// Priority metadata shared by every screen.
export const LEVELS = ['Low', 'Moderate', 'High', 'Critical']
export const LEVEL_STYLE = {
  Low: { text: 'text-low', bg: 'bg-low', hint: 'Can wait; routine care' },
  Moderate: { text: 'text-mod', bg: 'bg-mod', hint: 'See soon; reassess if worse' },
  High: { text: 'text-high', bg: 'bg-high', hint: 'See urgently' },
  Critical: { text: 'text-crit', bg: 'bg-crit', hint: 'Immediate attention' },
}
export const LEVEL_VAR = { Low: 'var(--p-low)', Moderate: 'var(--p-mod)', High: 'var(--p-high)', Critical: 'var(--p-crit)' }

// The 8 vital fields (same names as the dataset columns).
export const VITALS = [
  { key: 'Heart_Rate_bpm', label: 'Heart rate', unit: 'bpm', min: 20, max: 250, normal: [60, 100] },
  { key: 'Systolic_BP_mmHg', label: 'Systolic BP', unit: 'mmHg', min: 40, max: 260, normal: [100, 140] },
  { key: 'Diastolic_BP_mmHg', label: 'Diastolic BP', unit: 'mmHg', min: 20, max: 160, normal: [60, 90] },
  { key: 'Respiratory_Rate_per_min', label: 'Resp. rate', unit: '/min', min: 4, max: 60, normal: [12, 20] },
  { key: 'SpO2_percent', label: 'SpO2', unit: '%', min: 50, max: 100, normal: [94, 100] },
  { key: 'Temperature_C', label: 'Temperature', unit: '°C', min: 30, max: 43, normal: [36.1, 37.5], step: 0.1 },
  { key: 'Pain_Score_0_10', label: 'Pain score', unit: '/10', min: 0, max: 10, normal: [0, 3] },
  { key: 'GCS_3_15', label: 'GCS', unit: '/15', min: 3, max: 15, normal: [14, 15] },
]

// Approximate paediatric reference ranges (needs clinical review before real use).
const PED = {
  Heart_Rate_bpm: [[1, [100, 160]], [5, [80, 140]], [12, [70, 120]], [17, [60, 110]]],
  Respiratory_Rate_per_min: [[1, [30, 53]], [5, [20, 30]], [12, [18, 25]]],
  Systolic_BP_mmHg: [[1, [70, 100]], [5, [80, 110]], [12, [90, 120]], [17, [100, 130]]],
  Diastolic_BP_mmHg: [[1, [40, 65]], [5, [45, 70]], [12, [55, 80]]],
}
export const normalFor = (v, age) => {
  const a = age === '' || age == null ? null : Number(age)
  if (a == null || Number.isNaN(a) || !PED[v.key]) return v.normal
  const hit = PED[v.key].find(([maxAge]) => a <= maxAge)
  return hit ? hit[1] : v.normal
}

export const vitalState = (v, val, age) => {
  const normal = normalFor(v, age)
  if (val === '' || val == null || Number.isNaN(Number(val))) return 'missing'
  const n = Number(val)
  if (n < normal[0] || n > normal[1]) {
    const span = normal[1] - normal[0] || 1
    const dist = n < normal[0] ? normal[0] - n : n - normal[1]
    return dist > span * 0.6 ? 'danger' : 'warn'
  }
  return 'ok'
}

// Same hard-error ranges as the dataset validator (triagelink_rules.py).
export function validate(r) {
  const flags = []
  const num = (k) => (r[k] === '' || r[k] == null ? null : Number(r[k]))
  const age = num('Age_Years'), hr = num('Heart_Rate_bpm'), sbp = num('Systolic_BP_mmHg'), dbp = num('Diastolic_BP_mmHg')
  const rr = num('Respiratory_Rate_per_min'), spo2 = num('SpO2_percent'), t = num('Temperature_C'), gcs = num('GCS_3_15')
  if (age != null && (age < 0 || age > 120)) flags.push({ code: 'ERR_AGE_RANGE', level: 'error', text: 'Age must be between 0 and 120.' })
  if (hr != null && (hr <= 0 || hr > 300)) flags.push({ code: 'ERR_HR_RANGE', level: 'error', text: 'Heart rate is outside 1 to 300 bpm.' })
  if (sbp != null && (sbp <= 0 || sbp > 300)) flags.push({ code: 'ERR_SBP_RANGE', level: 'error', text: 'Systolic BP is outside 1 to 300 mmHg.' })
  if (dbp != null && (dbp <= 0 || dbp > 200)) flags.push({ code: 'ERR_DBP_RANGE', level: 'error', text: 'Diastolic BP is outside 1 to 200 mmHg.' })
  if (rr != null && (rr <= 0 || rr > 100)) flags.push({ code: 'ERR_RR_RANGE', level: 'error', text: 'Respiratory rate is outside 1 to 100 per minute.' })
  if (spo2 != null && (spo2 <= 0 || spo2 > 100)) flags.push({ code: 'ERR_SPO2_RANGE', level: 'error', text: 'SpO2 must be between 1 and 100%.' })
  if (t != null && (t < 25 || t > 45)) flags.push({ code: 'ERR_TEMP_RANGE', level: 'error', text: 'Temperature is outside 25 to 45 °C.' })
  if (gcs != null && (gcs < 3 || gcs > 15)) flags.push({ code: 'ERR_GCS_RANGE', level: 'error', text: 'GCS must be between 3 and 15.' })
  if (sbp != null && dbp != null && dbp >= sbp) flags.push({ code: 'ERR_BP_INCONSISTENT', level: 'error', text: 'Diastolic BP is not lower than systolic BP.' })
  else if (sbp != null && dbp != null && sbp - dbp < 15) flags.push({ code: 'WARN_NARROW_PULSE_PRESSURE', level: 'warn', text: 'Systolic and diastolic BP are very close. Recheck.' })
  const core = ['Heart_Rate_bpm', 'Systolic_BP_mmHg', 'Diastolic_BP_mmHg', 'Respiratory_Rate_per_min', 'SpO2_percent', 'Temperature_C']
  const missing = core.filter((k) => num(k) == null)
  if (missing.length >= 3) flags.push({ code: 'MISS_MULTIPLE_VITALS', level: 'miss', text: `${missing.length} of 6 core vitals are missing.` })
  return flags
}

// DEMO scoring only: a transparent points scheme so the screen works before the
// trained model exists. Replace scorePatient() with a call to the model API later.
export function scorePatient(r) {
  const n = (k) => (r[k] === '' || r[k] == null ? null : Number(r[k]))
  const reasons = []
  let pts = 0
  const add = (p, why) => { pts += p; reasons.push({ pts: p, why }) }
  const spo2 = n('SpO2_percent'), hr = n('Heart_Rate_bpm'), sbp = n('Systolic_BP_mmHg'), rr = n('Respiratory_Rate_per_min')
  const gcs = n('GCS_3_15'), t = n('Temperature_C'), pain = n('Pain_Score_0_10'), age = n('Age_Years')
  if (spo2 != null) { if (spo2 < 90) add(4, `SpO2 ${spo2}% is very low`); else if (spo2 < 94) add(2, `SpO2 ${spo2}% is below normal`) }
  if (gcs != null) { if (gcs <= 8) add(5, `GCS ${gcs} shows a reduced level of consciousness`); else if (gcs < 14) add(2, `GCS ${gcs} is below normal`) }
  if (sbp != null) { if (sbp < 90) add(3, `Systolic BP ${sbp} is low`); else if (sbp > 180) add(2, `Systolic BP ${sbp} is very high`) }
  if (hr != null) { if (hr > 130 || hr < 45) add(2, `Heart rate ${hr} is far from normal`); else if (hr > 110) add(1, `Heart rate ${hr} is raised`) }
  if (rr != null) { if (rr > 30 || rr < 8) add(3, `Respiratory rate ${rr} is far from normal`); else if (rr > 22) add(1, `Respiratory rate ${rr} is raised`) }
  if (t != null) { if (t >= 39.5 || t < 35) add(2, `Temperature ${t} °C is extreme`); else if (t >= 38) add(1, `Temperature ${t} °C shows fever`) }
  if (pain != null && pain >= 8) add(1, `Pain score ${pain}/10 is severe`)
  const hiRisk = ['Chest pain', 'Shortness of breath', 'Stroke-like symptoms (weakness / speech)', 'Unresponsive / collapse', 'Severe bleeding', 'Altered consciousness', 'Seizure', 'Poisoning / overdose']
  if (hiRisk.includes(r.Chief_Complaint)) add(2, `${r.Chief_Complaint} is a high-risk complaint`)
  if (r.Arrival_Mode === 'Ambulance') add(1, 'Arrived by ambulance')
  if (age != null && (age <= 1 || age >= 75)) add(1, age <= 1 ? 'Infant' : 'Age 75 or older')
  const level = pts >= 8 ? 'Critical' : pts >= 5 ? 'High' : pts >= 2 ? 'Moderate' : 'Low'
  const confidence = Math.min(0.95, 0.55 + Math.abs(pts - [1, 3.5, 6.5, 9][LEVELS.indexOf(level)]) * -0.04 + Math.min(pts, 9) * 0.03)
  return { level, pts, reasons: reasons.sort((a, b) => b.pts - a.pts), confidence }
}
