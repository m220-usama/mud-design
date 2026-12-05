// MUD Design - Shallow Foundations V1
// Every formula and rule below is taken from Eng. Yasser El-Leathy, "Shallow Foundations"
// course notes. Page references are the printed page numbers of those notes.


// ---------------------------------------------------------------------------
// Unit systems. The computation always runs in the internal system the notes
// use (kN, m for plan dims, mm for thicknesses, N/mm2 for stresses, kN.m for
// moments, mm2/m for steel). Everything the user sees is converted at the
// boundary, and the unit constants inside the formulas are derived here rather
// than copied, so the same equations hold in every system.
// ---------------------------------------------------------------------------
const SYSTEMS = [
  {id:"lb-in-F",   f:"lb",   l:"in", t:"F"},
  {id:"lb-ft-F",   f:"lb",   l:"ft", t:"F"},
  {id:"Kip-in-F",  f:"Kip",  l:"in", t:"F"},
  {id:"Kip-ft-F",  f:"Kip",  l:"ft", t:"F"},
  {id:"kN-mm-C",   f:"kN",   l:"mm", t:"C"},
  {id:"kN-m-C",    f:"kN",   l:"m",  t:"C"},
  {id:"Kgf-mm-C",  f:"Kgf",  l:"mm", t:"C"},
  {id:"Kgf-m-C",   f:"Kgf",  l:"m",  t:"C"},
  {id:"N-mm-C",    f:"N",    l:"mm", t:"C"},
  {id:"N-m-C",     f:"N",    l:"m",  t:"C"},
  {id:"Tonf-mm-C", f:"Tonf", l:"mm", t:"C"},
  {id:"Tonf-m-C",  f:"Tonf", l:"m",  t:"C"},
  {id:"kN-cm-C",   f:"kN",   l:"cm", t:"C"},
  {id:"Kgf-cm-C",  f:"Kgf",  l:"cm", t:"C"},
  {id:"N-cm-C",    f:"N",    l:"cm", t:"C"},
  {id:"Tonf-cm-C", f:"Tonf", l:"cm", t:"C"}
];
const FORCE_KN = {lb:0.0044482216152605, Kip:4.4482216152605, kN:1, Kgf:0.00980665, N:0.001, Tonf:9.80665};
const LEN_MM   = {in:25.4, ft:304.8, mm:1, cm:10, m:1000};

// One unit context per system: every scale below is "how many internal units
// one displayed unit is worth", so display = internal / scale.
function unitCtx(sy){
  const fF = FORCE_KN[sy.f], Lmm = LEN_MM[sy.l], fL = Lmm/1000;
  const metric = (sy.f!=="lb" && sy.f!=="Kip");
  // per-unit-width convention: metric work is per metre, imperial per foot
  const wmm = metric ? 1000 : 304.8;
  const wDisp = wmm/Lmm;                                   // width in display length units
  const uA = metric ? {mm2:1, name:"mm²/m"} : {mm2:645.16, name:"in²/ft"};
  const kStress = fF/(fL*fL*1000);                         // MPa per displayed stress unit
  const kMoment = fF*fL;                                   // kN.m per displayed moment unit
  const kForce  = fF;                                      // kN per displayed force unit
  const kLen    = fL;                                      // m per displayed length unit
  const kArea   = fL*fL;                                   // m² per displayed area unit
  const kLine   = fF/(wmm/1000);                           // kN/m per displayed line-load unit
  const kSteel  = (1000*uA.mm2)/wmm;                       // mm²/m per displayed steel-area unit
  const c = {
    sys:sy, metric, wmm, wDisp, uA, fF, Lmm, fL,
    kStress, kMoment, kForce, kLen, kArea, kLine, kSteel,
    stressU: sy.f+"/"+sy.l+"²",
    momentU: sy.f+"·"+sy.l,
    forceU : sy.f,
    lenU   : sy.l,
    areaU  : sy.l+"²",
    lineU  : sy.f+(metric?"/m":"/ft"),
    steelU : uA.name,
    // formula constants, derived per system
    kM : 1,                                                // d = C1 sqrt(M kM /(Fcu b))
    kQ : fF*wDisp/(Lmm*kStress),                           // q = Q kQ /(w d)
    kAs: kMoment*1e6/(kStress*Lmm*uA.mm2),                 // As = M kAs /(J Fy d)
    kMin: 1.5*Lmm/uA.mm2,                                  // As,min = max(kMin d, asmin)
    asmin: 565*wmm/(1000*uA.mm2),
    cover: 70/Lmm,
    r50: 50/Lmm,
    barU: metric ? "mm" : "in",
    barScale: metric ? 1 : 1/25.4,                         // mm -> display bar unit
    volU:   metric ? "m³" : "ft³",
    kVol:   metric ? 1 : 35.3146667,                       // m³ -> display volume
    wtU:    metric ? "kg" : "lb",
    kWt:    metric ? 1 : 2.20462262                        // kg -> display weight
  };
  return c;
}
let U = unitCtx(SYSTEMS[5]);                                // default: kN, m, C

// internal value -> displayed number
function cv(v, dim){
  if(v===null||v===undefined||typeof v!=="number"||!isFinite(v)) return v;
  const k = dim==="force"?U.kForce : dim==="line"?U.kLine : dim==="moment"?U.kMoment :
            dim==="stress"?U.kStress : dim==="press"?U.kStress*1000 :
            dim==="len_m"?U.kLen : dim==="len_cm"?U.kLen*100 : dim==="len_mm"?U.kLen*1000 :
            dim==="area_m2"?U.kArea : dim==="area_mm2"?U.kArea*1e6 : dim==="steel"?U.kSteel : 1;
  return v/k;
}
// displayed number -> internal value
function ci(v, dim){
  if(v===null||v===undefined||!isFinite(v)) return v;
  const k = dim==="force"?U.kForce : dim==="line"?U.kLine : dim==="moment"?U.kMoment :
            dim==="stress"?U.kStress : dim==="press"?U.kStress*1000 :
            dim==="len_m"?U.kLen : dim==="len_cm"?U.kLen*100 : dim==="len_mm"?U.kLen*1000 :
            dim==="area_m2"?U.kArea : dim==="area_mm2"?U.kArea*1e6 : dim==="steel"?U.kSteel : 1;
  return v*k;
}
const UNIT_DIM = {"kN":"force","kN/m":"line","kN.m":"moment","kN.m/m":"moment","N/mm²":"stress","kN/m²":"press",
  "m":"len_m","cm":"len_cm","mm":"len_mm","m²":"area_m2","mm²":"area_mm2","mm²/m":"steel"};
function unitLabel(u){
  switch(u){
    case "kN": return U.forceU;
    case "kN/m": return U.lineU;
    case "kN.m": case "kN.m/m": return U.momentU+(u==="kN.m/m"?("/"+(U.metric?"m":"ft")):"");
    case "N/mm²": return U.stressU;
    case "kN/m²": return U.stressU;
    case "m": case "cm": case "mm": return U.lenU;
    case "m²": case "mm²": return U.areaU;
    case "mm²/m": return U.steelU;
    default: return u;
  }
}
// Rewrites "number unit" pairs in rendered HTML from the internal units to the
// displayed ones. Tags are skipped so geometry attributes are never touched.
const URE = /(-?\d[\d,]*(?:\.\d+)?)\s*(mm²\/m|N\/mm²|kN\/m²|kN\/m|kN\.m|m²|mm²|cm|mm|m|kN)(?![A-Za-z0-9²\/])/g;
function convText(html){
  if(html===null||html===undefined) return html;
  return String(html).split(/(<[^>]*>)/).map((seg,i)=>{
    if(i%2===1) return seg;
    return seg.replace(URE,(m,num,unit)=>{
      const dim=UNIT_DIM[unit]; if(!dim) return m;
      const v=parseFloat(String(num).replace(/,/g,""));
      if(!isFinite(v)) return m;
      const srcDec=(String(num).split(".")[1]||"").length;
      const cvv=cv(v,dim);
      let dec=Math.max(srcDec, Math.abs(cvv)<1?3:2); dec=Math.min(dec,8);
      return f2(cvv,dec)+" "+unitLabel(unit);
    });
  }).join("");
}
// Bar diameters and the per-metre suffix follow the system as plain lengths.
function barText(html){
  if(html===null||html===undefined) return html;
  let out=String(html).replace(/Ø(\d+(?:\.\d+)?)/g,(m,d)=>{
    const v=parseFloat(d)*U.barScale;
    const dec=U.metric?0:2;
    return "Ø"+f2(v,dec);
  });
  if(!U.metric){
    out=out.replace(/\/ m'/g,"/ ft'").replace(/per metre/g,"per foot").replace(/bars\/m/g,"bars/ft");
  }
  return out;
}

// formatted internal value string -> formatted displayed value string
function cnum(str, unit){
  const dim=UNIT_DIM[unit]; if(!dim||str===null||str===undefined) return str;
  return String(str).split(" / ").map(part=>{
    const v=parseFloat(String(part).replace(/,/g,""));
    if(!isFinite(v)) return part;
    const srcDec=(String(part).split(".")[1]||"").replace(/,/g,"").length;
    const dec=Math.min(Math.max(srcDec,2),4);
    return f2(cv(v,dim),dec);
  }).join(" / ");
}
function cunit(unit){ return unit ? unitLabel(unit) : unit; }


// ---------------------------------------------------------------------------
// Formula text. The notes write their formulas in their own units, so the
// unit constants inside them are derived for the selected system here: the
// pure conversion factors collapse to 1 in a coherent system, and the physical
// constants (cover, minimum steel, rounding step, the 1.5 d term) are
// converted like any other quantity.
// ---------------------------------------------------------------------------
function num(v,d){ return parseFloat(f2(v, d===undefined?3:d).replace(/,/g,"")).toString(); }
function fml(str){
  if(!str) return str;
  const wDenom = U.metric ? "m" : "ft";
  const W = num(U.wmm/U.Lmm, (U.wmm/U.Lmm)<10?2:0)+" "+U.lenU;   // unit width in display units
  let x = String(str);
  // steel: As = M kAs/(J Fy d)
  x = x.replace(/x 10\^6\s*\/\s*\(J F_y d\)/g, "x "+num(U.kAs,2)+"/(J F_y d)");
  // every other 10^6 was converting kN.m to N.mm: 1 in a coherent system
  x = x.replace(/\s*x 10\^6\s*\//g, " / ");
  x = x.replace(/x 10\^6/g, "");
  // shear: the 10^3/(1000 d) pair is force and unit width
  x = x.replace(/x 10\^3\s*\/\s*\(1000 x d\)/g, "/ ("+W+" x d)");
  x = x.replace(/x 10\^3\/\(1000 d\)/g, "/ ("+W+" d)");
  // minimum steel
  x = x.replace(/max\(1\.5 d, 565\.?5?\)/g, "max("+num(U.kMin)+" d, "+num(U.asmin)+")");
  x = x.replace(/A_smin = max\(1\.5 d, 565\)/g, "A_smin = max("+num(U.kMin)+" d, "+num(U.asmin)+")");
  x = x.replace(/A_s,min = max\(([\d.]+)% x 1000 x d, (\d+)\)/g,
    (m,p,fl)=> "A_s,min = max("+p+"% x "+W+" x d, "+num(fl*U.wmm/(1000*U.uA.mm2))+")");
  // cover and the 50 mm rounding step
  x = x.replace(new RegExp("\\+\\s*"+COVER+" mm","g"), "+ "+num(COVER/U.Lmm)+" "+U.lenU);
  x = x.replace(new RegExp("-\\s*"+COVER+"\\b","g"), "- "+num(COVER/U.Lmm));
  x = x.replace(/\b50 mm\b/g, num(U.r50)+" "+U.lenU);
  x = x.replace(new RegExp("\\b"+COVER+" mm\\b","g"), num(COVER/U.Lmm)+" "+U.lenU);
  x = x.replace(/\(F_cu x 1000\)/g, "(F_cu x "+W+")");
  // the 1 m / 1 ft strip width
  x = x.replace(/\/ 1\.0 m\b/g, "/ "+W);
  x = x.replace(/1\.0 m\)/g, W+")");
  x = x.replace(/x 1\.0\)/g, "x 1.0 "+wDenom+")");
  x = x.replace(/\(B_r\.c\. x 1\.0\)/g, "(B_r.c. x 1.0 "+wDenom+")");
  return x;
}


// bar arrangement text in the selected system
function barRow(b){
  return b.n+" Ø"+b.dia+" / m'  (provided "+f2(cv(b.provided,"steel"), U.metric?1:3)+" "+U.steelU+")";
}

// numeric formatting used everywhere
function f2(v,d){
  if(v===null||v===undefined||!isFinite(v)) return "";
  const a=Math.abs(v);
  if(a>0 && a<1e-4) return v.toExponential(3);
  const dec = a===0 ? Math.max(d,3)
            : a>=1000 ? (d>1?d-1:d)
            : a<1 ? Math.min(Math.max(3-Math.floor(Math.log10(a)),3),8)
            : d;
  return v.toLocaleString("en-US",{minimumFractionDigits:Math.min(dec,8),maximumFractionDigits:Math.min(dec,8)});
}

// C1 / J chart from the notes: c/d, C1, J. C1 and J are read from this table
// against c/d, interpolating linearly between the printed rows.
const C1J = [
  [0.1250, 4.854, 0.826],
  [0.1375, 4.640, 0.821],
  [0.1500, 4.465, 0.817],
  [0.1625, 4.291, 0.813],
  [0.1750, 4.146, 0.808],
  [0.1875, 4.016, 0.804],
  [0.2000, 3.899, 0.800],
  [0.2125, 3.793, 0.795],
  [0.2250, 3.697, 0.791],
  [0.2375, 3.608, 0.786],
  [0.2500, 3.526, 0.782],
  [0.2625, 3.451, 0.778],
  [0.2750, 3.381, 0.773],
  [0.2875, 3.316, 0.769],
  [0.3000, 3.255, 0.765],
  [0.3125, 3.199, 0.760],
  [0.3250, 3.146, 0.756],
  [0.3375, 3.096, 0.752],
  [0.3500, 3.049, 0.747],
  [0.3625, 3.004, 0.743],
  [0.3750, 2.963, 0.739],
  [0.3875, 2.923, 0.734],
  [0.4000, 2.885, 0.730],
  [0.4125, 2.850, 0.726],
  [0.4250, 2.816, 0.721],
  [0.4375, 2.784, 0.717],
  [0.4500, 2.753, 0.713],
  [0.4625, 2.724, 0.708],
  [0.4750, 2.696, 0.704],
  [0.4875, 2.670, 0.700],
  [0.5000, 2.645, 0.695]
];
// J is read off the same chart against C1: interpolate on the C1 column.
// Above the chart's largest C1 (4.854) J is 0.826, below the smallest 0.695.
function jFromC1(c1){
  const v = Number(c1);
  if(!isFinite(v)) return null;
  const hi = C1J[0], lo = C1J[C1J.length-1];      // C1 descends down the chart
  if(v >= hi[1]) return hi[2];
  if(v <= lo[1]) return lo[2];
  let i = 0;
  while(i < C1J.length-2 && C1J[i+1][1] > v) i++;
  const a = C1J[i], b = C1J[i+1];
  const t = (a[1] === b[1]) ? 0 : (v - a[1]) / (b[1] - a[1]);
  return a[2] + (b[2]-a[2])*t;
}
function c1FromDepth(d, M, bmm, Fcu){ return d/Math.sqrt(M*1e6/(Fcu*bmm)); }
let REV = {};
function c1j(cd){
  const v = Number(cd);
  if(!isFinite(v)) return {C1:null, J:null, cd:null, clamped:false};
  const lo = C1J[0][0], hi = C1J[C1J.length-1][0];
  const x = Math.min(Math.max(v, lo), hi), clamped = (x !== v);
  let i = 0;
  while(i < C1J.length-2 && C1J[i+1][0] < x) i++;
  const a = C1J[i], b = C1J[i+1];
  const t = (b[0] === a[0]) ? 0 : (x - a[0]) / (b[0] - a[0]);
  return {C1: a[1] + (b[1]-a[1])*t, J: a[2] + (b[2]-a[2])*t, cd: x, clamped: clamped};
}

const GAMMA_C = 1.5;

// ---------- ECP 203/2025 values that the notes leave open ----------
// Table 4-13 (p.4-72): nominal cover by exposure class, mm. [fcu <= 25, fcu > 25]
const COVER_TABLE = {1:[25,20], 2:[30,25], 3:[35,30], 4:[45,40]};
let COVER = 70;                                     // the cover actually used in a run
const lambdaS = d => Math.min(1, Math.pow(1000/d, 0.25));       // 4-2-2-3 size factor
const quMaxOf = Fcu => Math.min(0.70*Math.sqrt(Fcu/GAMMA_C), 4.4);
function coverMin(cls, Fcu){
  const r = COVER_TABLE[cls] || COVER_TABLE[2];
  return Fcu <= 25 ? r[0] : r[1];
}
// 6-7-1-1-1: 0.15% of A_c at F_cu <= 30 rising to 0.18% at F_cu >= 40,
// not less than 5 phi 12 per metre (5 phi 10 per metre allowed for strip footings)
function rhoMin(Fcu){
  return Fcu <= 30 ? 0.0015 : (Fcu >= 40 ? 0.0018 : 0.0015 + 0.0003*(Fcu-30)/10);
}
function asMin(Fcu, d, strip){
  const floor = strip ? 5*Math.PI*100/4 : 5*Math.PI*144/4;
  return Math.max(rhoMin(Fcu)*1000*d, floor);
}
function asMinText(Fcu, strip){
  const pct = (rhoMin(Fcu)*100).toFixed(3).replace(/0+$/,"").replace(/\.$/,"");
  return "A_s,min = max("+pct+"% x 1000 x d, "+(strip?"393":"565")+")";
}
// largest bar diameter the design ended up with
function maxDiaOf(res){
  let m = 0; const seen = new Set();
  const walk = o => {
    if(!o || typeof o !== "object" || seen.has(o)) return;
    seen.add(o);
    for(const k in o){
      const v = o[k];
      if(typeof v === "number"){ if(k === "dia") m = Math.max(m, v); }
      else if(v && typeof v === "object") walk(v);
    }
  };
  walk(res && res.s);
  return m;
}
// 4-2-2-3: whatever the section carries, the shear stress may not exceed q_umax.
function shearMaxRows(qu, Fcu){
  const qumax = quMaxOf(Fcu);
  return {rows:[["Maximum shear stress","q_umax = 0.70 sqrt(F_cu/1.5), max 4.4",qumax,"N/mm²","p.4-28"]],
          check:["Maximum shear",qu,qumax,"q_u <= q_umax","p.4-28"]};
}

// Renders engineering notation with real subscripts / superscripts.
// Data strings are written as B_p.c., F_act, A_s,min, 10^6 and turned into HTML here.
function H(t){
  if(t===null||t===undefined) return "";
  let x=String(t);
  x=x.replace(/\^\(?([\d.]+)\)?/g,"<sup>$1</sup>");
  x=x.replace(/_([A-Za-z0-9][A-Za-z0-9.,]*)/g,"<sub>$1</sub>");
  x=x.replace(/<=/g,"≤").replace(/>=/g,"≥");
  return x;
} // p.9 gamma_c=1.5 ; p.36 cover 70 ; p.15 5D12/m

const TYPES = {
  strip:  {name:"Strip footing (per metre)", ref:"notes p.18-31"},
  square: {name:"Isolated square footing",    ref:"notes p.32-52"},
  rect:   {name:"Isolated rectangular footing",ref:"notes p.53-80"},
  pm:     {name:"Isolated footing, subjected to permanent moment (shifted)",ref:"notes p.84-97"},
  tm:     {name:"Isolated footing, subjected to temporary moment (not shifted)",ref:"notes p.98-124"},
  cr:     {name:"Combined rectangular footing, column near an existing building",ref:"notes p.204-236"},
  ct:     {name:"Combined trapezoidal footing, column near an existing building",ref:"notes p.237-251"},
  strap:  {name:"Strap beam",ref:"notes p.169-203"}
};

const FIELDS = {
  strip: [
    {k:"Pw",   label:"Wall working load P_w (kN/m)", v:350},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:100},
    {k:"bw",   label:"Wall thickness b_w (m)", v:0.25},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:30},
  ],
  square: [
    {k:"Pw",   label:"Column working load P_w (kN)", v:1450},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:150},
    {k:"a",    label:"Column a (m)", v:0.45},
    {k:"b",    label:"Column b (m)", v:0.60},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:40},
  ],
  rect: [
    {k:"Pw",   label:"Column working load P_w (kN)", v:1900},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:120},
    {k:"a",    label:"Column a, across B (m)", v:0.30},
    {k:"b",    label:"Column b, across L (m)", v:0.80},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:30},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:400},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:30},
  ],
  pm: [
    {k:"Pw",   label:"Column working load P_w (kN)", v:1500},
    {k:"Mx",   label:"Permanent moment M_x (kN.m)", v:450},
    {k:"My",   label:"Permanent moment M_y (kN.m)", v:600},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:150},
    {k:"a",    label:"Column a (m)", v:0.40},
    {k:"b",    label:"Column b (m)", v:0.70},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:30},
  ],
  tm: [
    {k:"Pw",   label:"Column working load P_w (kN)", v:1500},
    {k:"M",    label:"Temporary moment M (kN.m)", v:400},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:150},
    {k:"a",    label:"Column a (m)", v:0.40},
    {k:"b",    label:"Column b (m)", v:0.70},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:30},
  ],
  cr: [
    {k:"P1w", label:"P_1w at the property-line column (kN)", v:1000},
    {k:"P2w", label:"P_2w at the interior column (kN)", v:2200},
    {k:"S",   label:"Column spacing S (m)", v:4.5},
    {k:"qall",label:"Allowable bearing capacity q_all (kN/m²)", v:200},
    {k:"a1",  label:"Column 1 a_1 across the width (m)", v:0.45},
    {k:"b1",  label:"Column 1 b_1 along the length (m)", v:0.50},
    {k:"a2",  label:"Column 2 a_2 across the width (m)", v:0.45},
    {k:"b2",  label:"Column 2 b_2 along the length (m)", v:0.70},
    {k:"Fcu", label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",  label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc", label:"P.C. thickness t_p.c. (cm)", v:30},
  ],
  ct: [
    {k:"P1w", label:"P_1w at the property-line column (kN)", v:1800},
    {k:"P2w", label:"P_2w at the interior column (kN)", v:1600},
    {k:"S",   label:"Column spacing S (m)", v:5.0},
    {k:"D",   label:"D from the column C.L. to the boundary (m)", v:0.25},
    {k:"proj",label:"Projection beyond the far column (m)", v:0.75},
    {k:"qall",label:"Allowable bearing capacity q_all (kN/m²)", v:250},
    {k:"a1",  label:"Column 1 a_1 across the width (m)", v:0.45},
    {k:"b1",  label:"Column 1 b_1 along the length (m)", v:0.50},
    {k:"a2",  label:"Column 2 a_2 across the width (m)", v:0.45},
    {k:"b2",  label:"Column 2 b_2 along the length (m)", v:0.70},
    {k:"Fcu", label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",  label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc", label:"P.C. thickness t_p.c. (cm)", v:30},
  ],
  strap: [
    {k:"P1w", label:"P_1w at the property-line column (kN)", v:1000},
    {k:"P2w", label:"P_2w at the interior column (kN)", v:2200},
    {k:"S",   label:"Column spacing S (m)", v:7.0},
    {k:"qall",label:"Allowable bearing capacity q_all (kN/m²)", v:200},
    {k:"a1",  label:"Column 1 a_1 across the beam (m)", v:0.45},
    {k:"b1",  label:"Column 1 b_1 along the beam (m)", v:0.50},
    {k:"a2",  label:"Column 2 a_2 across the beam (m)", v:0.45},
    {k:"b2",  label:"Column 2 b_2 along the beam (m)", v:0.70},
    {k:"bb",  label:"Strap-beam width b (mm)", v:700},
    {k:"mu",  label:"Beam minimum-steel coefficient (%)", v:0.3125},
    {k:"t1",  label:"F_1 footing thickness t_1 (mm)", v:400},
    {k:"Fcu", label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",  label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc", label:"P.C. thickness t_p.c. (cm)", v:30},
  ]
};

// ECP 203/2025 inputs. The notes carry no cover rule of their own beyond the
// 70 mm they use, the code's cover table is indexed by an exposure class it does
// not name footings in, and the code gives no maximum bar spacing for footings.
// All three are entered by the designer, not assumed by the app.
const COMMON_FIELDS = [
  {k:"cover", label:"Nominal cover (mm)", v:70},
  {k:"expo",  label:"Exposure class (1-4)", v:2},
  {k:"smax",  label:"Maximum bar spacing (mm)", v:200}
];
for(const _ft in FIELDS) FIELDS[_ft] = FIELDS[_ft].concat(COMMON_FIELDS.map(o=>Object.assign({},o)));

// solve B in  N/(B(B+dl)) + 6M/(B(B+dl)^2) = q   (p.101-102, p.88)
function solveB(N,M,dl,q){
  const g = B => { const L=B+dl; return N/(B*L) + 6*M/(B*L*L) - q; };
  let lo=0.3, hi=60;
  for(let i=0;i<300;i++){ const mid=(lo+hi)/2; if(g(mid)>0) lo=mid; else hi=mid; }
  return (lo+hi)/2;
}

// ---------- helpers ----------
const f = (x,d=2)=> (x===null||x===undefined||Number.isNaN(x)) ? "—" :
  (Math.abs(x)>=1000 ? x.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})
                     : x.toFixed(d));
const up = (x,step)=> Math.ceil(x/step-1e-9)*step;
function fixedBars(AsPerM, dia, smax){
  const a=Math.PI*dia*dia/4, nMin=Math.ceil(1000/(smax||200)-1e-9);
  const n=Math.max(5, nMin, Math.ceil(AsPerM/a));
  return {dia, n, provided:n*a};
}
const qsuOf = Fcu => 0.16*Math.sqrt(Fcu/GAMMA_C);              // p.9
const round50 = mm => Math.max(300, up(mm,50));                 // 6-7-1-1-5: t >= 300 mm
function barsFor(AsPerM, smax){                                 // p.15: 5..10 bars/m, D>=12
  const dias=[12,16,18,20,22,25], nMin=Math.ceil(1000/(smax||200)-1e-9);
  for(const dia of dias){
    const a=Math.PI*dia*dia/4, n=Math.max(nMin, Math.ceil(AsPerM/a));
    if(n<=10) return {dia, n, provided:n*a};
  }
  const a=Math.PI*25*25/4, n=Math.max(nMin, Math.ceil(AsPerM/a));
  return {dia:25, n, provided:n*a};
}

// ---------- computation ----------
// C_1 and J are not inputs. The depth is computed first, from the notes' depth
// formula with the notes' coefficient C_1 = 5.0 (the notes give C_1 in the range
// 3.5-5.0 and use 5.0 in every footing example). C_1 is then read back out of the
// depth actually used, and J comes off the notes' chart at that C_1.
const NOTES_C1 = 5.0, NOTES_C1B = 4.5;
function compute(type, I){
  REV = {};
  I.C1 = NOTES_C1; I.J = 0.826;
  if(type === "strap"){ I.C1b = NOTES_C1B; I.Jb = 0.818; }
  // The cover is entered by the designer. It is never allowed below the code's
  // Table 4-13 minimum for the entered exposure class, nor below the largest bar
  // diameter; the value actually used flows into every t = d + cover.
  const expo = Math.min(4, Math.max(1, Math.round(I.expo || 2)));
  const cmin = coverMin(expo, I.Fcu);
  const entered = (I.cover !== undefined && I.cover > 0) ? I.cover : 70;
  COVER = Math.max(entered, cmin);
  let res = computeInner(type, I);
  const phi1 = maxDiaOf(res);
  if(phi1 > COVER){ COVER = phi1; res = computeInner(type, I); }
  const phiMax = maxDiaOf(res);
  res.cover = {entered, cmin, expo, used: COVER, phi: phiMax};
  if(res && res.steps && res.steps.length > 1){
    const add = [];
    if(type === "strap"){
      add.push(["Beam depth coefficient C_1","read back from the beam depth",REV.bc1,"",""]);
      add.push(["Beam lever arm J","off the notes' chart at C_1 = "+f(REV.bc1,3),REV.bj,"",""]);
      add.push(["Footing 1 coefficient C_1","read back from its depth",REV.f1c1,"",""]);
      add.push(["Footing 1 lever arm J","off the chart at C_1 = "+f(REV.f1c1,3),REV.f1j,"",""]);
      add.push(["Footing 2 coefficient C_1","read back from its depth",REV.f2c1,"",""]);
      add.push(["Footing 2 lever arm J","off the chart at C_1 = "+f(REV.f2c1,3),REV.f2j,"",""]);
    } else {
      add.push(["Depth coefficient C_1","read back from the depth: C_1 = d / sqrt(M x 10^6 / (F_cu b))",REV.c1,"",""]);
      add.push(["Lever arm J","off the notes' chart at C_1 = "+f(REV.c1,3),REV.j,"",""]);
    }
    const target = (type==="strap" ? res.steps.find(x=>/Beam section/i.test(x.title)) : null) || res.steps[1];
    const covRows = [
      ["Cover entered","cover entered by the designer",entered,"mm",""],
      ["Minimum cover","exposure class "+expo+", Table 4-13",cmin,"mm",""],
      ["Cover used","the greater of the two, and not below the largest bar",COVER,"mm",""]];
    if(entered < cmin) covRows.push(["Cover raised","the entered cover is below Table 4-13, the code minimum governs",cmin,"mm",""]);
    if(phiMax > Math.max(entered,cmin)) covRows.push(["Cover raised again","the entered cover is below the largest bar diameter",phiMax,"mm",""]);
    target.rows = target.rows.concat(covRows).concat(add);
  }
  return res;
}

function computeInner(type, I){
  const tpc = I.tpc/100;                    // cm -> m
  const PUL = 1.5*I.Pw;                     // p.34 / p.27 / p.129
  const qsu = qsuOf(I.Fcu);
  const out = {type, PUL, qsu, steps:[]};

  if(type==="strip"){
    const s = {};
    let Bpc, Brc, rows1=[];
    if(I.tpc>=20){ const Apc=I.Pw/I.qall; Bpc=Apc/1.0; Brc=Bpc-2*tpc;
      rows1.push(["P.C. area","A_p.c. = P_w / q_all",Apc,"m²","p.19"],
                 ["P.C. width","B_p.c. = A_p.c. / 1.0 m",Bpc,"m","p.19"],
                 ["R.C. width","B_r.c. = B_p.c. - 2 t_p.c.",Brc,"m","p.19"]);
    } else { const Arc=I.Pw/I.qall; Brc=Arc/1.0; Bpc=Brc+2*tpc;
      rows1.push(["R.C. area","A_r.c. = P_w / q_all",Arc,"m²","p.19"],
                 ["R.C. width","B_r.c. = A_r.c. / 1.0 m",Brc,"m","p.19"],
                 ["P.C. width","B_p.c. = B_r.c. + 2 t_p.c.",Bpc,"m","p.19"]);
    }
    if(I.BpcOv) Bpc=I.BpcOv;
    Brc=Bpc-2*tpc;
    if(I.BpcOv) rows1.push(["Adopted","B_p.c. entered by the designer → B_r.c. = B_p.c. - 2 t_p.c.",Brc,"m","p.19"]);
    Object.assign(s,{Bpc,Brc});
    const Fact = PUL/(Brc*1.0);            // p.20
    const Z = (Brc-I.bw)/2;                // p.20
    const M = Fact*Z*Z/2;                  // p.20
    const dReq = I.C1*Math.sqrt(M*1e6/(I.Fcu*1000));  // p.21
    let trc = round50(Math.max(dReq+COVER, I.bw*1000)), d = trc-COVER;
    let l = Z-d/2000, Qu = Fact*l*1.0, qu = Qu*1e3/(1000*d), iter=0, hist=[];
    while(qu>qsu && iter<40){ hist.push([trc,d,l,Qu,qu]); trc+=100; d=trc-COVER; l=Z-d/2000; Qu=Fact*l*1.0; qu=Qu*1e3/(1000*d); iter++; }
    const C1rev = c1FromDepth(d, M, 1000, I.Fcu), J = jFromC1(C1rev); REV.c1 = C1rev; REV.j = J;
    const As = M*1e6/(J*I.Fy*d), Asmin = asMin(I.Fcu, d, true);
    const Asd = Math.max(As,Asmin);
    const bars = I.dia ? fixedBars(Asd,I.dia, I.smax) : barsFor(Asd, I.smax);
    const AsSec = Math.max(0.20*Asd, Asmin);
    const barsSec = barsFor(AsSec, I.smax);
    Object.assign(s,{Fact,Z,M,dReq,trc,d,l,Qu,qu,As,Asmin,Asd,bars,AsSec,barsSec,hist});
    out.s=s;
    out.steps=[
      {id:"plan",title:"Footing area",sub:"Width of the R.C. footing from the allowable bearing capacity.",
       rows:rows1, kpi:[["B_r.c.",f(Brc,2),"m"],["B_p.c.",f(Bpc,2),"m"],["t_p.c.",f(I.tpc,0),"cm"],["P_u.l.",f(PUL,1),"kN/m"]]},
      {id:"depth",title:"Depth from moment",sub:"Cantilever moment at the wall face, then the notes' depth formula.",
       rows:[["Ultimate load","P_u.l. = 1.5 x P_w",PUL,"kN/m","p.34"],
             ["Contact pressure","F_act = P_u.l. / (B_r.c. x 1.0)",Fact,"kN/m²","p.20"],
             ["Cantilever","Z = (B_r.c. - b_w) / 2",Z,"m","p.20"],
             ["Moment","M_act = F_act x Z² / 2",M,"kN.m/m","p.20"],
             ["Effective depth","d = C1 x sqrt(M_act x 10^6 / (F_cu x 1000))",dReq,"mm","p.21"],
             ["R.C. thickness","t_r.c. = d + cover, cover = "+COVER+" mm, rounded up to 50 mm",trc,"mm","p.21"],
             ["Effective depth used","d = t_r.c. - cover",d,"mm","p.21"]]},
      {id:"shear",title:"Shear check",sub:"Critical section at d/2 from the wall face; the shear stress is checked against the concrete alone and against the maximum.",
       rows:[["Critical length","l = Z - d/2",l,"m","p.23"],
             ["Shear force","Q_u = F_act x l x 1.0",Qu,"kN","p.23"],
             ["Actual shear stress","q_u = Q_u x 10^3 / (1000 x d)",qu,"N/mm²","p.23"],
             ["Allowable shear stress","q_su = 0.16 sqrt(F_cu / 1.5)",qsu,"N/mm²","p.9"]].concat(shearMaxRows(qu,I.Fcu).rows),
       checks:[["Shear",qu,qsu,"q_u <= q_su","p.23-24"], shearMaxRows(qu,I.Fcu).check], hist:hist},
      {id:"steel",title:"Reinforcement",sub:"Main steel across the width, secondary steel along the strip.",
       rows:[["Main steel","A_s = M_act / (J x F_y x d)",As,"mm²/m","p.25"],
             ["Minimum",asMinText(I.Fcu,true),Asmin,"mm²/m","p.15"],
             ["Governing","A_s = max(A_s, A_smin)",Asd,"mm²/m","p.25"],
             ["Bar selection",barRow(bars),null,null,"app convention"],
             ["Secondary steel","A_s,sec = max(20% A_s, A_smin)",AsSec,"mm²/m","p.26"],
             ["Secondary bars",barsSec.n+" Ø"+barsSec.dia+" / m'",null,null,"app convention"]]}
    ];
  }

  if(type==="square" || type==="rect"){
    const s={};
    let Bpc,Lpc,Brc,Lrc,rows1=[];
    if(type==="square"){
      if(I.tpc>=20){ const Apc=I.Pw/I.qall; Bpc=Math.sqrt(Apc); Brc=Bpc-2*tpc; Lpc=Bpc; Lrc=Brc;
        rows1.push(["P.C. area","A_p.c. = P_w / q_all",Apc,"m²","p.33"],
                   ["P.C. side","B_p.c. = sqrt(P_w / q_all)",Bpc,"m","p.33"],
                   ["R.C. side","B_r.c. = B_p.c. - 2 t_p.c.",Brc,"m","p.33"]);
      } else { const Arc=I.Pw/I.qall; Brc=Math.sqrt(Arc); Bpc=Brc+2*tpc; Lrc=Brc; Lpc=Bpc;
        rows1.push(["R.C. area","A_r.c. = P_w / q_all",Arc,"m²","p.33"],
                   ["R.C. side","B_r.c. = sqrt(P_w / q_all)",Brc,"m","p.33"],
                   ["P.C. side","B_p.c. = B_r.c. + 2 t_p.c.",Bpc,"m","p.33"]);
      }
    } else {
      const dl = I.b-I.a;
      if(I.tpc>=20){ const Apc=I.Pw/I.qall; Bpc=(-dl+Math.sqrt(dl*dl+4*Apc))/2; Lpc=Bpc+dl; Brc=Bpc-2*tpc; Lrc=Lpc-2*tpc;
        rows1.push(["P.C. area","A_p.c. = P_w / q_all",Apc,"m²","p.68"],
                   ["Side difference","L_p.c. - B_p.c. = b - a",dl,"m","p.68"],
                   ["P.C. width","B_p.c. x (B_p.c. + (b-a)) = A_p.c.",Bpc,"m","p.68"],
                   ["P.C. length","L_p.c. = B_p.c. + (b - a)",Lpc,"m","p.68"],
                   ["R.C. width","B_r.c. = B_p.c. - 2 t_p.c.",Brc,"m","p.68"],
                   ["R.C. length","L_r.c. = L_p.c. - 2 t_p.c.",Lrc,"m","p.68"]);
      } else { const Arc=I.Pw/I.qall; Brc=(-dl+Math.sqrt(dl*dl+4*Arc))/2; Lrc=Brc+dl; Bpc=Brc+2*tpc; Lpc=Lrc+2*tpc;
        rows1.push(["R.C. area","A_r.c. = P_w / q_all",Arc,"m²","p.68"],
                   ["Side difference","L_r.c. - B_r.c. = b - a",dl,"m","p.68"],
                   ["R.C. width","B_r.c. x (B_r.c. + (b-a)) = A_r.c.",Brc,"m","p.68"],
                   ["R.C. length","L_r.c. = B_r.c. + (b - a)",Lrc,"m","p.68"],
                   ["P.C. width","B_p.c. = B_r.c. + 2 t_p.c.",Bpc,"m","p.68"],
                   ["P.C. length","L_p.c. = L_r.c. + 2 t_p.c.",Lpc,"m","p.68"]);
      }
    }
    if(I.BpcOv) Bpc=I.BpcOv;
    if(type==="square") Lpc=Bpc;
    if(I.LpcOv) Lpc=I.LpcOv;
    Brc=Bpc-2*tpc; Lrc=Lpc-2*tpc;
    if(I.BpcOv || I.LpcOv) rows1.push(["Adopted","B_p.c. / L_p.c. entered by the designer → B_r.c. = B_p.c. - 2 t_p.c., L_r.c. = L_p.c. - 2 t_p.c.",Lrc,"m (L_r.c.)","p.68"]);

    const Fact = PUL/(Brc*Lrc);
    let ZI,MI,dI,ZII,MII,dII,rowsD=[];
    if(type==="square"){
      ZI=(Brc-I.b)/2; MI=Fact*ZI*Brc*ZI/2;
      ZII=(Brc-I.a)/2; MII=Fact*ZII*Brc*ZII/2;
      rowsD=[["Contact pressure","F_act = P_u.l. / B_r.c.²",Fact,"kN/m²","p.34"],
             ["Direction I","Z_I = (B_r.c. - b) / 2",ZI,"m","p.34"],
             ["","M_I = (F_act x Z_I x B_r.c.) x Z_I / 2",MI,"kN.m","p.34"],
             ["Direction II","Z_II = (B_r.c. - a) / 2",ZII,"m","p.35"],
             ["","M_II = (F_act x Z_II x B_r.c.) x Z_II / 2",MII,"kN.m","p.35"]];
      dI=null; dII=null;
    } else {
      ZI=(Brc-I.a)/2; MI=Fact*ZI*Lrc*ZI/2; dI=I.C1*Math.sqrt(MI*1e6/(I.Fcu*Lrc*1000));
      ZII=(Lrc-I.b)/2; MII=Fact*ZII*Brc*ZII/2; dII=I.C1*Math.sqrt(MII*1e6/(I.Fcu*Brc*1000));
      rowsD=[["Contact pressure","F_act = P_u.l. / (B_r.c. x L_r.c.)",Fact,"kN/m²","p.69"],
             ["Direction I","Z_I = (B_r.c. - a) / 2",ZI,"m","p.57"],
             ["","M_I = (F_act x Z_I x L_r.c.) x Z_I / 2",MI,"kN.m","p.57"],
             ["","d_I = C1 sqrt(M_I x 10^6 / (F_cu x L_r.c.))",dI,"mm","p.58"],
             ["Direction II","Z_II = (L_r.c. - b) / 2",ZII,"m","p.58"],
             ["","M_II = (F_act x Z_II x B_r.c.) x Z_II / 2",MII,"kN.m","p.58"],
             ["","d_II = C1 sqrt(M_II x 10^6 / (F_cu x B_r.c.))",dII,"mm","p.58"],
             ["Governing","d = the larger of d_I and d_II",Math.max(dI,dII),"mm","p.58"]];
    }
    const Mmax = Math.max(MI,MII);
    const dReq = type==="square" ? I.C1*Math.sqrt(Mmax*1e6/(I.Fcu*Brc*1000)) : Math.max(dI,dII);
    let trc = round50(Math.max(dReq+COVER, Math.min(I.a,I.b)*1000)), d=trc-COVER;

    let iter=0,hist=[];
    const shearAt = () => {
      const l1 = ZI - d/2000, l2 = ZII - d/2000;
      const w1 = (type==="square"?Brc:Lrc);
      const Q1 = Fact*l1*w1, Q2 = Fact*l2*Brc;
      const q1 = Q1*1e3/(w1*1000*d), q2 = Q2*1e3/(Brc*1000*d);
      return q1>=q2 ? {l:l1,Q:Q1,q:q1,dir:"I",b:w1} : {l:l2,Q:Q2,q:q2,dir:"II",b:Brc};
    };
    let sh = shearAt();
    while(sh.q>qsu && iter<40){ hist.push([trc,d,sh.l,sh.Q,sh.q]); trc+=100; d=trc-COVER; sh=shearAt(); iter++; }
    const shearRowsOf = (z)=>[["Direction used",z.dir==="I"?"Direction I":"Direction II",null,null,"p.92"],
               ["Critical length","l = Z - d/2",convText(f(z.l,3)+" m"),null,"p.38"],
               ["Shear force","Q_u = F_act x l x width",z.Q,"kN","p.38"],
               ["Actual shear stress","q_u = Q_u x 10^3 / (b x d)",z.q,"N/mm²","p.38"],
               ["Allowable shear stress","q_su = 0.16 sqrt(F_cu / 1.5)",qsu,"N/mm²","p.9"]];
    let shearRows = shearRowsOf(sh);

    const sq = Math.sqrt(I.Fcu/GAMMA_C);
    let punchHist=[], pIter=0;
    const punchAt = () => {
      const dm = d/1000, ad = I.a+dm, bd = I.b+dm;
      const Qp = PUL - Fact*ad*bd;
      const Ap = (2*(ad*1000)+2*(bd*1000))*d;
      const bo = 2*(ad*1000)+2*(bd*1000);
      const ls = lambdaS(d);
      const terms = [0.8*ls*(4*d/bo+0.2)*sq, 0.316*ls*(0.5+Math.min(I.a,I.b)/Math.max(I.a,I.b))*sq, Math.min(0.316*ls*sq,1.70)];
      return {ad,bd,Qp,Ap,bo,terms,qpu:Qp*1e3/Ap,qpcu:Math.min.apply(null,terms)};
    };
    let pu = punchAt();
    while(pu.qpu > pu.qpcu && pIter<40){
      punchHist.push([trc,d,pu.qpu,pu.qpcu]);
      trc += 100; d = trc-COVER; sh = shearAt(); pu = punchAt(); pIter++;
    }
    const ad=pu.ad, bd=pu.bd, Qp=pu.Qp, Ap=pu.Ap, bo=pu.bo, terms=pu.terms, qpu=pu.qpu, qpcu=pu.qpcu;
    shearRows = shearRowsOf(sh);

    const gM = (type==="square") ? {M:Mmax,b:Brc*1000} : (dI>=dII ? {M:MI,b:Lrc*1000} : {M:MII,b:Brc*1000});
    const C1rev = c1FromDepth(d, gM.M, gM.b, I.Fcu), J = jFromC1(C1rev); REV.c1 = C1rev; REV.j = J;
    const AsI = MI*1e6/(J*I.Fy*d), AsII = MII*1e6/(J*I.Fy*d);
    const widthI = (type==="square"?Brc:Lrc)*1000, widthII = Brc*1000;
    const AsI_m = AsI/widthI*1000, AsII_m = AsII/widthII*1000;
    const Asmin = asMin(I.Fcu, d, false);
    const Asd = Math.max(AsI_m,AsII_m,Asmin);
    const bars = I.dia ? fixedBars(Asd,I.dia, I.smax) : barsFor(Asd, I.smax);

    Object.assign(s,{Bpc,Lpc,Brc,Lrc,Fact,ZI,ZII,MI,MII,Mmax,dReq,trc,d,sh,AsI,AsII,AsI_m,AsII_m,Asmin,Asd,bars,
      Qp,Ap,qpu,qpcu,terms,bo,ad,bd,hist,punchHist});
    out.s=s;
    out.steps=[
      {id:"plan",title:"Footing area",sub: type==="square"?"Square footing sized so the pressure equals q_all.":"Rectangular footing, sides differing by the column's side difference.",
       rows:rows1, kpi:[["B_r.c.",f(Brc,2),"m"],[type==="square"?"B_r.c.":"L_r.c.",f(type==="square"?Brc:Lrc,2),"m"],["t_p.c.",f(I.tpc,0),"cm"],["P_u.l.",f(PUL,1),"kN"]]},
      {id:"depth",title:"Depth from moment",sub:"Cantilever moment at the column face in each direction.",
       rows:rowsD.concat([["R.C. thickness","t_r.c. = d + cover, cover = "+COVER+" mm, rounded up to 50 mm",trc,"mm","p.36"],
             ["Effective depth used","d = t_r.c. - cover",d,"mm","p.36"]])},
      {id:"shear",title:"Shear check",sub:"Critical section at d/2 from the column face, the governing direction shown.",
       rows:shearRows.concat(shearMaxRows(sh.q,I.Fcu).rows),
       checks:[["Shear",sh.q,qsu,"q_u <= q_su","p.39"], shearMaxRows(sh.q,I.Fcu).check], hist:hist},
      {id:"punch",title:"Punching check",sub:"Perimeter at d/2 around the column; allowable stress is the least of three expressions.",
       rows:[["Punching force","Q_p = P_u.l. - F_act [(a+d)(b+d)]",Qp,"kN","p.40"],
             ["a + d",null,ad,"m","p.40"],["b + d",null,bd,"m","p.40"],
             ["Punching area","A_p = [2(a+d) + 2(b+d)] x d",Ap,"mm²","p.41"],
             ["Actual stress","q_pu = Q_p x 10^3 / A_p",qpu,"N/mm²","p.41"],
             ["Perimeter","b_o = 2(a+d) + 2(b+d)",bo,"mm","p.41"],
             ["Size factor","lambda_s = (1000/d)^0.25, max 1",lambdaS(d),"","p.4-28"],
             ["Allowable (1)","0.8 lambda_s (alpha d / b_o + 0.2) sqrt(F_cu/1.5), alpha = 4",terms[0],"N/mm²","p.10"],
             ["Allowable (2)","0.316 lambda_s (0.5 + alpha/b) sqrt(F_cu/1.5)",terms[1],"N/mm²","p.10"],
             ["Allowable (3)","0.316 lambda_s sqrt(F_cu/1.5), max 1.70",terms[2],"N/mm²","p.10"],
             ["Governing allowable","q_pcu = least of the three",qpcu,"N/mm²","p.10"]],
       checks:[["Punching",qpu,qpcu,"q_pu <= q_pcu","p.42"]], hist2:punchHist},
      {id:"steel",title:"Reinforcement",sub:"Each direction is designed for its own moment, then the minimum is applied.",
       rows:[["Direction I","A_sI = M_I / (J x F_y x d)",AsI,"mm²","p.65"],
             ["","per metre = A_sI / (integration width)",AsI_m,"mm²/m","p.65"],
             ["Direction II","A_sII = M_II / (J x F_y x d)",AsII,"mm²","p.66"],
             ["","per metre = A_sII / (integration width)",AsII_m,"mm²/m","p.66"],
             ["Minimum",asMinText(I.Fcu,false),Asmin,"mm²/m","p.15"],
             ["Governing","A_s = max(A_sI, A_sII, A_smin)",Asd,"mm²/m","p.66"],
             ["Bar selection",barRow(bars),null,null,"app convention"]]}
    ];
  }
  if(type==="pm" || type==="tm"){
    const s={};
    const isPM = (type==="pm");
    const dl = I.b - I.a;
    let Bpc,Lpc,Brc,Lrc,rows1=[];
    if(I.tpc>=20){
      const Bs = isPM ? (-dl+Math.sqrt(dl*dl+4*(I.Pw/I.qall)))/2 : solveB(I.Pw,I.M,dl,I.qall);
      Bpc = up(Bs,0.10); Lpc = Bpc + dl;
      Brc = Bpc-2*tpc; Lrc = Lpc-2*tpc;
      rows1.push(["Side difference","L_p.c. - B_p.c. = b - a",dl,"m",isPM?"p.88":"p.101"],
                 ["P.C. width",isPM?"B_p.c. (B_p.c. + (b-a)) = P_w / q_all":"B_p.c. solved with F1 = q_all and L_p.c. - B_p.c. = b - a",Bpc,"m",isPM?"p.88":"p.102"],
                 ["P.C. length","L_p.c. = B_p.c. + (b - a)",Lpc,"m",isPM?"p.88":"p.102"],
                 ["R.C. width","B_r.c. = B_p.c. - 2 t_p.c.",Brc,"m",isPM?"p.88":"p.102"],
                 ["R.C. length","L_r.c. = L_p.c. - 2 t_p.c.",Lrc,"m",isPM?"p.88":"p.102"]);
    } else {
      const Bs = isPM ? (-dl+Math.sqrt(dl*dl+4*(I.Pw/I.qall)))/2 : solveB(I.Pw,I.M,dl,I.qall);
      Brc = up(Bs,0.10); Lrc = Brc + dl;
      Bpc = Brc+2*tpc; Lpc = Lrc+2*tpc;
      rows1.push(["Side difference","L_r.c. - B_r.c. = b - a",dl,"m",isPM?"p.88":"p.102"],
                 ["R.C. width",isPM?"B_r.c. (B_r.c. + (b-a)) = P_w / q_all":"B_r.c. solved with F1 = q_all and L_r.c. - B_r.c. = b - a",Brc,"m",isPM?"p.88":"p.102"],
                 ["R.C. length","L_r.c. = B_r.c. + (b - a)",Lrc,"m",isPM?"p.88":"p.102"],
                 ["P.C. width","B_p.c. = B_r.c. + 2 t_p.c.",Bpc,"m",isPM?"p.88":"p.102"],
                 ["P.C. length","L_p.c. = L_r.c. + 2 t_p.c.",Lpc,"m",isPM?"p.88":"p.102"]);
    }
    if(I.BpcOv){ Bpc=I.BpcOv; Lpc=Bpc+dl; Brc=Bpc-2*tpc; Lrc=Lpc-2*tpc;
      rows1.push(["Adopted","B_p.c. entered by the designer → B_r.c. = B_p.c. - 2 t_p.c., L_r.c. = L_p.c. - 2 t_p.c.",Brc,"m (B_r.c.)",isPM?"p.88":"p.102"]); }
    if(I.LpcOv){ Lpc=I.LpcOv; Bpc=Lpc-dl; Brc=Bpc-2*tpc; Lrc=Lpc-2*tpc;
      rows1.push(["Adopted","L_p.c. entered by the designer → B_p.c. = L_p.c. - (b - a)",Lpc,"m (L_p.c.)",isPM?"p.88":"p.102"]); }

    let ZI,ZII,MI,MII,dI,dII,rowsD=[],ex=null,ey=null,F1=null,F2=null,F3=null,F1av=null,F2av=null;
    if(isPM){
      ex = I.Mx/I.Pw; ey = I.My/I.Pw;
      const Fact = PUL/(Brc*Lrc);
      ZI = Lrc/2 - I.b/2 + ex;
      ZII = Brc/2 - I.a/2 + ey;
      MI = Fact*ZI*Brc*ZI/2;
      MII = Fact*ZII*Lrc*ZII/2;
      dI = I.C1*Math.sqrt(MI*1e6/(I.Fcu*Brc*1000));
      dII = I.C1*Math.sqrt(MII*1e6/(I.Fcu*Lrc*1000));
      rowsD=[["Shift along L","e_x = M_x / P_w",ex,"m","p.85"],
             ["Shift along B","e_y = M_y / P_w",ey,"m","p.85"],
             ["Contact pressure","F_act = P_u.l. / (B_r.c. x L_r.c.)",Fact,"kN/m²","p.89"],
             ["Direction I","Z_I = L_r.c./2 - b/2 + e_x",ZI,"m","p.89"],
             ["","M_I = (F_act x Z_I x B_r.c.) x Z_I / 2",MI,"kN.m","p.89"],
             ["","d_I = C1 sqrt(M_I x 10^6 / (F_cu x B_r.c.))",dI,"mm","p.90"],
             ["Direction II","Z_II = B_r.c./2 - a/2 + e_y",convText(f(ZII,3)+" m"),null,"p.90"],
             ["","M_II = (F_act x Z_II x L_r.c.) x Z_II / 2",MII,"kN.m","p.90"],
             ["","d_II = C1 sqrt(M_II x 10^6 / (F_cu x L_r.c.))",dII,"mm","p.90"],
             ["Governing","d = the larger of d_I and d_II",Math.max(dI,dII),"mm","p.91"]];
      Object.assign(s,{Fact,ex,ey});
    } else {
      const MUL = 1.5*I.M;
      const Fact = PUL/(Brc*Lrc);
      F1 = Fact + 6*MUL/(Brc*Lrc*Lrc);
      F2 = Fact - 6*MUL/(Brc*Lrc*Lrc);
      ZI = (Lrc-I.b)/2;
      F3 = ((Lrc-ZI)/Lrc)*(F1-F2) + F2;
      F1av = (F1+F3)/2;
      MI = F1av*ZI*Brc*ZI/2;
      dI = I.C1*Math.sqrt(MI*1e6/(I.Fcu*Brc*1000));
      ZII = (Brc-I.a)/2;
      F2av = (F1+F2)/2;
      MII = F2av*ZII*Lrc*ZII/2;
      dII = I.C1*Math.sqrt(MII*1e6/(I.Fcu*Lrc*1000));
      rowsD=[["Ultimate moment","M_u.l. = 1.5 M",MUL,"kN.m","p.103"],
             ["Max stress","F1 = P_u.l./(B_r.c. L_r.c.) + 6 M_u.l./(B_r.c. L_r.c.²)",F1,"kN/m²","p.103"],
             ["Min stress","F2 = P_u.l./(B_r.c. L_r.c.) - 6 M_u.l./(B_r.c. L_r.c.²)",F2,"kN/m²","p.103"],
             ["Direction I","Z_I = (L_r.c. - b) / 2",ZI,"m","p.103"],
             ["Stress at the face","F3 = ((L_r.c. - Z_I)/L_r.c.)(F1 - F2) + F2",F3,"kN/m²","p.103"],
             ["Average stress","F_Iav = (F1 + F3) / 2",F1av,"kN/m²","p.104"],
             ["","M_I = (F_Iav x Z_I x B_r.c.) x Z_I / 2",MI,"kN.m","p.104"],
             ["","d_I = C1 sqrt(M_I x 10^6 / (F_cu x B_r.c.))",dI,"mm","p.104"],
             ["Direction II","Z_II = (B_r.c. - a) / 2",ZII,"m","p.105"],
             ["Average stress","F_IIav = (F1 + F2) / 2",F2av,"kN/m²","p.105"],
             ["","M_II = (F_IIav x Z_II x L_r.c.) x Z_II / 2",MII,"kN.m","p.105"],
             ["","d_II = C1 sqrt(M_II x 10^6 / (F_cu x L_r.c.))",dII,"mm","p.105"],
             ["Governing","d = the larger of d_I and d_II",Math.max(dI,dII),"mm","p.105"]];
      Object.assign(s,{Fact,F1,F2,F3,F1av,F2av,MUL});
    }
    const dReq = Math.max(dI,dII);
    let trc = round50(Math.max(dReq+COVER, Math.min(I.a,I.b)*1000)), d = trc-COVER;

    // shear
    let iter=0, hist=[];
    const shearAt = () => {
      if(isPM){
        const lI = ZI - d/2000, lII = ZII - d/2000;
        const l = Math.max(lI,lII), Q = s.Fact*l*1.0, q = Q*1e3/(1000*d);
        return {lI,lII,l,Q,q,dir:(lI>=lII?"I":"II")};
      }
      const l = ZI - d/2000;
      const F4 = ((Lrc-l)/Lrc)*(F1-F2) + F2;
      const Fav = (F1+F4)/2, Q = Fav*l*1.0, q = Q*1e3/(1000*d);
      return {l,F4,Fav,Q,q,dir:"I"};
    };
    let sh = shearAt();
    while(sh.q>qsu && iter<40){ hist.push([trc,d,sh.l,sh.Q,sh.q]); trc+=100; d=trc-COVER; sh=shearAt(); iter++; }
    const shearRows = isPM ? [
        ["Direction I","l_I = Z_I - d/2",sh.lI,"m","p.92"],
        ["Direction II","l_II = Z_II - d/2",convText(f(sh.lII,3)+" m"),null,"p.92"],
        ["Critical length","l = the larger of l_I and l_II",convText(f(sh.l,3)+" m"),null,"p.92"],
        ["Shear force","Q_u = F_act x l x 1.0",sh.Q,"kN","p.92"],
        ["Actual shear stress","q_u = Q_u x 10^3 / (1000 x d)",sh.q,"N/mm²","p.92"],
        ["Allowable shear stress","q_su = 0.16 sqrt(F_cu / 1.5)",qsu,"N/mm²","p.9"]]
      : [
        ["Critical length","l = Z_I - d/2",convText(f(sh.l,3)+" m"),null,"p.106"],
        ["Stress at the section","F4 = ((L_r.c. - l)/L_r.c.)(F1 - F2) + F2",sh.F4,"kN/m²","p.106"],
        ["Average stress","F_3av = (F1 + F4) / 2",sh.Fav,"kN/m²","p.106"],
        ["Shear force","Q_u = F_3av x l x 1.0",sh.Q,"kN","p.106"],
        ["Actual shear stress","q_u = Q_u x 10^3 / (1000 x d)",sh.q,"N/mm²","p.106"],
        ["Allowable shear stress","q_su = 0.16 sqrt(F_cu / 1.5)",qsu,"N/mm²","p.9"]];

    // punching
    const sq = Math.sqrt(I.Fcu/GAMMA_C);
    let punchHist=[], pIter=0;
    const punchAt = () => {
      const dm = d/1000, ad = I.a+dm, bd = I.b+dm;
      const Fp = isPM ? s.Fact : (F1+F2)/2;
      const Qp = PUL - Fp*ad*bd;
      const bo = 2*(ad*1000)+2*(bd*1000);
      const Ap = bo*d;
      const ls = lambdaS(d);
      const terms = [0.8*ls*(4*d/bo+0.2)*sq, 0.316*ls*(0.5+Math.min(I.a,I.b)/Math.max(I.a,I.b))*sq, Math.min(0.316*ls*sq,1.70)];
      return {ad,bd,Qp,Ap,bo,terms,Fp,qpu:Qp*1e3/Ap,qpcu:Math.min.apply(null,terms)};
    };
    let pu = punchAt();
    while(pu.qpu > pu.qpcu && pIter<40){ punchHist.push([trc,d,pu.qpu,pu.qpcu]); trc+=100; d=trc-COVER; sh=shearAt(); pu=punchAt(); pIter++; }
    const {ad,bd,Qp,Ap,bo,terms,qpu,qpcu} = pu;

    // steel
    const gM = (dI>=dII) ? {M:MI,b:Brc*1000} : {M:MII,b:Lrc*1000};
    const C1rev = c1FromDepth(d, gM.M, gM.b, I.Fcu), J = jFromC1(C1rev); REV.c1 = C1rev; REV.j = J;
    const AsI = MI*1e6/(J*I.Fy*d), AsII = MII*1e6/(J*I.Fy*d);
    const AsI_m = AsI/Brc, AsII_m = AsII/Lrc;
    const Asmin = asMin(I.Fcu, d, false);
    const AsdI = Math.max(AsI_m,Asmin), AsdII = Math.max(AsII_m,Asmin);
    const bars  = I.dia ? fixedBars(AsdI,I.dia, I.smax)  : barsFor(AsdI, I.smax);
    const barsII= I.dia ? fixedBars(AsdII,I.dia, I.smax) : barsFor(AsdII, I.smax);
    const Asd = Math.max(AsdI,AsdII);

    Object.assign(s,{Bpc,Lpc,Brc,Lrc,ZI,ZII,MI,MII,dReq,trc,d,sh,AsI,AsII,AsI_m,AsII_m,Asmin,Asd,bars,barsII,
      Qp,Ap,qpu,qpcu,terms,bo,ad,bd,hist,punchHist,dI,dII,qu:sh.q});
    out.s=s;
    out.steps=[
      {id:"plan",title:"Footing area",sub: isPM
        ? "The footing is shifted opposite to the moment so the pressure becomes uniform, then sized for P alone."
        : "The footing is not shifted: the plan is sized so the maximum pressure equals q_all and the minimum stays above zero.",
       rows:rows1, kpi:[["B_r.c.",f(Brc,2),"m"],["L_r.c.",f(Lrc,2),"m"],["t_p.c.",f(I.tpc,0),"cm"],["P_u.l.",f(PUL,1),"kN"]]},
      {id:"depth",title:"Depth from moment",sub:"Two directions, each with its own lever arm on the pressure diagram.",
       rows:rowsD.concat([["R.C. thickness","t_r.c. = d + cover, cover = "+COVER+" mm, rounded up to 50 mm",trc,"mm",isPM?"p.91":"p.105"],
             ["Effective depth used","d = t_r.c. - cover",d,"mm",isPM?"p.91":"p.105"]])},
      {id:"shear",title:"Shear check",sub: isPM
        ? "Critical section at d/2 from the column face, in whichever direction gives the longer arm."
        : "Critical section at d/2 from the column face; the pressure there is interpolated from the trapezoid.",
       rows:shearRows.concat(shearMaxRows(sh.q,I.Fcu).rows),
       checks:[["Shear",sh.q,qsu,"q_u <= q_su",isPM?"p.92":"p.107"], shearMaxRows(sh.q,I.Fcu).check], hist:hist},
      {id:"punch",title:"Punching check",sub: isPM
        ? "Perimeter at d/2 around the column; the pressure is the uniform F_act."
        : "Perimeter at d/2 around the column; the pressure is the mean of F1 and F2.",
       rows:[["Pressure used", isPM?"F_act (uniform)":"F_av = (F1 + F2) / 2",pu.Fp,"kN/m²",isPM?"p.93":"p.108"],
             ["Punching force","Q_p = P_u.l. - F [(a+d)(b+d)]",Qp,"kN",isPM?"p.93":"p.108"],
             ["a + d",null,ad,"m",isPM?"p.93":"p.108"],["b + d",null,bd,"m",isPM?"p.93":"p.108"],
             ["Punching area","A_p = [2(a+d) + 2(b+d)] x d",Ap,"mm²",isPM?"p.93":"p.108"],
             ["Actual stress","q_pu = Q_p x 10^3 / A_p",qpu,"N/mm²",isPM?"p.93":"p.109"],
             ["Perimeter","b_o = 2(a+d) + 2(b+d)",bo,"mm","p.10"],
             ["Size factor","lambda_s = (1000/d)^0.25, max 1",lambdaS(d),"","p.4-28"],
             ["Allowable (1)","0.8 lambda_s (alpha d / b_o + 0.2) sqrt(F_cu/1.5), alpha = 4",terms[0],"N/mm²","p.10"],
             ["Allowable (2)","0.316 lambda_s (0.5 + alpha/b) sqrt(F_cu/1.5)",terms[1],"N/mm²","p.10"],
             ["Allowable (3)","0.316 lambda_s sqrt(F_cu/1.5), max 1.70",terms[2],"N/mm²","p.10"],
             ["Governing allowable","q_pcu = least of the three",qpcu,"N/mm²","p.10"]],
       checks:[["Punching",qpu,qpcu,"q_pu <= q_pcu",isPM?"p.94":"p.109"]], hist2:punchHist},
      {id:"steel",title:"Reinforcement",sub:"Each direction carries its own moment; the minimum is applied to both.",
       rows:[["Direction I","A_sI = M_I / (J x F_y x d)",AsI,"mm²",isPM?"p.95":"p.122"],
             ["","per metre = A_sI / B_r.c.",AsI_m,"mm²/m",isPM?"p.95":"p.122"],
             ["Direction II","A_sII = M_II / (J x F_y x d)",AsII,"mm²",isPM?"p.96":"p.123"],
             ["","per metre = A_sII / L_r.c.",AsII_m,"mm²/m",isPM?"p.96":"p.123"],
             ["Minimum",asMinText(I.Fcu,false),Asmin,"mm²/m","p.15"],
             ["Direction I bars",bars.n+" Ø"+bars.dia+" / m'  (provided "+convText(f(bars.provided,0)+" mm²/m")+")",null,null,"app convention"],
             ["Direction II bars",barsII.n+" Ø"+barsII.dia+" / m'  (provided "+convText(f(barsII.provided,0)+" mm²/m")+")",null,null,"app convention"]]}
    ];
  }
  if(type==="cr" || type==="ct"){
    const s={};
    const isCT = (type==="ct");
    const R = I.P1w+I.P2w, RUL = 1.5*R, P1UL = 1.5*I.P1w, P2UL = 1.5*I.P2w;
    const Xr = isCT ? I.P2w*I.S/R : I.P1w*I.S/R;
    let L, Lrc, Lpc, B1pc=0, B2pc=0, B1rc=0, B2rc=0, Bav=0, rows1=[], Xt=null;
    if(!isCT){
      L = up(2*((I.S-Xr)+I.b1/2),0.10);
      if(I.LrcOv) L = I.LrcOv;
      Lrc = Lpc = L;
      let Bpc = up(R/(I.qall*L),0.10);
      if(I.BpcOv) Bpc = I.BpcOv;
      const Brc_ = Bpc-2*tpc;
      Bav = Brc_;
      rows1=[["Resultant position","X = P_1w x S / R",Xr,"m","p.204"],
             ["R.C. length","L_r.c. = 2[(S - X) + b_1/2], rounded up",Lrc,"m","p.205"],
             ["P.C. length","L_p.c. = L_r.c. (no projection past the R.C.)",Lpc,"m","p.205"],
             ["R.C. width","B_r.c. = B_p.c. - 2 t_p.c.  with  B_p.c. = R_w/(q_all L_p.c.)",Brc_,"m","p.205"]];
      s.Brc = Brc_;
    } else {
      L = I.D + I.S + I.proj;
      Lrc = Lpc = L;
      Xt = Xr + I.D;
      const A = R/I.qall, Sb = 2*A/L;
      const b2 = Sb*(3*Xt/L - 1), b1 = Sb-b2;
      if(I.tpc>=20){
        B1pc=up(b1,0.10); B2pc=up(b2,0.10);
        B1rc=B1pc-2*tpc; B2rc=B2pc-2*tpc;
      } else {
        B1rc=up(b1,0.10); B2rc=up(b2,0.10);
        B1pc=B1rc+2*tpc; B2pc=B2rc+2*tpc;
      }
      Bav = (B1rc+B2rc)/2;
      rows1=[["Length","L_r.c. = L_p.c. = D + S + projection",Lrc,"m","p.238"],
             ["Resultant from C_1","X_R = P_2w S / R",Xr,"m","p.238"],
             ["Resultant from the boundary","X_T = X_R + D",Xt,"m","p.238"],
             ["Area","A_p.c. = R_w/q_all = L (B_1 + B_2)/2",R/I.qall,"m²","p.239"],
             ["Wide side","B_1 from  X_T = (L/3)(B_1 + 2 B_2)/(B_1 + B_2)",B1rc,"m (R.C.)","p.239"],
             ["Narrow side","B_2 from the same pair of equations",B2rc,"m (R.C.)","p.239"],
             ["Average width","B_av = (B_1r.c. + B_2r.c.)/2",Bav,"m","p.240"]];
      s.B1rc=B1rc; s.B2rc=B2rc;
    }
    const Fact = RUL/(Bav*Lrc);
    const w = RUL/Lrc;
    const X0 = P1UL/w;
    const Msag = P1UL*(X0-I.b1/2) - w*X0*X0/2;
    const aC = Lrc-(I.b1/2+I.S)-I.b2/2;
    const Mhog = w*aC*aC/2;
    const Mmax = Math.max(Msag,Mhog);

    const d0 = I.C1*Math.sqrt(Mmax*1e6/(I.Fcu*Bav*1000));
    let trc = round50(Math.max(d0+COVER, Math.min(I.a1,I.b1,I.a2,I.b2)*1000)), d = trc-COVER;

    const dInit = d;
    const hb = (dd) => {
      const dm = dd/1000, L1 = I.b1 + dm, L2 = I.b2 + 2*dm;
      let Bw1=Bav, Bw2=Bav;
      if(isCT){
        const Bx = x => B1rc + (B2rc-B1rc)*x/Lrc;
        Bw1 = (Bx(0)+Bx(L1))/2;
        const xc2 = I.b1/2+I.S;
        Bw2 = (Bx(xc2-I.b2/2-d)+Bx(xc2+I.b2/2+d))/2;
      }
      const Z1 = (Bw1-I.a1)/2, Z2 = (Bw2-I.a2)/2;
      const F1a = P1UL/(Bw1*L1), F2a = P2UL/(Bw2*L2);
      const M1a = F1a*Z1*Z1/2, M2a = F2a*Z2*Z2/2;
      return {L1,L2,Bw1,Bw2,Z1,Z2,F1a,F2a,M1a,M2a,Mb:Math.max(M1a,M2a)};
    };
    const T = hb(dInit);
    const C1back = dInit/Math.sqrt(T.Mb*1e6/(I.Fcu*1000));

    const qsu = qsuOf(I.Fcu);
    const shearAt = () => {
      const x2 = I.b1/2+I.S;
      const Qs = [w*(I.b1/2), w*I.b1-P1UL, w*(x2-I.b2/2)-P1UL, w*(x2+I.b2/2)-P1UL-P2UL];
      const Qmax = Math.max.apply(null, Qs.map(Math.abs));
      const Qcr = Qmax - w*d/2000;
      return {Qmax, Qcr, q:Qcr*1e3/(Bav*1000*d)};
    };
    let sh = shearAt(), hist=[], it=0;
    while(sh.q>qsu && it<40){ hist.push([trc,d,sh.Qmax,sh.Qcr,sh.q]); trc+=100; d=trc-COVER; sh=shearAt(); it++; }

    const sq = Math.sqrt(I.Fcu/GAMMA_C);
    const punchAt = () => {
      const dm=d/1000, ad1=I.a1+dm, bd1=I.b1+dm/2, ad2=I.a2+dm, bd2=I.b2+dm;
      const Qp1 = P1UL - Fact*ad1*bd1, bo1 = (2*bd1+ad1)*1000, Ap1 = bo1*d;
      const Qp2 = P2UL - Fact*ad2*bd2, bo2 = (2*ad2+2*bd2)*1000, Ap2 = bo2*d;
      const ls = lambdaS(d);
      const t1 = [0.8*ls*(3*d/bo1+0.2)*sq, 0.316*ls*(0.5+Math.min(I.a1,I.b1)/Math.max(I.a1,I.b1))*sq, Math.min(0.316*ls*sq,1.70)];
      const t2 = [0.8*ls*(4*d/bo2+0.2)*sq, 0.316*ls*(0.5+Math.min(I.a2,I.b2)/Math.max(I.a2,I.b2))*sq, Math.min(0.316*ls*sq,1.70)];
      return {ad1,bd1,ad2,bd2,Qp1,Ap1,bo1,Qp2,Ap2,bo2,t1,t2,
              q1:Qp1*1e3/Ap1, q2:Qp2*1e3/Ap2, a1:Math.min.apply(null,t1), a2:Math.min.apply(null,t2)};
    };
    let pu = punchAt(), hist2=[], pit=0;
    while((pu.q1>pu.a1 || pu.q2>pu.a2) && pit<40){
      hist2.push([trc,d,Math.max(pu.q1,pu.q2),Math.min(pu.a1,pu.a2)]);
      trc+=100; d=trc-COVER; sh=shearAt(); pu=punchAt(); pit++;
    }

    const Asmin = asMin(I.Fcu, d, false);
    const C1rev = c1FromDepth(d, Mmax, Bav*1000, I.Fcu), J = jFromC1(C1rev); REV.c1 = C1rev; REV.j = J;
    const AsTop = Msag*1e6/(J*I.Fy*d)/Bav;
    const AsBott = Mhog*1e6/(J*I.Fy*d)/Bav;
    const AsT1 = T.M1a*1e6/(J*I.Fy*d), AsT2 = T.M2a*1e6/(J*I.Fy*d);
    const AsTopD = Math.max(AsTop,Asmin), AsBottD = Math.max(AsBott,Asmin);
    const AsTr = Math.max(AsT1,AsT2,Asmin);
    const barsTop = fixedBars(AsTopD, I.dia||22, I.smax);
    const barsBott = fixedBars(AsBottD, I.dia||22, I.smax);
    const barsTr = fixedBars(AsTr, I.dia2||18, I.smax);

    Object.assign(s,{Lrc,Lpc,Bav,Fact,w,X0,Msag,Mhog,Mmax,d0,trc,d,T,sh,pu,Asmin,
      AsTop,AsBott,AsT1,AsT2,Asd:Math.max(AsTopD,AsBottD),bars:barsTop,barsBott,barsTr,
      qpu:Math.max(pu.q1,pu.q2), qpcu:Math.min(pu.a1,pu.a2), qu:sh.q, Xt,
      kpiSum:[[isCT?"B_1r.c. / B_2r.c.":"B_r.c.", isCT?f(B1rc,2)+" / "+f(B2rc,2)+" m":f(Bav,2)+" m"],
              ["L_r.c.",convText(f(Lrc,2)+" m")],["t_r.c.",convText(f(trc,0)+" mm")],["d",convText(f(d,0)+" mm")]],
      sumRows:[["Ultimate load R_u.l.",f(RUL,1),"kN"],
               ["Contact pressure F_act",f(Fact,1),"kN/m²"],
               ["Design moment M_max",f(Mmax,1),"kN.m"],
               ["Shear q_u / q_su",f(sh.q,3)+" / "+f(qsu,3),"N/mm²"],
               ["Punching, column 1",f(pu.q1,3)+" / "+f(pu.a1,3),"N/mm²"],
               ["Punching, column 2",f(pu.q2,3)+" / "+f(pu.a2,3),"N/mm²"],
               ["Top steel",barsTop.n+" Ø"+barsTop.dia+" / m'",convText(f(AsTop,0)+" mm²/m")],
               ["Bottom steel",barsBott.n+" Ø"+barsBott.dia+" / m'",convText(f(AsBott,0)+" mm²/m")],
               ["Transverse steel",barsTr.n+" Ø"+barsTr.dia+" / m' each",convText(f(Math.max(AsT1,AsT2),0)+" mm²/m")],
               ["Minimum steel A_s,min",f(Asmin,0),"mm²/m"]],
      notes: isCT ? ["This type has no worked example anywhere in the notes. The procedure on these screens is the notes' own, but no number here can be checked against a printed example, so treat every value as unverified.",
                     "The length carries a projection the notes give only as a range, 0.5 to 1.0 m, and never fix. It is an input here."]
        : ["The notes round L_r.c. = 6.64 up to 6.70 rather than to the nearest 5 cm, which would be 6.65. This app rounds the length up to the next 10 cm and the width up to the next 10 cm, which reproduces 6.70 and 2.40.",
           "The transverse direction is checked at the depth before the shear increase, as the notes do. They do not re-check it after the depth grows."]});
    out.s = s;
    out.steps=[
      {id:"area",title:"Footing area",sub:isCT
        ? "Trapezoid at a property line: the length is fixed from the geometry, then the two widths come from the area and the centroid."
        : "Rectangle at a property line: the length comes from the resultant, the width from the area.",
       rows:rows1, kpi:[["L_r.c.",f(Lrc,2),"m"],["B_av",f(Bav,2),"m"],["t_p.c.",f(I.tpc,0),"cm"],["R_u.l.",f(RUL,1),"kN"]]},
      {id:"mom",title:"Design moments",sub:"The footing is taken as a beam of width B_av under the uniform upward pressure, with the two column loads on it.",
       rows:[["P_1 ultimate","P_1u.l. = 1.5 P_1w",P1UL,"kN","p.206"],
             ["P_2 ultimate","P_2u.l. = 1.5 P_2w",P2UL,"kN","p.206"],
             ["Contact pressure","F_act = R_u.l./(B_av L_r.c.)",Fact,"kN/m²","p.206"],
             ["Line load","w_u.l. = R_u.l./L_r.c.",w,"kN/m","p.206"],
             ["Zero shear","X_0 = P_1u.l./w_u.l.",X0,"m","p.207"],
             ["M_max(-ve) at zero shear","M = P_1u.l.(X_0 - b_1/2) - w X_0^2/2",Msag,"kN.m","p.207"],
             ["Cantilever arm","a = L_r.c. - (b_1/2 + S) - b_2/2",aC,"m","p.207"],
             ["M_max(+ve) at the far cantilever","M = w a^2/2",Mhog,"kN.m","p.207"],
             ["Design moment","M_max = the larger of the two",Mmax,"kN.m","p.208"]]},
      {id:"depth",title:"Depth from the longitudinal moment",sub:"One depth for the whole footing, from the larger of the two moments.",
       rows:[["Required depth","d = C_1 sqrt(M_max x 10^6/(F_cu B_av))",d0,"mm","p.208"],
             ["R.C. thickness","t_r.c. = d + cover, cover = "+COVER+" mm, rounded up to 50 mm",trc,"mm","p.208"],
             ["Effective depth","d = t_r.c. - cover",d,"mm","p.208"]]},
      {id:"trans",title:"Depth in the transverse direction",sub:"Each column is spread across the width as a hidden beam of length L = b + d (one side only at the boundary).",
       rows:[["Hidden beam 1","L_1 = b_1 + d",T.L1,"m","p.208"],
             ["","Z_1 = (B_av - a_1)/2",T.Z1,"m","p.208"],
             ["","F_1act = P_1u.l./(B_av L_1)",T.F1a,"kN/m²","p.209"],
             ["","M_1act = (F_1act Z_1 x 1.0) Z_1/2",T.M1a,"kN.m/m","p.209"],
             ["Hidden beam 2","L_2 = b_2 + 2 d",T.L2,"m","p.208"],
             ["","Z_2 = (B_av - a_2)/2",T.Z2,"m","p.208"],
             ["","F_2act = P_2u.l./(B_av L_2)",T.F2a,"kN/m²","p.209"],
             ["","M_2act = (F_2act Z_2 x 1.0) Z_2/2",T.M2a,"kN.m/m","p.209"],
             ["Read back","C_1 = d / sqrt(M_bigger x 10^6/(F_cu x 1000))",C1back,"-","p.209"]],
       checks:[["Transverse depth",C1back,3.0,"C_1 >= 3.0 (a small C_1 means the depth is too shallow)","p.209","-","min"]]},
      {id:"shear",title:"Shear in the long direction",sub:"Critical section at d/2 from the column face where the shear is largest.",
       rows:[["Largest shear","Q_max at the column faces",sh.Qmax,"kN","p.210"],
             ["Critical shear","Q_cr = Q_max - w_u.l. (d/2)",sh.Qcr,"kN","p.210"],
             ["Actual stress","q_u = Q_cr x 10^3/(B_av d)",sh.q,"N/mm²","p.210"],
             ["Allowable shear stress","q_su = 0.16 sqrt(F_cu / 1.5)",qsu,"N/mm²","p.9"]].concat(shearMaxRows(sh.q,I.Fcu).rows),
       checks:[["Shear",sh.q,qsu,"q_u <= q_su","p.210"], shearMaxRows(sh.q,I.Fcu).check], hist:hist},
      {id:"punch",title:"Punching, both columns",sub:"The perimeter at the property-line column is cut by the boundary, so it is three-sided.",
       rows:[["Column 1 force","Q_p1 = P_1u.l. - F_act[(a_1+d)(b_1+d/2)]",pu.Qp1,"kN","p.211"],
             ["Column 1 area","A_p1 = [2(b_1+d/2) + (a_1+d)] d",pu.Ap1,"mm²","p.211"],
             ["Column 1 stress","q_pu1 = Q_p1 x 10^3/A_p1",pu.q1,"N/mm²","p.211"],
             ["Size factor","lambda_s = (1000/d)^0.25, max 1",lambdaS(d),"","p.4-28"],
             ["Column 1 allowable","least of the three terms, alpha = 3 (edge)",pu.a1,"N/mm²","p.10"],
             ["Column 2 force","Q_p2 = P_2u.l. - F_act[(a_2+d)(b_2+d)]",pu.Qp2,"kN","p.213"],
             ["Column 2 area","A_p2 = [2(a_2+d) + 2(b_2+d)] d",pu.Ap2,"mm²","p.213"],
             ["Column 2 stress","q_pu2 = Q_p2 x 10^3/A_p2",pu.q2,"N/mm²","p.213"],
             ["Column 2 allowable","least of the three terms, alpha = 4 (interior)",pu.a2,"N/mm²","p.10"]],
       checks:[["Punching col. 1",pu.q1,pu.a1,"q_pu1 <= q_pcu","p.213"],
               ["Punching col. 2",pu.q2,pu.a2,"q_pu2 <= q_pcu","p.213"]], hist2:hist2},
      {id:"steel",title:"Reinforcement",sub:"Longitudinal top and bottom, then the two hidden beams across the width.",
       rows:[["Top, sagging","A_s,top = M/(J F_y d), per metre = A_s/B_av",AsTop,"mm²/m","p.214"],
             ["Bottom, hogging","A_s,bott = M/(J F_y d), per metre = A_s/B_av",AsBott,"mm²/m","p.215"],
             ["Minimum","A_s,min = max(1.5 d, 565.5)",Asmin,"mm²/m","p.15"],
             ["Top bars",barsTop.n+" Ø"+barsTop.dia+" / m'",null,null,"app convention"],
             ["Bottom bars",barsBott.n+" Ø"+barsBott.dia+" / m'",null,null,"app convention"],
             ["Transverse 1","A_s1 = M_1act/(J F_y d)",AsT1,"mm²/m","p.216"],
             ["Transverse 2","A_s2 = M_2act/(J F_y d)",AsT2,"mm²/m","p.216"],
             ["Transverse bars",barsTr.n+" Ø"+barsTr.dia+" / m' each",null,null,"app convention"]]}
    ];
  }

  if(type==="strap"){
    const s={};
    const e = 0.1+0.2*I.S;
    const R1 = I.P1w*I.S/(I.S-e), R2 = I.P1w+I.P2w-R1;
    const R1UL=1.5*R1, R2UL=1.5*R2, P1UL=1.5*I.P1w, P2UL=1.5*I.P2w;
    const L1pc = up(2*(e+I.b1/2),0.10);
    const B1pc = up(R1/(I.qall*L1pc),0.10);
    const B1rc = B1pc-2*tpc, L1rc = L1pc;
    const dl = I.b2-I.a2;
    const B2s = (-dl+Math.sqrt(dl*dl+4*(R2/I.qall)))/2;
    const B2pc = up(B2s,0.10), L2pc = B2pc+dl;
    const B2rc = B2pc-2*tpc, L2rc = L2pc-2*tpc;
    const X = I.S-(L1pc-I.b1/2)-L2pc/2;
    const Xmin = Math.min(L1pc/2, L2pc/2);
    const w1 = R1UL/L1rc, w2 = R2UL/L2rc;
    const X0 = P1UL/w1;
    const Mneg = P1UL*(X0-I.b1/2) - w1*X0*X0/2;
    const Mpos = w2*Math.pow(L2rc/2,2)/2;
    const Mmax = Math.max(Mneg,Mpos);
    const b = I.bb;
    const d0 = I.C1b*Math.sqrt(Mmax*1e6/(I.Fcu*b));
    const tb = round50(d0+COVER), db = tb-COVER;
    const Qm1 = P1UL - w1*I.b1, Qm2 = R1UL-P1UL + w2*(L2rc/2-I.b2/2);
    const Qcr1 = Qm1 - w1*db/2000, Qcr2 = Qm2 - w2*db/2000;
    const Qcr = Math.max(Qcr1,Qcr2);
    const qU = Qcr*1e3/(b*db);
    const qcu = 0.24*Math.sqrt(I.Fcu/GAMMA_C), qumax = 0.70*Math.sqrt(I.Fcu/GAMMA_C);
    const C1revB = c1FromDepth(db, Mmax, b, I.Fcu), Jb = jFromC1(C1revB);
    REV.bc1 = C1revB; REV.bj = Jb;
    const C1revB2 = c1FromDepth(db, Mpos, b, I.Fcu), Jb2 = jFromC1(C1revB2); REV.b2c1 = C1revB2; REV.b2j = Jb2;
    const AsTop = Mneg*1e6/(Jb*I.Fy*db);
    const AsBott0 = Mpos*1e6/(Jb2*I.Fy*db);
    const muTerm = I.mu/100*b*db, thinT = 1.3*AsBott0, third = 0.15/100*b*db;
    const AsMinB = Math.max(Math.min(muTerm,thinT), third);
    const AsBott = Math.max(AsBott0, AsMinB);
    const barsTop = fixedBars(AsTop, 22, I.smax), barsBott = fixedBars(AsBott, 22, I.smax);
    const F1act = R1UL/(B1rc*L1rc);
    const Z1 = (B1rc - b/1000)/2;
    const M1 = F1act*Z1*L1rc*Z1/2;
    const d1req = I.C1*Math.sqrt(M1*1e6/(I.Fcu*L1rc*1000));
    const t1 = Math.max(I.t1, 300, Math.min(I.a1,I.b1)*1000), d1 = t1-COVER;
    const l1 = Z1-d1/2000, Qu1 = F1act*l1, qu1 = Qu1*1e3/(1000*d1);
    const C1rev1 = c1FromDepth(d1, M1, L1rc*1000, I.Fcu), J1 = jFromC1(C1rev1); REV.f1c1 = C1rev1; REV.f1j = J1;
    const As1 = M1*1e6/(J1*I.Fy*d1)/L1rc, Asmin1 = asMin(I.Fcu, d1, false);
    const bars1 = fixedBars(Math.max(As1,Asmin1), 12);
    const F2act = R2UL/(B2rc*L2rc);
    const Z2 = (B2rc - b/1000)/2;
    const M2 = F2act*Z2*L2rc*Z2/2;
    const d2req = I.C1*Math.sqrt(M2*1e6/(I.Fcu*L2rc*1000));
    const t2 = round50(Math.max(d2req+COVER, Math.min(I.a2,I.b2)*1000)), d2 = t2-COVER;
    const l2 = Z2-d2/2000, Qu2 = F2act*l2, qu2 = Qu2*1e3/(1000*d2);
    const C1rev2 = c1FromDepth(d2, M2, L2rc*1000, I.Fcu), J2 = jFromC1(C1rev2); REV.f2c1 = C1rev2; REV.f2j = J2;
    const As2 = M2*1e6/(J2*I.Fy*d2)/L2rc, Asmin2 = asMin(I.Fcu, d2, false);
    const bars2 = fixedBars(Math.max(As2,Asmin2), 16);
    const qsu = qsuOf(I.Fcu);

    Object.assign(s,{e,R1,R2,L1pc,B1pc,B1rc,L1rc,B2pc,L2pc,B2rc,L2rc,X,Xmin,w1,w2,X0,Mneg,Mpos,Mmax,
      b,tb,db,Qm1,Qm2,Qcr1,Qcr2,Qcr,qU,qcu,qumax,AsTop,AsBott0,muTerm,thinT,third,AsMinB,AsBott,
      bars:barsTop,barsBott,Fact:F1act,trc:tb,d:db,Asd:AsTop,Asmin:AsMinB,
      F1act,Z1,M1,d1req,t1,d1,l1,Qu1,qu1,As1,Asmin1,bars1,F2act,Z2,M2,d2req,t2,d2,l2,Qu2,qu2,As2,Asmin2,bars2,
      qpu:Math.max(qu1,qu2), qpcu:qsu, qu:qU,
      kpiSum:[["Beam b x t",convText(f(b,0)+" mm")+" x "+convText(f(tb,0)+" mm")],["d",convText(f(db,0)+" mm")],
              ["Top steel",barsTop.n+" Ø"+barsTop.dia],["Bottom steel",barsBott.n+" Ø"+barsBott.dia]],
      sumRows:[["Reactions R_1 / R_2",f(R1,1)+" / "+f(R2,1),"kN"],
               ["Footing F_1",f(L1rc,2)+" x "+f(B1rc,2),"m R.C."],
               ["Footing F_2",f(L2rc,2)+" x "+f(B2rc,2),"m R.C."],
               ["Clear distance X",f(X,3),"m"],
               ["Design moment M_max",f(Mmax,1),"kN.m"],
               ["Beam shear q_U / q_cu",f(qU,3)+" / "+f(qcu,3),"N/mm²"],
               ["Top steel A_s,top",f(AsTop,0),"mm²"],
               ["Bottom steel A_s,bott",f(AsBott,0),"mm²"],
               ["F_1 thickness / steel",convText(f(t1,0)+" mm")+", "+bars1.n+" Ø"+bars1.dia+" / m'",convText(f(Asmin1,0)+" mm²/m")+" min"],
               ["F_2 thickness / steel",convText(f(t2,0)+" mm")+", "+bars2.n+" Ø"+bars2.dia+" / m'",convText(f(As2,0)+" mm²/m")]],
      notes:["F_1 thickness is not produced by any printed rule: the notes compute d = 137.4 mm from the moment and then take d = 330 mm without saying why. The thickness is an input here, set to the notes' 400 mm.",
             "M_max(+ve) has no printed formula. The notes read 957.6 kN.m off the drawn B.M.D.; the closed form used here is w_2 (L_2r.c./2)²/2, which reproduces it.",
             "The notes' minimum-steel term (0.225 + sqrt(F_cu/F_y)) b d prints as 3128.1 mm², which the printed formula does not reproduce. The coefficient is an input here, set to 0.3125 % so the notes' own bars come out.",
             "The notes print q_u = 0.666 against q_su = 0.653 on F_2 and still write safe. This app shows the comparison and marks it unsafe."]});
    out.s = s;
    out.steps=[
      {id:"react",title:"Footing reactions",sub:"The beam line is eccentric by e from the property-line column, so the two reactions come from statics about that line.",
       rows:[["Eccentricity","e = 0.1 + 0.2 S",e,"m","p.172"],
             ["Reaction 1","R_1 = P_1w S/(S - e)",R1,"kN","p.172"],
             ["Reaction 2","R_2 = P_1w + P_2w - R_1",R2,"kN","p.174"]],
       kpi:[["R_1",f(R1,1),"kN"],["R_2",f(R2,1),"kN"],["e",f(e,2),"m"],["S",f(I.S,2),"m"]]},
      {id:"f1",title:"Footing F_1 plan",sub:"F_1 sits on the boundary, so its long side is fixed by the eccentricity and the area gives the width.",
       rows:[["P.C. length","L_1p.c. = 2(e + b_1/2)",L1pc,"m","p.175"],
             ["P.C. width","B_1p.c. = R_1/(q_all L_1p.c.), rounded up",B1pc,"m","p.175"],
             ["R.C. width","B_1r.c. = B_1p.c. - 2 t_p.c.",B1rc,"m","p.175"],
             ["R.C. length","L_1r.c. = L_1p.c.",L1rc,"m","p.175"]]},
      {id:"f2",title:"Footing F_2 plan",sub:"F_2 is eccentric to its column by (b - a)/2, so the two plan dimensions differ by that amount.",
       rows:[["Difference","L_2 - B_2 = b_2 - a_2",dl,"m","p.176"],
             ["P.C. width","B_2p.c. from A_p.c. = R_2/q_all = B_2 L_2, rounded up",B2pc,"m","p.176"],
             ["P.C. length","L_2p.c. = B_2p.c. + (b_2 - a_2)",L2pc,"m","p.176"],
             ["R.C. width","B_2r.c. = B_2p.c. - 2 t_p.c.",B2rc,"m","p.176"],
             ["R.C. length","L_2r.c. = L_2p.c. - 2 t_p.c.",L2rc,"m","p.176"]]},
      {id:"valid",title:"Validity check",sub:"The two footings must clear each other and be far enough apart for the strap beam to work.",
       rows:[["Clear distance","X = S - (L_1p.c. - b_1/2) - L_2p.c./2",X,"m","p.177"],
             ["Requirement","X >= the smaller of L_1/2 and L_2/2",Xmin,"m","p.177"]],
       checks:[["Strap beam",X,Xmin,"X >= min(L_1/2, L_2/2)","p.177","m","min"]]},
      {id:"mom",title:"Beam line loads and moments",sub:"Each footing hands its reaction to the beam as a uniform load over its own length.",
       rows:[["Load under F_1","w_1 = R_1u.l./L_1r.c.",w1,"kN/m","p.178"],
             ["Load under F_2","w_2 = R_2u.l./L_2r.c.",w2,"kN/m","p.178"],
             ["Zero shear","X_0 = P_1u.l./w_1",X0,"m","p.195"],
             ["M_max(-ve)","M_max(-ve) = P_1u.l.(X_0 - b_1/2) - w_1 X_0^2/2",Mneg,"kN.m","p.195"],
             ["M_max(+ve)","M_max(+ve) = w_2 (L_2r.c./2)^2/2",Mpos,"kN.m","p.195"],
             ["Design moment","M_max = the larger of the two",Mmax,"kN.m","p.195"]]},
      {id:"beam",title:"Beam section",sub:"Width chosen, depth from the larger moment.",
       rows:[["Width","b chosen (not equal to the column widths)",b,"mm","p.180"],
             ["Required depth","d = C_1 sqrt(M_max x 10^6/(F_cu b))",d0,"mm","p.180"],
             ["Beam depth","t = d + cover, cover = "+COVER+" mm, rounded up to 50 mm",tb,"mm","p.180"],
             ["Effective depth","d = t - 70",db,"mm","p.180"]]},
      {id:"shear",title:"Beam shear and stirrups",sub:"Critical section at d/2 from each column face; the larger of the two critical shears is compared with the concrete strength.",
       rows:[["Shear at C_1","Q = P_1u.l. - w_1 b_1",Qm1,"kN","p.196"],
             ["Critical, C_1 side","Q_cr = Q - w_1 (d/2)",Qcr1,"kN","p.196"],
             ["Shear at C_2","Q = R_1u.l. - P_1u.l. + w_2 (L_2r.c./2 - b_2/2)",Qm2,"kN","p.196"],
             ["Critical, C_2 side","Q_cr = Q - w_2 (d/2)",Qcr2,"kN","p.196"],
             ["Actual stress","q_U = Q_cr/(b d)  (larger of the two)",qU,"N/mm²","p.196"],
             ["Concrete strength","q_cu = 0.24 sqrt(F_cu/1.5)",qcu,"N/mm²","p.196"],
             ["Upper limit","q_umax = 0.70 sqrt(F_cu/1.5)",qumax,"N/mm²","p.196"],
             ["Stirrups","q_U < q_cu  ->  minimum stirrups 5 Ø10/m",null,null,"p.196"]],
       checks:[["Stirrups",qU,qcu,"q_U < q_cu  ->  minimum stirrups","p.196"]]},
      {id:"steel",title:"Beam longitudinal steel",sub:"Top at the property-line column, bottom at the interior column, each with the minimum-steel check.",
       rows:[["Top, section 1","A_s,top = M_max(-ve) x 10^6/(J F_y d)",AsTop,"mm²","p.197"],
             ["Top bars",barsTop.n+" Ø"+barsTop.dia,null,null,"p.197"],
             ["Minimum term 1","(0.225 + sqrt(F_cu/F_y)) b d, as printed by the notes",muTerm,"mm²","p.197"],
             ["Minimum term 2","1.3 A_s,req",thinT,"mm²","p.197"],
             ["Minimum term 3","(0.15/100) b d",third,"mm²","p.197"],
             ["Adopted minimum","the smaller of terms 1 and 2, but not below term 3",AsMinB,"mm²","p.197"],
             ["Bottom, section 2","A_s,bott = M_max(+ve) x 10^6/(J F_y d)",AsBott0,"mm²","p.197"],
             ["Bottom, after minimum","A_s,bott adopted",AsBott,"mm²","p.197"],
             ["Bottom bars",barsBott.n+" Ø"+barsBott.dia,null,null,"p.197"]]},
      {id:"foot1",title:"Footing F_1 as a strip",sub:"Cantilever across the width from the beam face; the strip is the full length of the footing.",
       rows:[["Soil pressure","F_1act = R_1u.l./(B_1r.c. L_1r.c.)",F1act,"kN/m²","p.198"],
             ["Projection","Z_1 = (B_1r.c. - b)/2",Z1,"m","p.198"],
             ["Moment","M_1 = (F_1act Z_1 L_1r.c.) Z_1/2",M1,"kN.m","p.198"],
             ["Depth required","d = C_1 sqrt(M_1 x 10^6/(F_cu L_1r.c.))",d1req,"mm","p.198"],
             ["Adopted thickness","t_1 entered by the designer, not below 300 mm nor the smaller column side",t1,"mm","p.198"],
             ["Effective depth","d_1 = t_1 - cover",d1,"mm","p.198"],
             ["Shear","q_u = F_1act (Z_1 - d/2) x 10^3/(1000 d)",qu1,"N/mm²","p.199"],
             ["Steel","A_s = M_1 x 10^6/(J F_y d), per metre",As1,"mm²/m","p.200"],
             ["Minimum",asMinText(I.Fcu,false),Asmin1,"mm²/m","p.15"],
             ["Bars",bars1.n+" Ø"+bars1.dia+" / m'",null,null,"p.200"]].concat(shearMaxRows(qu1,I.Fcu).rows),
       checks:[["Shear",qu1,qsu,"q_u <= q_su","p.199"], shearMaxRows(qu1,I.Fcu).check]},
      {id:"foot2",title:"Footing F_2 as a strip",sub:"Same calculation on the larger footing.",
       rows:[["Soil pressure","F_2act = R_2u.l./(B_2r.c. L_2r.c.)",F2act,"kN/m²","p.201"],
             ["Projection","Z_2 = (B_2r.c. - b)/2",Z2,"m","p.201"],
             ["Moment","M_2 = (F_2act Z_2 L_2r.c.) Z_2/2",M2,"kN.m","p.201"],
             ["Required depth","d = C_1 sqrt(M_2 x 10^6/(F_cu L_2r.c.))",d2req,"mm","p.201"],
             ["Adopted thickness","t_2 = d + cover, cover = "+COVER+" mm, rounded up to 50 mm",t2,"mm","p.201"],
             ["Effective depth","d_2 = t_2 - cover",d2,"mm","p.201"],
             ["Shear","q_u = F_2act (Z_2 - d/2) x 10^3/(1000 d)",qu2,"N/mm²","p.201"],
             ["Steel","A_s = M_2 x 10^6/(J F_y d), per metre",As2,"mm²/m","p.201"],
             ["Minimum",asMinText(I.Fcu,false),Asmin2,"mm²/m","p.15"],
             ["Bars",bars2.n+" Ø"+bars2.dia+" / m'",null,null,"p.201"]].concat(shearMaxRows(qu2,I.Fcu).rows),
       checks:[["Shear",qu2,qsu,"q_u <= q_su","p.201"], shearMaxRows(qu2,I.Fcu).check]}
    ];
  }

  return out;
}

// ---------- rendering ----------
const $ = s=>document.querySelector(s);
let state = {type:"strip", step:0, res:null, inputs:{}, sys:5};

function splitUnit(label){
  const m=/^(.*?)\s*\(([^()]+)\)\s*$/.exec(label);
  if(m && UNIT_DIM[m[2]]) return {text:m[1], unit:m[2], dim:UNIT_DIM[m[2]]};
  return {text:label, unit:null, dim:null};
}
function plain(v){ return Number(Number(v).toPrecision(10)).toString(); }
function inputEls(vals){
  const box=$("#fields"); box.innerHTML="";
  for(const fld of FIELDS[state.type]){
    const id="in_"+fld.k;
    const su=splitUnit(fld.label);
    const raw = (vals && vals[fld.k]!==undefined) ? vals[fld.k] : fld.v;
    const shown = su.dim ? plain(cv(raw,su.dim)) : raw;
    const label = su.unit ? su.text+" ("+unitLabel(su.unit)+")" : su.text;
    box.insertAdjacentHTML("beforeend",
      '<label for="'+id+'">'+H(label)+'</label><input id="'+id+'" data-k="'+fld.k+'"'+(su.dim?' data-dim="'+su.dim+'"':'')+' type="number" step="any" value="'+shown+'">');
  }
  const barDias=[12,16,18,20,22,25].map(d=>'<option value="'+d+'">'+f2(d*U.barScale, U.metric?0:2)+'</option>').join("");
  box.insertAdjacentHTML("beforeend",
    '<label for="in_dia">'+(state.type==="cr"||state.type==="ct"?"Longitudinal bar diameter":"Bar diameter")+' (12,16,18,20,22,25 '+U.barU+')</label><select id="in_dia" data-k="dia"><option value="auto">auto (smallest that fits 5-10 bars/'+(U.metric?"m":"ft")+')</option>'+barDias+'</select>');
  const ov=(vals&&vals.BpcOv!==undefined)?plain(cv(vals.BpcOv,"len_m")):"";
  const ov2=(vals&&vals.LpcOv!==undefined)?plain(cv(vals.LpcOv,"len_m")):"";
  box.insertAdjacentHTML("beforeend",
    '<div class="grid2"><div><label for="in_BpcOv">'+H("B_p.c.")+' override ('+U.lenU+')</label><input id="in_BpcOv" data-k="BpcOv" data-dim="len_m" type="number" step="any" placeholder="computed" value="'+ov+'"></div>'+
    '<div><label for="in_LpcOv">'+H("L_p.c.")+' override ('+U.lenU+')</label><input id="in_LpcOv" data-k="LpcOv" data-dim="len_m" type="number" step="any" placeholder="computed" value="'+ov2+'"></div></div>');
  if(vals && vals.dia!==undefined){ const dsel=$("#in_dia"); if(dsel) dsel.value=String(vals.dia); }
}

function readInputs(){
  const o={};
  document.querySelectorAll("#fields input, #fields select").forEach(el=>{
    if(el.value!=="" && el.value!=="auto"){
      const v=parseFloat(el.value);
      o[el.dataset.k]= el.dataset.dim ? ci(v,el.dataset.dim) : v;
    }
  });
  return o;
}

function summaryHTML(res){
  const s=res.s, t=state.type, isStrip=t==="strip";
  if(s.sumRows){
    return '<div class="card"><h3>Summary</h3><div class="sub">'+TYPES[t].name+'</div>'+
      '<div class="kpi">'+s.kpiSum.map(k=>'<div><b>'+convText(k[1])+'</b><small>'+H(k[0])+'</small></div>').join("")+'</div>'+
      '<table><tbody>'+s.sumRows.map(r=>'<tr><td>'+H(r[0])+'</td><td class="num">'+cnum(r[1],r[2])+'</td><td>'+H(cunit(r[2]))+'</td></tr>').join("")+'</tbody></table>'+
      '<div class="foot"><button id="prev">Back</button><button class="primary" id="next">Shop drawing</button></div></div>';
  }
  const I0 = state.inputs || {};
  const Lp = s.Lpc||s.Bpc, Bp = s.Bpc, Lr = s.Lrc||s.Brc, Br = s.Brc;
  const X0=40, Y0=40, W=340, HH=220, sx=W/Lp, sy=HH/Bp;
  const rx = X0+(Lp-Lr)/2*sx, ry = Y0+(Bp-Br)/2*sy, rw = Lr*sx, rh = Br*sy;
  const colw = Math.min((I0.b||0.5)*sx, rw), colh = Math.min((I0.a||0.5)*sy, rh);
  const cxc = X0 + (Lp/2 + (s.ex||0))*sx, cyc = Y0 + (Bp/2 + (s.ey||0))*sy;
  const plan=convText('<svg viewBox="0 0 420 300" width="420">'+
    '<rect x="'+X0+'" y="'+Y0+'" width="'+W+'" height="'+HH+'" fill="#eef2f7" stroke="#9aa7b6"/>'+
    '<rect x="'+rx.toFixed(1)+'" y="'+ry.toFixed(1)+'" width="'+rw.toFixed(1)+'" height="'+rh.toFixed(1)+'" fill="#dce7f5" stroke="#0b5cad"/>'+
    '<rect x="'+(cxc-colw/2).toFixed(1)+'" y="'+(cyc-colh/2).toFixed(1)+'" width="'+colw.toFixed(1)+'" height="'+colh.toFixed(1)+'" fill="#9fb3c8" stroke="#0e1b2a"/>'+
    '<text x="52" y="34" font-size="11" fill="#5b6472">P.C. outline</text>'+
    '<text x="'+(rx+4).toFixed(1)+'" y="'+(ry-6).toFixed(1)+'" font-size="11" fill="#0b5cad">R.C. footing</text>'+
    '<text x="'+(cxc-colw/2).toFixed(1)+'" y="'+(cyc-colh/2-5).toFixed(1)+'" font-size="10" fill="#0e1b2a">column</text>'+
    (s.ex?'<text x="'+(cxc+colw/2+4).toFixed(1)+'" y="'+(cyc+3).toFixed(1)+'" font-size="10" fill="#b3261e">e x '+f(s.ex,2)+' m</text>':'')+
    (s.ey?'<text x="'+(cxc+3).toFixed(1)+'" y="'+(cyc+colh/2+13).toFixed(1)+'" font-size="10" fill="#b3261e">e y '+f(s.ey,2)+' m</text>':'')+
    '<text x="60" y="285" font-size="11" fill="#12161c">B p.c. = '+f(s.Bpc,2)+' m  ·  B r.c. = '+f(s.Brc,2)+' m'+(s.Lrc?'  ·  L r.c. = '+f(s.Lrc,2)+' m':'')+'</text>'+
    '</svg>');
  const q = (s.qu!==undefined? s.qu : s.sh.q);
  return '<div class="card"><h3>Summary</h3><div class="sub">'+TYPES[t].name+'</div>'+
    '<div class="kpi">'+
      '<div><b>'+convText(f(s.Brc,2)+' m')+'</b><small>'+H("B_r.c.")+'</small></div>'+
      '<div><b>'+convText(f(s.trc,0)+' mm')+'</b><small>'+H("t_r.c.")+'</small></div>'+
      '<div><b>'+convText(f(s.d,0)+' mm')+'</b><small>effective depth d</small></div>'+
      '<div><b>'+s.bars.n+' Ø'+s.bars.dia+(s.barsII?' / '+s.barsII.n+' Ø'+s.barsII.dia:'')+'</b><small>'+(s.barsII?'steel dir. I / dir. II':'main steel')+'</small></div>'+
    '</div>'+ plan +
    '<table><tbody>'+
      '<tr><td>'+H("Ultimate load P_u.l.")+'</td><td class="num">'+cnum(f(res.PUL,1),isStrip?"kN/m":"kN")+'</td><td>'+H(isStrip?U.lineU:cunit("kN"))+'</td></tr>'+
      '<tr><td>'+H("Contact pressure F_act")+'</td><td class="num">'+cnum(f(s.Fact,1),"kN/m²")+'</td><td>'+H(cunit("kN/m²"))+'</td></tr>'+
      '<tr><td>'+H("Shear q_u / q_su")+'</td><td class="num">'+f2(cv(q,"stress"),3)+' / '+f2(cv(res.qsu,"stress"),3)+'</td><td>'+H(U.stressU)+'</td></tr>'+
      (s.qpu!==undefined?'<tr><td>'+H("Punching q_pu / q_pcu")+'</td><td class="num">'+f2(cv(s.qpu,"stress"),3)+' / '+f2(cv(s.qpcu,"stress"),3)+'</td><td>'+H(U.stressU)+'</td></tr>':'')+
      '<tr><td>Steel required</td><td class="num">'+cnum(f(s.Asd,0),"mm²/m")+'</td><td>'+H(U.steelU)+'</td></tr>'+
      '<tr><td>Bar arrangement</td><td class="num">'+s.bars.n+' Ø'+s.bars.dia+(s.barsII?' / '+s.barsII.n+' Ø'+s.barsII.dia:'')+'</td><td>per '+H(U.metric?"metre":"foot")+'</td></tr>'+
      '<tr><td>'+H("Minimum steel A_s,min")+'</td><td class="num">'+cnum(f(s.Asmin,0),"mm²/m")+'</td><td>'+H(U.steelU)+'</td></tr>'+
    '</tbody></table>'+
    '<div class="foot"><button id="prev">Back</button><button class="primary" id="next">Shop drawing</button></div></div>';
}

// ---------------------------------------------------------------------------
// Shop drawing: the designed element with its reinforcement, the three
// projections, the bar schedule and the concrete / steel quantities.
// Bar lengths are taken as straight bars ending at the cover (no hooks, no
// laps); weight uses the standard 0.006165 kg per metre per mm2 of bar area.
// ---------------------------------------------------------------------------
const UNIT_W = 0.006165;
const barKg = (dia, len_m) => UNIT_W*dia*dia*len_m;

/* ===================== shop drawing ===================== */
const SC = {body:"#e9f1f9", edge:"#1f4e79", top:"#c0392b", bot:"#1f6fb2", stir:"#7b4fa8", txt:"#20303f", dim:"#6b7c8d"};

function svgWrap(w,h,body){
  return '<svg viewBox="0 0 '+w+' '+h+'" width="100%" height="'+h+'" preserveAspectRatio="xMidYMid meet" style="background:#fff;border:1px solid #e3e8ee;border-radius:6px;display:block">'+body+'</svg>';
}
function sTxt(x,y,s,size,anchor,col){
  return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" font-size="'+(size||10)+'" fill="'+(col||SC.txt)+'" text-anchor="'+(anchor||"middle")+'" font-family="Inter,system-ui,sans-serif">'+H(s)+'</text>';
}
function sLine(x1,y1,x2,y2,col,w,dash){
  return '<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="'+col+'" stroke-width="'+(w||1)+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+' stroke-linecap="round"/>';
}
function sRect(x,y,w,h,fill,stroke,sw,dash){
  return '<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+Math.max(w,0).toFixed(1)+'" height="'+Math.max(h,0).toFixed(1)+'" fill="'+(fill||"none")+'" stroke="'+(stroke||SC.edge)+'" stroke-width="'+(sw||1.2)+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
}
function sPoly(pts,fill,stroke,sw){
  return '<polygon points="'+pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')+'" fill="'+(fill||"none")+'" stroke="'+(stroke||SC.edge)+'" stroke-width="'+(sw||1.1)+'" stroke-linejoin="round"/>';
}
function sCirc(x,y,r,fill){ return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r+'" fill="'+fill+'"/>'; }
function colOf(st){ return st.kind==="stirrup" ? SC.stir : (st.layer==="top" ? SC.top : SC.bot); }
function dashOf(st){ return st.layer==="top" ? "5 3" : null; }
function spread(n,dim){ const c=COVER; if(n<=1) return [dim/2]; const d=(dim-2*c)/(n-1), a=[]; for(let i=0;i<n;i++) a.push(c+i*d); return a; }
function thin(a,n){ return a.length<=n ? a : a.filter((_,i)=>i%Math.ceil(a.length/n)===0); }
function barDia(d){ const v=d*U.barScale; return U.metric ? String(Math.round(v)) : v.toFixed(2); }
function spaceTxt(v){ return barDia(v)+" "+U.barU; }
function diaTxt(d){ return "Ø"+barDia(d); }
function ratioTxt(kg,vol){ const r=(vol>0)?kg/vol:NaN; return f2(r, Math.abs(r)<10?1:0); }
function lenTxt(v){
  const d=cv(v,"len_mm"); if(!isFinite(d)) return "";
  const a=Math.abs(d);
  let t=d.toFixed(a>=100?1:a>=10?2:3);
  if(t.indexOf(".")>=0) t=t.replace(/0+$/,"").replace(/\.$/,"");
  return t;
}
function dims2(a,b){ return lenTxt(a)+" × "+lenTxt(b)+" "+U.lenU; }

/* the designed element, its bar sets, and nothing else */
function shopModel(type,s,I){
  const P=[], cov=COVER, perM=(n,dim)=>Math.max(1,Math.round(n*dim/1000));
  const tpc=(I&&I.tpc?I.tpc*10:300);          // plain concrete, cm -> mm
  let mn=0;
  const mk=(name,kind,W,L,t)=>{const p={name,kind,W,L,t,sets:[],cols:[]};P.push(p);return p;};
  const mm=(v,d)=>Math.max(d,Math.round((v||0)*1000));
  const col=(p,a,b,x,y,wall)=>{p.cols.push({a:mm(a,200),b:mm(b,200),x:x||0,y:y||0,wall:!!wall});};
  const add=(p,dir,dia,count,length,label,layer,kind)=>{
    const st={mark:"B"+(++mn),dir,dia,count:Math.max(1,Math.round(count)),length:Math.max(length,0),
      label,layer:layer||"bottom",kind:kind||"bar"};
    p.sets.push(st); return st;
  };
  if(type==="strip"){
    const p=mk("Strip footing, 1 m slice","footing",s.Brc*1000,1000,s.trc);
    add(p,"x",s.bars.dia,s.bars.n,p.W-2*cov,"across the width");
    add(p,"y",s.barsSec.dia,perM(s.barsSec.n,p.W),p.L-2*cov,"along the strip");
    col(p,(I&&I.bw)||0.25,1,0,0,true);
  } else if(type==="square"||type==="rect"){
    const p=mk("R.C. footing","footing",s.Brc*1000,s.Lrc*1000,s.trc);
    add(p,"y",s.bars.dia,perM(s.bars.n,p.W),p.L-2*cov,"direction I");
    add(p,"x",s.bars.dia,perM(s.bars.n,p.L),p.W-2*cov,"direction II");
    col(p,I&&I.a,I&&I.b,0,0);
  } else if(type==="pm"||type==="tm"){
    const p=mk("R.C. footing","footing",s.Brc*1000,s.Lrc*1000,s.trc);
    add(p,"y",s.bars.dia,perM(s.bars.n,p.W),p.L-2*cov,"direction I");
    add(p,"x",s.barsII.dia,perM(s.barsII.n,p.L),p.W-2*cov,"direction II");
    col(p,I&&I.a,I&&I.b,0,0);
  } else if(type==="cr"||type==="ct"){
    const W=(type==="ct"?(s.B1rc+s.B2rc)/2:s.Bav)*1000, L=s.Lrc*1000;
    const p=mk(type==="ct"?"R.C. footing, trapezoidal, at its average width":"R.C. footing","footing",W,L,s.trc);
    add(p,"y",s.bars.dia,perM(s.bars.n,p.W),L-2*cov,"top, along","top");
    add(p,"y",s.barsBott.dia,perM(s.barsBott.n,p.W),L-2*cov,"bottom, along");
    add(p,"x",s.barsTr.dia,perM(s.barsTr.n,L),W-2*cov,"transverse, top","top");
    const Lm=p.L, x1=(type==="ct"?((I&&I.D)||0):((I&&I.b1)||0)/2), x2=x1+((I&&I.S)||0);
    col(p,I&&I.a1,I&&I.b1,0,x1*1000-Lm/2); col(p,I&&I.a2,I&&I.b2,0,x2*1000-Lm/2);
  } else if(type==="strap"){
    const bl=(s.L1rc/2+s.X+s.L2rc/2)*1000, bw=s.b, tb=s.tb;
    const pb=mk("Strap beam","beam",bw,bl,tb);
    add(pb,"y",s.bars.dia,s.bars.n,bl-2*cov,"top, along the beam","top");
    add(pb,"y",s.barsBott.dia,s.barsBott.n,bl-2*cov,"bottom, along the beam");
    const ns=Math.max(2,Math.round(bl/200)+1), per=2*((bw-2*cov)+(tb-2*cov));
    const sts=add(pb,"s",10,ns,2*per,"stirrups @ "+spaceTxt(200)+", 4 legs","","stirrup");
    sts.legs=4;
    const f1=mk("Footing F_1","footing",s.B1rc*1000,s.L1rc*1000,s.t1);
    add(f1,"y",s.bars1.dia,perM(s.bars1.n,f1.W),f1.L-2*cov,"direction I");
    add(f1,"x",s.bars1.dia,perM(s.bars1.n,f1.L),f1.W-2*cov,"direction II");
    col(f1,I&&I.a1,I&&I.b1,0,0);
    const f2=mk("Footing F_2","footing",s.B2rc*1000,s.L2rc*1000,s.t2);
    add(f2,"y",s.bars2.dia,perM(s.bars2.n,f2.W),f2.L-2*cov,"direction I");
    add(f2,"x",s.bars2.dia,perM(s.bars2.n,f2.L),f2.W-2*cov,"direction II");
    col(f2,I&&I.a2,I&&I.b2,0,0);
  }
  // Every footing detail on the code sheet carries a top mat in both directions
  // and sits on a plain-concrete layer of its own size and thickness.
  for(const p of P){
    if(p.kind!=="footing") continue;
    add(p,"y",12,perM(5,p.W),p.L-2*cov,"top, direction I","top");
    add(p,"x",12,perM(5,p.L),p.W-2*cov,"top, direction II","top");
    p.lean={W:p.W+2*tpc, L:p.L+2*tpc, t:tpc};
  }
  let mkN=0; for(const p of P) for(const st of p.sets) st.mark="B"+(++mkN);
  return {parts:P};
}

function shopSchedule(model){
  const rows=[];
  for(const p of model.parts) for(const st of p.sets){
    const total=st.count*st.length/1000;
    rows.push({mark:st.mark,part:p.name,label:st.label,dia:st.dia,count:st.count,
      length:st.length,total,totalM:total,kg:barKg(st.dia,total),
      kind:st.kind||"bar",pW:p.W,pT:p.t});
  }
  return rows;
}

function dLegend(p,x,y){
  let o="";
  p.sets.forEach((st,i)=>{
    const yy=y+i*13;
    o+=sLine(x,yy-3,x+13,yy-3,colOf(st),1.7,dashOf(st));
    o+=sTxt(x+17,yy,st.mark+"  "+diaTxt(st.dia)+" · "+(st.kind==="stirrup"?st.count+" @ "+spaceTxt(200):st.count+" off"),9.5,"start",SC.txt);
  });
  return o;
}

/* Column kit drawn from the code sheet: the central patch under the column
   footprint, the column dowels running down to the bottom mat, and the column
   ties at the top of the footing. The sheet's own diameters and counts are
   illustrative, so these are schematic: no bar mark, not in the schedule and
   not in the quantities. */
function dPatchBox(p,c,sc){
  const d=Math.max(p.t-COVER,100);
  const pw=Math.min(c.a+2*d,p.W-2*COVER)*sc, pl=Math.min(c.b+2*d,p.L-2*COVER)*sc;
  return {pw,pl};
}
function dColPlan(p,x0,y0,bw,bh,sc){
  let o="";
  for(const c of (p.cols||[])){
    const cx=x0+bw/2+c.x*sc, cy=y0+bh/2+c.y*sc;
    const box=dPatchBox(p,c,sc);
    const ex1=x0+COVER*sc, ex2=x0+bw-COVER*sc, ey1=y0+COVER*sc, ey2=y0+bh-COVER*sc;
    const px1=Math.max(cx-box.pw/2,ex1), px2=Math.min(cx+box.pw/2,ex2);
    const py1=Math.max(cy-box.pl/2,ey1), py2=Math.min(cy+box.pl/2,ey2);
    const pw=Math.max(px2-px1,2), pl=Math.max(py2-py1,2);
    o+=sRect(px1,py1,pw,pl,"none","#44566b",1.0,"4 2");
    if(!c.wall){
      for(let k=1;k<=4;k++){
        const yy=py1+pl*k/5; o+=sLine(px1,yy,px1+pw,yy,"#44566b",0.7,"4 2");
        const xx=px1+pw*k/5; o+=sLine(xx,py1,xx,py1+pl,"#44566b",0.7,"4 2");
      }
    }
    const aw=Math.min(c.a,p.W-2*COVER)*sc, bl=Math.min(c.b,p.L-2*COVER)*sc;
    if(c.wall){
      const n=Math.max(2,Math.round(p.L/200));
      for(let k=0;k<=n;k++){ const yy=y0+bh*k/n; o+=sRect(cx-2.5,yy-2.5,5,5,SC.edge,SC.edge,0.6); }
      o+=sRect(cx-aw/2,y0,aw,bh,"none",SC.edge,0.9,"2 2");
    } else {
      o+=sRect(cx-aw/2,cy-bl/2,aw,bl,"none",SC.edge,0.9,"2 2");
      for(const sx of [-1,1]) for(const sy of [-1,1])
        o+=sRect(cx+sx*(aw/2-4)-2.5,cy+sy*(bl/2-4)-2.5,5,5,SC.edge,SC.edge,0.6);
      o+=sRect(cx-aw/2-3,cy-bl/2-3,aw+6,bl+6,"none",SC.stir,0.7,"1 2");
    }
  }
  return o;
}
function dColSec(p,x0,y0,bw,bh,sc,axis){
  let o=""; const stub=300;
  for(const c of (p.cols||[])){
    const hor = axis==="L" ? c.b : c.a;
    const cx  = axis==="L" ? x0+bw/2+c.y*sc : x0+bw/2+c.x*sc;
    const w=Math.min(hor,p.L-2*COVER)*sc;
    o+=sRect(cx-w/2,y0-stub*sc,w,stub*sc,"#f7f4ec",SC.edge,0.9,"3 2");
    for(const sg of [-1,1]){
      const dx=cx+sg*(w/2-Math.min(COVER*sc,w/4));
      o+=sLine(dx,y0-stub*sc,dx,y0+bh-COVER*sc,SC.edge,1.4);
    }
    if(!c.wall){
      for(let k=1;k<=3;k++){ const ty=y0-stub*sc*(k/4); o+=sLine(cx-w/2,ty,cx+w/2,ty,SC.stir,0.9,"2 2"); }
    }
  }
  return o;
}
function dCoverDim(x0,yb,sc){
  const dy=yb+9;
  let o=sLine(x0,dy,x0+COVER*sc,dy,SC.dim,0.8);
  o+=sLine(x0,dy-3,x0,dy+3,SC.dim,0.8)+sLine(x0+COVER*sc,dy-3,x0+COVER*sc,dy+3,SC.dim,0.8);
  o+=sTxt(x0+COVER*sc+4,dy+3,"cover "+lenTxt(COVER)+" "+U.lenU,8,"start",SC.dim);
  return o;
}

/* horizontal projection */
function dPlan(p,W,H){
  const pad=18, leg=p.sets.length*13+6, w=W-2*pad, h=H-2*pad-leg;
  const lw0=p.lean?p.lean.W:p.W, lh0=p.lean?p.lean.L:p.L;
  const sc=Math.min(w/lw0,h/lh0);
  const lw=lw0*sc, lh=lh0*sc, lx=(W-lw)/2, ly=pad+(h-lh)/2;
  const bw=p.W*sc, bh=p.L*sc, x0=lx+(lw-bw)/2, y0=ly+(lh-bh)/2;
  let o=p.lean ? sRect(lx,ly,lw,lh,"#efe9dc",SC.edge,1.1,"4 3") : "";
  o+=sRect(x0,y0,bw,bh,SC.body,SC.edge,1.3);
  for(const st of p.sets){
    if(st.kind==="stirrup") continue;
    const c=colOf(st), d=dashOf(st);
    for(const q of spread(st.count, st.dir==="x"?p.L:p.W)){
      if(st.dir==="x"){ const y=y0+q*sc; o+=sLine(x0+COVER*sc,y,x0+bw-COVER*sc,y,c,1,d); }
      else { const x=x0+q*sc; o+=sLine(x,y0+COVER*sc,x,y0+bh-COVER*sc,c,1,d); }
    }
  }
  o+=dColPlan(p,x0,y0,bw,bh,sc);
  return svgWrap(W,H,o+dLegend(p,pad,H-leg+2));
}

/* side view: length across, thickness up */
function dSide(p,W,H){
  const pad=18, w=W-2*pad, h=H-2*pad-14;
  const stub=(p.cols&&p.cols.length)?300:0;
  const lt=p.lean?p.lean.t:0, totH=p.t+lt+stub;
  const sc=Math.min(w/(p.lean?p.lean.L:p.L), h/totH);
  const bw=p.L*sc, bh=p.t*sc, x0=(W-bw)/2, y0=pad+(h-totH*sc)/2+stub*sc;
  let o="";
  if(p.lean){ const lw=p.lean.L*sc; o+=sRect((W-lw)/2,y0+bh,lw,lt*sc,"#efe9dc",SC.edge,1.1,"4 3"); }
  o+=sRect(x0,y0,bw,bh,SC.body,SC.edge,1.3);
  o+=dColSec(p,x0,y0,bw,bh,sc,"L");
  o+=dCoverDim(x0,y0+bh+lt*sc,sc);
  for(const st of p.sets){
    if(st.kind==="stirrup"){
      for(const q of spread(st.count,p.L)) o+=sLine(x0+q*sc,y0+COVER*sc,x0+q*sc,y0+bh-COVER*sc,SC.stir,0.7);
      continue;
    }
    const c=colOf(st), d=dashOf(st);
    const y=st.layer==="top" ? y0+COVER*sc : y0+bh-COVER*sc;
    if(st.dir==="y") o+=sLine(x0+COVER*sc,y,x0+bw-COVER*sc,y,c,1.7,d);
    else for(const q of thin(spread(st.count,p.L),24)) o+=sCirc(x0+q*sc,y,2.2,c);
  }
  return svgWrap(W,H,o);
}

/* end view: width across, thickness up */
function dEnd(p,W,H){
  const pad=18, w=W-2*pad, h=H-2*pad-14;
  const stub=(p.cols&&p.cols.length)?300:0;
  const lt=p.lean?p.lean.t:0, totH=p.t+lt+stub;
  const sc=Math.min(w/(p.lean?p.lean.W:p.W), h/totH);
  const bw=p.W*sc, bh=p.t*sc, x0=(W-bw)/2, y0=pad+(h-totH*sc)/2+stub*sc;
  let o="";
  if(p.lean){ const lw=p.lean.W*sc; o+=sRect((W-lw)/2,y0+bh,lw,lt*sc,"#efe9dc",SC.edge,1.1,"4 3"); }
  o+=sRect(x0,y0,bw,bh,SC.body,SC.edge,1.3);
  o+=dColSec(p,x0,y0,bw,bh,sc,"W");
  o+=dCoverDim(x0,y0+bh+lt*sc,sc);
  for(const st of p.sets){
    if(st.kind==="stirrup"){
      o+=sRect(x0+COVER*sc,y0+COVER*sc,bw-2*COVER*sc,bh-2*COVER*sc,"none",SC.stir,1);
      if((st.legs||2)>=4){
        const clr=p.W-2*COVER;
        for(const f of [1/3,2/3]){ const xx=x0+(COVER+clr*f)*sc; o+=sLine(xx,y0+COVER*sc,xx,y0+bh-COVER*sc,SC.stir,1); }
      }
      continue;
    }
    const c=colOf(st), d=dashOf(st);
    const y=st.layer==="top" ? y0+COVER*sc : y0+bh-COVER*sc;
    if(st.dir==="x") o+=sLine(x0+COVER*sc,y,x0+bw-COVER*sc,y,c,1.7,d);
    else for(const q of thin(spread(st.count,p.W),20)) o+=sCirc(x0+q*sc,y,2.2,c);
  }
  return svgWrap(W,H,o);
}

/* 3D: the element as a solid, its bars on their layers */
function d3D(p,W,H){
  const ax=Math.cos(Math.PI/6), ay=0.5, pad=16;
  const pr=(x,y,z)=>[(x-y)*ax,(x+y)*ay-z];
  const xs=[],ys=[];
  const dxL=p.lean?(p.lean.W-p.W)/2:0, dyL=p.lean?(p.lean.L-p.L)/2:0, zL=p.lean?-p.lean.t:0;
  const zT=(p.cols&&p.cols.length)?p.t+300:p.t;
  for(const x of [-dxL,p.W+dxL]) for(const y of [-dyL,p.L+dyL]) for(const z of [zL,zT]){const q=pr(x,y,z); xs.push(q[0]); ys.push(q[1]);}
  const minx=Math.min.apply(null,xs),maxx=Math.max.apply(null,xs),miny=Math.min.apply(null,ys),maxy=Math.max.apply(null,ys);
  const sc=Math.min((W-2*pad)/Math.max(maxx-minx,1),(H-2*pad)/Math.max(maxy-miny,1));
  const ox=(W-(maxx-minx)*sc)/2-minx*sc, oy=(H-(maxy-miny)*sc)/2-miny*sc;
  const V=(x,y,z)=>{const q=pr(x,y,z); return [ox+q[0]*sc,oy+q[1]*sc];};
  const face=(pts,fill,op)=>'<polygon points="'+pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')+'" fill="'+fill+'" fill-opacity="'+op+'" stroke="none"/>';
  let o="";
  o+=face([V(0,0,p.t),V(p.W,0,p.t),V(p.W,p.L,p.t),V(0,p.L,p.t)],"#cfe0f2",0.18);
  o+=face([V(0,0,0),V(p.W,0,0),V(p.W,0,p.t),V(0,0,p.t)],"#a9c4e0",0.22);
  o+=face([V(p.W,0,0),V(p.W,p.L,0),V(p.W,p.L,p.t),V(p.W,0,p.t)],"#bcd2ea",0.20);
  const cov=COVER;
  for(const st of p.sets){
    const c=colOf(st);
    if(st.kind==="stirrup"){
      const clr=p.W-2*cov, x1=cov+clr/3, x2=cov+2*clr/3;
      for(const q of thin(spread(st.count,p.L),18)){
        o+=sPoly([V(cov,q,cov),V(p.W-cov,q,cov),V(p.W-cov,q,p.t-cov),V(cov,q,p.t-cov)],"none",SC.stir,0.9);
        if((st.legs||2)>=4) o+=sPoly([V(x1,q,cov),V(x2,q,cov),V(x2,q,p.t-cov),V(x1,q,p.t-cov)],"none",SC.stir,0.8);
      }
      continue;
    }
    const z=st.layer==="top" ? p.t-cov : cov;
    if(st.dir==="y"){
      for(const q of thin(spread(st.count,p.W),16)){ const a=V(q,cov,z), b=V(q,p.L-cov,z); o+=sLine(a[0],a[1],b[0],b[1],c,1.6); }
    } else {
      for(const q of thin(spread(st.count,p.L),16)){ const a=V(cov,q,z), b=V(p.W-cov,q,z); o+=sLine(a[0],a[1],b[0],b[1],c,1.6); }
    }
  }
  if(p.lean){
    const dx=(p.lean.W-p.W)/2, dy=(p.lean.L-p.L)/2, lz=-p.lean.t;
    o+=face([V(-dx,-dy,lz),V(p.W+dx,-dy,lz),V(p.W+dx,p.L+dy,lz),V(-dx,p.L+dy,lz)],"#efe9dc",0.55);
    o+=face([V(-dx,-dy,lz),V(p.W+dx,-dy,lz),V(p.W+dx,-dy,0),V(-dx,-dy,0)],"#e6dfd0",0.75);
    o+=face([V(p.W+dx,-dy,lz),V(p.W+dx,p.L+dy,lz),V(p.W+dx,p.L+dy,0),V(p.W+dx,-dy,0)],"#ded7c8",0.75);
  }
  for(const c of (p.cols||[])){
    const cx=p.W/2+c.x, cy=p.L/2+c.y, z0=p.t, z1=p.t+300;
    const x1=Math.max(cx-c.a/2,0), x2=Math.min(cx+c.a/2,p.W), y1=Math.max(cy-c.b/2,0), y2=Math.min(cy+c.b/2,p.L);
    o+=face([V(x1,y1,z1),V(x2,y1,z1),V(x2,y2,z1),V(x1,y2,z1)],"#cfe0f2",0.30);
    o+=face([V(x1,y1,z0),V(x2,y1,z0),V(x2,y1,z1),V(x1,y1,z1)],"#a9c4e0",0.30);
    o+=face([V(x2,y1,z0),V(x2,y2,z0),V(x2,y2,z1),V(x2,y1,z1)],"#bcd2ea",0.28);
    for(const q of [[x1,y1],[x2,y1],[x2,y2],[x1,y2]]){const a=V(q[0],q[1],z1), b=V(q[0],q[1],z0); o+=sLine(a[0],a[1],b[0],b[1],SC.edge,1);}
  }
  const E=(a,b)=>o+=sLine(a[0],a[1],b[0],b[1],SC.edge,1.2);
  for(const z of [0,p.t]){
    E(V(0,0,z),V(p.W,0,z)); E(V(p.W,0,z),V(p.W,p.L,z)); E(V(p.W,p.L,z),V(0,p.L,z)); E(V(0,p.L,z),V(0,0,z));
  }
  for(const x of [0,p.W]) for(const y of [0,p.L]) E(V(x,y,0),V(x,y,p.t));
  return svgWrap(W,H,o);
}

/* one straight bar with its length */
function dLoop(r){
  const W=320,H=80, x0=104, maxW=176, maxH=40;
  const sc=Math.min(maxW/r.pW,maxH/r.pT);
  const w=Math.max(r.pW*sc,26), h=Math.max(r.pT*sc,18);
  const yy=(H-h)/2;
  let o=sRect(x0+(maxW-w)/2,yy,w,h,"none",SC.stir,1.8);
  o+=sTxt(4,16,r.mark+" · "+r.count+" stirrups, 4 legs",10,"start",SC.txt);
  o+=sTxt(4,32,"2 loops",9.5,"start",SC.dim);
  o+=sTxt(W-6,yy+h/2+3,"P = "+lenTxt(r.length)+" "+U.lenU,9.5,"end",SC.dim);
  return svgWrap(W,H,o);
}
function dBar(r){
  if(r.kind==="stirrup") return dLoop(r);
  const W=320,H=76,x0=44,x1=276,y=50;
  let o=sLine(x0,y,x1,y,SC.bot,2.2);
  o+=sLine(x0,y-7,x0,y+7,SC.edge,1.2)+sLine(x1,y-7,x1,y+7,SC.edge,1.2);
  o+=sLine(x0,y-20,x1,y-20,SC.dim,0.8)+sLine(x0,y-23,x0,y-17,SC.dim,0.8)+sLine(x1,y-23,x1,y-17,SC.dim,0.8);
  o+=sTxt((x0+x1)/2,y-24,lenTxt(r.length)+" "+U.lenU,9.5,"middle",SC.dim);
  o+=sTxt(4,16,r.mark+" · "+r.count+" "+diaTxt(r.dia),10.5,"start",SC.txt);
  return svgWrap(W,H,o);
}

function shopHTML(res){
  const model=shopModel(state.type,res.s,state.inputs||{}), sched=shopSchedule(model);
  const conc=model.parts.map(p=>({name:p.name,v:(p.W/1000)*(p.L/1000)*(p.t/1000)}));
  const concTot=conc.reduce((a,b)=>a+b.v,0);
  const steelTot=sched.reduce((a,b)=>a+b.kg,0);
  const kgOf=name=>sched.filter(r=>r.part===name).reduce((a,b)=>a+b.kg,0);
  const grid='display:grid;grid-template-columns:1fr 1fr;gap:10px';
  const cap='font-size:11px;color:#5b6472;text-align:center;margin-top:3px';

  let h='<div class="card"><h3>Shop drawing</h3>';
  for(const p of model.parts){
    h+='<h4 style="margin:16px 0 8px">'+H(p.name)+' · '+H(dims2(p.W,p.L))+' × '+H(lenTxt(p.t)+" "+U.lenU)+'</h4>'+
       '<div style="'+grid+'">'+
       '<div>'+d3D(p,430,280)+'<div style="'+cap+'">3D</div></div>'+
       '<div>'+dPlan(p,430,250)+'<div style="'+cap+'">plan · '+H(dims2(p.W,p.L))+'</div></div>'+
       '<div>'+dSide(p,430,180)+'<div style="'+cap+'">side view · '+H(dims2(p.L,p.t))+'</div></div>'+
       '<div>'+dEnd(p,430,180)+'<div style="'+cap+'">end view · '+H(dims2(p.W,p.t))+'</div></div>'+
       '</div>';
  }
  h+='</div>';

  h+='<div class="card"><h3>Bar schedule</h3>'+
     '<table><thead><tr><th>Mark</th><th>Member</th><th>Position</th><th class="num">Ø</th><th class="num">Length</th><th class="num">No.</th><th class="num">Total length</th><th class="num">Weight</th></tr></thead><tbody>'+
     sched.map(r=>'<tr><td>'+H(r.mark)+'</td><td>'+H(r.part)+'</td><td>'+H(r.label)+'</td>'+
       '<td class="num">'+barDia(r.dia)+'</td>'+
       '<td class="num">'+lenTxt(r.length)+'</td>'+
       '<td class="num">'+r.count+'</td>'+
       '<td class="num">'+lenTxt(r.totalM*1000)+'</td>'+
       '<td class="num">'+f2(r.kg*U.kWt,1)+'</td></tr>').join('')+
     '</tbody><tfoot><tr><td colspan="6">Total steel</td><td class="num">'+lenTxt(sched.reduce((a,b)=>a+b.totalM,0)*1000)+' '+H(U.lenU)+'</td><td class="num">'+f2(steelTot*U.kWt,1)+' '+H(U.wtU)+'</td></tr></tfoot></table></div>';

  h+='<div class="card"><h3>Bar details</h3><div style="'+grid+'">'+sched.map(r=>dBar(r)).join('')+'</div></div>';

  h+='<div class="card"><h3>Quantities</h3><table><thead><tr><th>Item</th><th class="num">Concrete</th><th class="num">Steel</th><th class="num">Steel per concrete</th></tr></thead><tbody>'+
     conc.map(c=>'<tr><td>'+H(c.name)+'</td><td class="num">'+f2(c.v*U.kVol,3)+'</td><td class="num">'+f2(kgOf(c.name)*U.kWt,1)+'</td><td class="num">'+ratioTxt(kgOf(c.name)*U.kWt,c.v*U.kVol)+'</td></tr>').join('')+
     '</tbody><tfoot><tr><td>Total</td><td class="num">'+f2(concTot*U.kVol,3)+' '+H(U.volU)+'</td><td class="num">'+f2(steelTot*U.kWt,1)+' '+H(U.wtU)+'</td><td class="num">'+ratioTxt(steelTot*U.kWt,concTot*U.kVol)+' '+H(U.wtU)+'/'+H(U.volU)+'</td></tr></tfoot></table></div>';

  h+='<div class="foot"><button id="prev">Back</button></div>';
  return h;
}

function render(){
  const res=state.res; if(!res) return;
  const names=res.steps.map(x=>x.title);
  $("#steps").innerHTML=names.map((n,i)=>
    '<button data-i="'+i+'" aria-current="'+(i===state.step)+'">'+(i+1)+'. '+H(n)+'</button>').join("")+
    '<button data-i="'+names.length+'" aria-current="'+(state.step===names.length)+'">Summary</button>'+
    '<button data-i="'+(names.length+1)+'" aria-current="'+(state.step===names.length+1)+'">Shop drawing</button>';
  const host=$("#screen");
  if(state.view==="all" && !state.busy){
    state.busy=true;
    let html="";
    for(let i=0;i<res.steps.length;i++){ state.step=i; render(); html+=host.innerHTML; }
    state.step=res.steps.length; render(); html+=host.innerHTML;
    state.step=res.steps.length+1; render(); html+=host.innerHTML;
    state.busy=false; state.view="built";
    host.innerHTML=html; return;
  }
  if(state.step===names.length+1){ host.innerHTML=shopHTML(res); return; }
  if(state.step>=names.length){ host.innerHTML=barText(summaryHTML(res)); return; }
  const st=res.steps[state.step];
  let h='<div class="card"><h3>'+(state.step+1)+'. '+H(st.title)+'</h3><div class="sub">'+H(st.sub)+'</div>';
  if(st.kpi) h+='<div class="kpi">'+st.kpi.map(k=>'<div><b>'+cnum(k[1],k[2])+'</b><small>'+H(k[0])+' · '+H(cunit(k[2]))+'</small></div>').join("")+'</div>';
  h+='<table><thead><tr><th>Step</th><th>Formula</th><th class="num">Value</th><th>Unit</th></tr></thead><tbody>';
  for(const r of st.rows){
    const what=r[0],formula=r[1],val=r[2],unit=r[3],ref=r[4];
    const dv = (typeof val==="number" && UNIT_DIM[unit]) ? cv(val,UNIT_DIM[unit]) : val;
    h+='<tr><td>'+H(what||"")+'</td><td>'+(formula?'<code>'+H(fml(formula))+'</code>':"")+'</td>'+
        '<td class="num">'+(dv===null||dv===undefined?"":f2(dv, (unit===""||Math.abs(dv)<1)?3:2))+'</td>'+
        '<td>'+H(cunit(unit)||"")+'</td></tr>';
  }
  h+='</tbody></table>';
  if(st.checks) for(const c of st.checks){
    const pass=(c[6]==="min") ? c[1]>=c[2] : c[1]<=c[2];
    const cu=c[5]||"N/mm²", cd=UNIT_DIM[cu]||"stress";
    h+='<div class="flag"><b>'+H(c[0])+':</b> '+H(c[3])+' → <span class="pill '+(pass?"ok":"bad")+'">'+(pass?"SAFE":"UNSAFE")+'</span>'+
       '&nbsp; actual '+f2(cv(c[1],cd),3)+' vs allowable '+f2(cv(c[2],cd),3)+' '+H(cunit(cu))+'</div>';
  }
  if(st.hist && st.hist.length) h+='<div class="flag"><b>Depth increased</b> because the shear check failed: the method raises '+H("t_r.c.")+' by 100 mm and rechecks. '+ 
    st.hist.map(x=>H("t_r.c.")+' '+f(x[0],0)+' mm → '+H("q_u")+' '+f(x[4],3)).join(' · ')+'</div>';
  if(st.hist2 && st.hist2.length) h+='<div class="flag"><b>Depth increased</b> because the punching check failed: the method takes '+H("t_r.c.")+' up by '+H(f2(U.r50*2,2)+" "+U.lenU)+' and rechecks. '+
    st.hist2.map(x=>H("t_r.c.")+' '+f2(cv(x[0],"len_mm"),2)+' '+U.lenU+' → '+H("q_pu")+' '+f2(cv(x[2],"stress"),3)+' &gt; '+H("q_pcu")+' '+f2(cv(x[3],"stress"),3)).join(' · ')+'</div>';
  h+='<div class="foot"><button '+(state.step===0?"disabled":"")+' id="prev">Back</button>'+
     '<button class="primary" id="next">'+(state.step===names.length-1?"Summary":"Next")+'</button></div></div>';
  host.innerHTML=barText(h);
}

function run(vals){
  const base={}; for(const f of FIELDS[state.type]) base[f.k]=f.v;
  state.inputs = Object.assign(base, vals || readInputs());
  try{ state.res=compute(state.type, state.inputs); }
  catch(err){ $("#screen").innerHTML='<div class="card"><h3>Input error</h3><div class="sub">'+err.message+'</div></div>'; return; }
  state.step=0; render();
}

document.addEventListener("click",e=>{
  if(e.target.id==="prev"){ state.step--; render(); }
  else if(e.target.id==="next"){ state.step++; render(); }
  else {
    const b=e.target.closest("#steps button");
    if(b){ state.step=parseInt(b.dataset.i,10); render(); }
  }
});
$("#type").addEventListener("change",()=>{
  state.type=$("#type").value;
  const d={}; for(const f of FIELDS[state.type]) d[f.k]=f.v;
  inputEls(d); run(d);
});
function sysOptions(){
  const sel=$("#sys"); if(!sel) return;
  sel.innerHTML=SYSTEMS.map((s,i)=>'<option value="'+i+'">'+s.f+", "+s.l+", "+s.t+'</option>').join("");
  sel.value=String(state.sys);
}
$("#sys").addEventListener("change",()=>{
  const cur=(state.inputs && Object.keys(state.inputs).length) ? state.inputs : readInputs();
  state.sys=parseInt($("#sys").value,10)||0;
  U=unitCtx(SYSTEMS[state.sys]);
  try{ sessionStorage.setItem("mud_sys",String(state.sys)); }catch(e){}
  inputEls(cur); run(cur);
});
$("#calc").addEventListener("click",run);
if($("#example")) $("#example").addEventListener("click",()=>{ inputEls(); run(); });
$("#enter").addEventListener("click",()=>{ $("#welcome").classList.add("hidden"); });

inputEls();
(function init(){
  const p=new URLSearchParams(location.search);
  try{ const sv=sessionStorage.getItem("mud_sys"); if(sv!==null && SYSTEMS[parseInt(sv,10)]) state.sys=parseInt(sv,10); }catch(e){}
  if(p.get("sys")!==null && SYSTEMS[parseInt(p.get("sys"),10)]) state.sys=parseInt(p.get("sys"),10);
  U=unitCtx(SYSTEMS[state.sys]);
  sysOptions();
  if(p.get("type") && TYPES[p.get("type")]){ state.type=p.get("type"); $("#type").value=state.type; inputEls(); }
  document.querySelectorAll("#fields input, #fields select").forEach(el=>{
    const v=p.get(el.dataset.k);
    if(v!==null && v!=="") el.value=v;
  });
  if(p.get("view")==="all") state.view="all";
  const RESERVED=["type","sys","view","step","dia","dia2"];
  const hasInputs=[...p.keys()].some(k=>RESERVED.indexOf(k)<0);
  if(hasInputs){ run(); }
  else {
    const d={}; for(const f of FIELDS[state.type]) d[f.k]=f.v;
    if(p.get("dia")) d.dia=parseFloat(p.get("dia"));
    run(d);
  }
  if(p.get("step")!==null && state.view!=="all"){ state.step=parseInt(p.get("step"),10)||0; render(); }
})();
