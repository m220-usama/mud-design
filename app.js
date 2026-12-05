// MUD Design - Shallow Foundations V1
// Every formula and rule below is taken from Eng. Yasser El-Leathy, "Shallow Foundations"
// course notes. Page references are the printed page numbers of those notes.

const GAMMA_C = 1.5, COVER = 70, ASMIN_MIN = 565; // p.9 gamma_c=1.5 ; p.36 cover 70 ; p.15 5D12/m

const TYPES = {
  strip:  {name:"Strip footing (per metre)", ref:"notes p.18-31"},
  square: {name:"Isolated square footing",    ref:"notes p.32-52"},
  rect:   {name:"Isolated rectangular footing",ref:"notes p.53-80"}
};

const FIELDS = {
  strip: [
    {k:"Pw",   label:"Wall working load P_w (kN/m)", v:350},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:100},
    {k:"bw",   label:"Wall thickness b_w (m)", v:0.25},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:30},
    {k:"C1",   label:"Depth coefficient C1", v:5.0},
    {k:"J",    label:"Lever arm J", v:0.826}
  ],
  square: [
    {k:"Pw",   label:"Column working load P_w (kN)", v:1450},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:150},
    {k:"a",    label:"Column a (m)", v:0.45},
    {k:"b",    label:"Column b (m)", v:0.60},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:25},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:360},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:40},
    {k:"C1",   label:"Depth coefficient C1", v:5.0},
    {k:"J",    label:"Lever arm J", v:0.826}
  ],
  rect: [
    {k:"Pw",   label:"Column working load P_w (kN)", v:1900},
    {k:"qall", label:"Allowable bearing capacity q_all (kN/m²)", v:120},
    {k:"a",    label:"Column a, across B (m)", v:0.30},
    {k:"b",    label:"Column b, across L (m)", v:0.80},
    {k:"Fcu",  label:"Concrete F_cu (N/mm²)", v:30},
    {k:"Fy",   label:"Steel F_y (N/mm²)", v:400},
    {k:"tpc",  label:"P.C. thickness t_p.c. (cm)", v:30},
    {k:"C1",   label:"Depth coefficient C1", v:5.0},
    {k:"J",    label:"Lever arm J", v:0.826}
  ]
};

// ---------- helpers ----------
const f = (x,d=2)=> (x===null||x===undefined||Number.isNaN(x)) ? "—" :
  (Math.abs(x)>=1000 ? x.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d})
                     : x.toFixed(d));
const up = (x,step)=> Math.ceil(x/step-1e-9)*step;
function fixedBars(AsPerM, dia){
  const a=Math.PI*dia*dia/4, n=Math.max(5, Math.ceil(AsPerM/a));
  return {dia, n, provided:n*a};
}
const qsuOf = Fcu => 0.16*Math.sqrt(Fcu/GAMMA_C);              // p.9
const round50 = mm => Math.max(400, up(mm,50));                 // p.36 / p.13 t_rc min 400
function barsFor(AsPerM){                                       // p.15: 5..10 bars/m, D>=12
  const dias=[12,16,18,20,22,25];
  for(const dia of dias){
    const a=Math.PI*dia*dia/4, n=Math.ceil(AsPerM/a);
    if(n>=5 && n<=10) return {dia, n, provided:n*a};
  }
  const a=Math.PI*25*25/4;
  return {dia:25, n:Math.ceil(AsPerM/a), provided:Math.ceil(AsPerM/a)*a};
}

// ---------- computation ----------
function compute(type, I){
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
    let trc = round50(dReq+COVER), d = trc-COVER;
    let l = Z-d/2000, Qu = Fact*l*1.0, qu = Qu*1e3/(1000*d), iter=0, hist=[];
    while(qu>qsu && iter<40){ hist.push([trc,d,l,Qu,qu]); trc+=100; d=trc-COVER; l=Z-d/2000; Qu=Fact*l*1.0; qu=Qu*1e3/(1000*d); iter++; }
    const As = M*1e6/(I.J*I.Fy*d), Asmin = Math.max(1.5*d, ASMIN_MIN);
    const Asd = Math.max(As,Asmin);
    const bars = I.dia ? fixedBars(Asd,I.dia) : barsFor(Asd);
    const AsSec = Math.max(0.20*Asd, Asmin);
    const barsSec = barsFor(AsSec);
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
             ["R.C. thickness","t_r.c. = d + 70 mm, rounded up to 50 mm",trc,"mm","p.21"],
             ["Effective depth used","d = t_r.c. - 70",d,"mm","p.21"]]},
      {id:"shear",title:"Shear check",sub:"Critical section at d/2 from the wall face; concrete carries the shear.",
       rows:[["Critical length","l = Z - d/2",l,"m","p.23"],
             ["Shear force","Q_u = F_act x l x 1.0",Qu,"kN","p.23"],
             ["Actual shear stress","q_u = Q_u x 10^3 / (1000 x d)",qu,"N/mm²","p.23"],
             ["Allowable shear stress","q_su = 0.16 sqrt(F_cu / 1.5)",qsu,"N/mm²","p.9"]],
       checks:[["Shear",qu,qsu,"q_u <= q_su","p.23-24"]], hist:hist},
      {id:"steel",title:"Reinforcement",sub:"Main steel across the width, secondary steel along the strip.",
       rows:[["Main steel","A_s = M_act / (J x F_y x d)",As,"mm²/m","p.25"],
             ["Minimum","A_smin = max(1.5 d, 565)",Asmin,"mm²/m","p.15"],
             ["Governing","A_s = max(A_s, A_smin)",Asd,"mm²/m","p.25"],
             ["Bar selection",bars.n+" Ø"+bars.dia+" / m'  (provided "+f(bars.provided,0)+" mm²/m)",null,null,"app convention"],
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
    let trc = round50(dReq+COVER), d=trc-COVER;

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
               ["Critical length","l = Z - d/2",z.l,"m","p.38"],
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
      const terms = [0.8*(4*d/bo+0.2)*sq, 0.316*(0.5+Math.min(I.a,I.b)/Math.max(I.a,I.b))*sq, 0.316*sq, 1.60];
      return {ad,bd,Qp,Ap,bo,terms,qpu:Qp*1e3/Ap,qpcu:Math.min.apply(null,terms)};
    };
    let pu = punchAt();
    while(pu.qpu > pu.qpcu && pIter<40){
      punchHist.push([trc,d,pu.qpu,pu.qpcu]);
      trc += 100; d = trc-COVER; sh = shearAt(); pu = punchAt(); pIter++;
    }
    const ad=pu.ad, bd=pu.bd, Qp=pu.Qp, Ap=pu.Ap, bo=pu.bo, terms=pu.terms, qpu=pu.qpu, qpcu=pu.qpcu;
    shearRows = shearRowsOf(sh);

    const AsI = MI*1e6/(I.J*I.Fy*d), AsII = MII*1e6/(I.J*I.Fy*d);
    const widthI = (type==="square"?Brc:Lrc)*1000, widthII = Brc*1000;
    const AsI_m = AsI/widthI*1000, AsII_m = AsII/widthII*1000;
    const Asmin = Math.max(1.5*d, ASMIN_MIN);
    const Asd = Math.max(AsI_m,AsII_m,Asmin);
    const bars = I.dia ? fixedBars(Asd,I.dia) : barsFor(Asd);

    Object.assign(s,{Bpc,Lpc,Brc,Lrc,Fact,ZI,ZII,MI,MII,Mmax,dReq,trc,d,sh,AsI,AsII,AsI_m,AsII_m,Asmin,Asd,bars,
      Qp,Ap,qpu,qpcu,terms,bo,ad,bd,hist,punchHist});
    out.s=s;
    out.steps=[
      {id:"plan",title:"Footing area",sub: type==="square"?"Square footing sized so the pressure equals q_all.":"Rectangular footing, sides differing by the column's side difference.",
       rows:rows1, kpi:[["B_r.c.",f(Brc,2),"m"],[type==="square"?"B_r.c.":"L_r.c.",f(type==="square"?Brc:Lrc,2),"m"],["t_p.c.",f(I.tpc,0),"cm"],["P_u.l.",f(PUL,1),"kN"]]},
      {id:"depth",title:"Depth from moment",sub:"Cantilever moment at the column face in each direction.",
       rows:rowsD.concat([["R.C. thickness","t_r.c. = d + 70 mm, rounded up to 50 mm",trc,"mm","p.36"],
             ["Effective depth used","d = t_r.c. - 70",d,"mm","p.36"]])},
      {id:"shear",title:"Shear check",sub:"Critical section at d/2 from the column face, the governing direction shown.",
       rows:shearRows, checks:[["Shear",sh.q,qsu,"q_u <= q_su","p.39"]], hist:hist},
      {id:"punch",title:"Punching check",sub:"Perimeter at d/2 around the column; allowable stress is the least of four expressions.",
       rows:[["Punching force","Q_p = P_u.l. - F_act [(a+d)(b+d)]",Qp,"kN","p.40"],
             ["a + d",null,ad,"m","p.40"],["b + d",null,bd,"m","p.40"],
             ["Punching area","A_p = [2(a+d) + 2(b+d)] x d",Ap,"mm²","p.41"],
             ["Actual stress","q_pu = Q_p x 10^3 / A_p",qpu,"N/mm²","p.41"],
             ["Perimeter","b_o = 2(a+d) + 2(b+d)",bo,"mm","p.41"],
             ["Allowable (1)","0.8 (alpha d / b_o + 0.2) sqrt(F_cu/1.5), alpha = 4",terms[0],"N/mm²","p.10"],
             ["Allowable (2)","0.316 (0.5 + alpha/b) sqrt(F_cu/1.5)",terms[1],"N/mm²","p.10"],
             ["Allowable (3)","0.316 sqrt(F_cu/1.5)",terms[2],"N/mm²","p.10"],
             ["Allowable (4)","1.60",terms[3],"N/mm²","p.10"],
             ["Governing allowable","q_pcu = least of the four",qpcu,"N/mm²","p.10"]],
       checks:[["Punching",qpu,qpcu,"q_pu <= q_pcu","p.42"]], hist2:punchHist},
      {id:"steel",title:"Reinforcement",sub:"Each direction is designed for its own moment, then the minimum is applied.",
       rows:[["Direction I","A_sI = M_I / (J x F_y x d)",AsI,"mm²","p.65"],
             ["","per metre = A_sI / (integration width)",AsI_m,"mm²/m","p.65"],
             ["Direction II","A_sII = M_II / (J x F_y x d)",AsII,"mm²","p.66"],
             ["","per metre = A_sII / (integration width)",AsII_m,"mm²/m","p.66"],
             ["Minimum","A_smin = max(1.5 d, 565)",Asmin,"mm²/m","p.15"],
             ["Governing","A_s = max(A_sI, A_sII, A_smin)",Asd,"mm²/m","p.66"],
             ["Bar selection",bars.n+" Ø"+bars.dia+" / m'  (provided "+f(bars.provided,0)+" mm²/m)",null,null,"app convention"]]}
    ];
  }
  return out;
}

// ---------- rendering ----------
const $ = s=>document.querySelector(s);
let state = {type:"strip", step:0, res:null, inputs:{}};

function inputEls(){
  const box=$("#fields"); box.innerHTML="";
  for(const fld of FIELDS[state.type]){
    const id="in_"+fld.k;
    box.insertAdjacentHTML("beforeend",
      '<label for="'+id+'">'+fld.label+'</label><input id="'+id+'" data-k="'+fld.k+'" type="number" step="any" value="'+fld.v+'">');
  }
  box.insertAdjacentHTML("beforeend",
    '<label for="in_dia">Bar diameter (12,16,18,20,22,25 mm)</label><select id="in_dia" data-k="dia"><option value="auto">auto (smallest that fits 5-10 bars/m)</option><option>12</option><option>16</option><option>18</option><option>20</option><option>22</option><option>25</option></select>');
  box.insertAdjacentHTML("beforeend",
    '<div class="grid2"><div><label for="in_BpcOv">B_p.c. override (m)</label><input id="in_BpcOv" data-k="BpcOv" type="number" step="any" placeholder="computed"></div>'+
    '<div><label for="in_LpcOv">L_p.c. override (m)</label><input id="in_LpcOv" data-k="LpcOv" type="number" step="any" placeholder="computed"></div></div>');
}

function readInputs(){
  const o={};
  document.querySelectorAll("#fields input, #fields select").forEach(el=>{
    if(el.value!=="" && el.value!=="auto") o[el.dataset.k]=parseFloat(el.value);
  });
  return o;
}

function summaryHTML(res){
  const s=res.s, t=state.type, isStrip=t==="strip";
  const plan='<svg viewBox="0 0 420 300" width="420">'+
    '<rect x="40" y="40" width="340" height="220" fill="#eef2f7" stroke="#9aa7b6"/>'+
    '<rect x="70" y="70" width="280" height="160" fill="#dce7f5" stroke="#0b5cad"/>'+
    '<rect x="170" y="125" width="80" height="50" fill="#9fb3c8" stroke="#0e1b2a"/>'+
    '<text x="52" y="34" font-size="11" fill="#5b6472">P.C. outline</text>'+
    '<text x="76" y="66" font-size="11" fill="#0b5cad">R.C. footing</text>'+
    '<text x="176" y="120" font-size="10" fill="#0e1b2a">column</text>'+
    '<text x="60" y="285" font-size="11" fill="#12161c">B_p.c. = '+f(s.Bpc,2)+' m  ·  B_r.c. = '+f(s.Brc,2)+' m</text>'+
    '</svg>';
  const q = (s.qu!==undefined? s.qu : s.sh.q);
  return '<div class="card"><h3>Summary</h3><div class="sub">'+TYPES[t].name+'</div>'+
    '<div class="kpi">'+
      '<div><b>'+f(s.Brc,2)+' m</b><small>R.C. width</small></div>'+
      '<div><b>'+f(s.trc,0)+' mm</b><small>R.C. thickness</small></div>'+
      '<div><b>'+f(s.d,0)+' mm</b><small>effective depth d</small></div>'+
      '<div><b>'+s.bars.n+' Ø'+s.bars.dia+'/m</b><small>main steel</small></div>'+
    '</div>'+ plan +
    '<table><tbody>'+
      '<tr><td>Ultimate load P_u.l.</td><td class="num">'+f(res.PUL,1)+'</td><td>kN'+(isStrip?"/m":"")+'</td></tr>'+
      '<tr><td>Contact pressure F_act</td><td class="num">'+f(s.Fact,1)+'</td><td>kN/m²</td></tr>'+
      '<tr><td>Shear q_u / q_su</td><td class="num">'+f(q,3)+' / '+f(res.qsu,3)+'</td><td>N/mm²</td></tr>'+
      (s.qpu!==undefined?'<tr><td>Punching q_pu / q_pcu</td><td class="num">'+f(s.qpu,3)+' / '+f(s.qpcu,3)+'</td><td>N/mm²</td></tr>':'')+
      '<tr><td>Steel required</td><td class="num">'+f(s.Asd,0)+'</td><td>mm²/m</td></tr>'+
      '<tr><td>Bar arrangement</td><td class="num">'+s.bars.n+' Ø'+s.bars.dia+'</td><td>per metre</td></tr>'+
      '<tr><td>Minimum steel A_smin</td><td class="num">'+f(s.Asmin,0)+'</td><td>mm²/m</td></tr>'+
    '</tbody></table>'+
    '<div class="flag">Deliberately not in V1: combined footings, property-line footings, strap beams, rafts, pile caps and deep foundations. Development length, bond, hook and lap checks are not in the notes and are not computed here.</div>'+
    '<div class="foot"><button id="prev">Back</button></div></div>';
}

function render(){
  const res=state.res; if(!res) return;
  const names=res.steps.map(x=>x.title);
  $("#steps").innerHTML=names.map((n,i)=>
    '<button data-i="'+i+'" aria-current="'+(i===state.step)+'">'+(i+1)+'. '+n+'</button>').join("")+
    '<button data-i="'+names.length+'" aria-current="'+(state.step===names.length)+'">Summary</button>';
  const host=$("#screen");
  if(state.view==="all" && !state.busy){
    state.busy=true;
    let html="";
    for(let i=0;i<res.steps.length;i++){ state.step=i; render(); html+=host.innerHTML; }
    state.step=res.steps.length; render(); html+=host.innerHTML;
    state.busy=false; state.view="built";
    host.innerHTML=html; return;
  }
  if(state.step>=names.length){ host.innerHTML=summaryHTML(res); return; }
  const st=res.steps[state.step];
  let h='<div class="card"><h3>'+(state.step+1)+'. '+st.title+'</h3><div class="sub">'+st.sub+'</div>';
  if(st.kpi) h+='<div class="kpi">'+st.kpi.map(k=>'<div><b>'+k[1]+'</b><small>'+k[0]+' · '+k[2]+'</small></div>').join("")+'</div>';
  h+='<table><thead><tr><th>Step</th><th>Formula</th><th class="num">Value</th><th>Unit</th></tr></thead><tbody>';
  for(const r of st.rows){
    const what=r[0],formula=r[1],val=r[2],unit=r[3],ref=r[4];
    h+='<tr><td>'+(what||"")+'</td><td>'+(formula?'<code>'+formula+'</code>':"")+'</td>'+
        '<td class="num">'+(val===null||val===undefined?"":f(val, Math.abs(val)<1?3:2))+'</td>'+
        '<td>'+(unit||"")+'</td></tr>';
  }
  h+='</tbody></table>';
  if(st.checks) for(const c of st.checks){
    const pass=c[1]<=c[2];
    h+='<div class="flag"><b>'+c[0]+':</b> '+c[3]+' → <span class="pill '+(pass?"ok":"bad")+'">'+(pass?"SAFE":"UNSAFE")+'</span>'+
       '&nbsp; actual '+f(c[1],3)+' vs allowable '+f(c[2],3)+' N/mm²</div>';
  }
  if(st.hist && st.hist.length) h+='<div class="flag"><b>Depth increased</b> because the shear check failed: the method raises t_r.c. by 100 mm and rechecks. '+
    st.hist.map(x=>'t_r.c. '+f(x[0],0)+' mm → q_u '+f(x[4],3)).join(' · ')+'</div>';
  if(st.hist2 && st.hist2.length) h+='<div class="flag"><b>Depth increased</b> because the punching check failed: the method takes t_r.c. up by 100 mm and rechecks. '+
    st.hist2.map(x=>'t_r.c. '+f(x[0],0)+' mm → q_pu '+f(x[2],3)+' &gt; q_pcu '+f(x[3],3)).join(' · ')+'</div>';
  if(st.id==="shear") h+='<div class="flag"><b>Known inconsistency in the method:</b> the recheck step is written as l = Z - d, while the worked examples recheck with l = Z - d/2. This app follows the worked examples and flags it here rather than silently choosing.</div>';
  if(st.id==="steel") h+='<div class="flag"><b>Bar selection is an app convention.</b> The method goes straight from A_s to an arrangement and states no selection rule; the limits of Ø12 minimum and 5 to 10 bars per metre are applied here.</div>';
  h+='<div class="foot"><button '+(state.step===0?"disabled":"")+' id="prev">Back</button>'+
     '<button class="primary" id="next">'+(state.step===names.length-1?"Summary":"Next")+'</button></div></div>';
  host.innerHTML=h;
}

function run(){
  state.inputs=readInputs();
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
$("#type").addEventListener("change",()=>{ state.type=$("#type").value; inputEls(); run(); });
$("#calc").addEventListener("click",run);
$("#example").addEventListener("click",()=>{ inputEls(); run(); });

inputEls();
(function init(){
  const p=new URLSearchParams(location.search);
  if(p.get("type") && TYPES[p.get("type")]){ state.type=p.get("type"); $("#type").value=state.type; inputEls(); }
  document.querySelectorAll("#fields input, #fields select").forEach(el=>{
    const v=p.get(el.dataset.k);
    if(v!==null && v!=="") el.value=v;
  });
  if(p.get("view")==="all") state.view="all";
  run();
  if(p.get("step")!==null && state.view!=="all"){ state.step=parseInt(p.get("step"),10)||0; render(); }
})();
