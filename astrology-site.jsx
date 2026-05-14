import { useState, useEffect, useRef } from "react";

const ZODIAC = [
  {name:"Aries",      sym:"♈",dates:"Mar 21–Apr 19",el:"Fire", ruler:"Mars",    col:"#FF4136",deg:0,   traits:["Bold","Ambitious","Confident"],  stone:"Diamond"},
  {name:"Taurus",     sym:"♉",dates:"Apr 20–May 20",el:"Earth",ruler:"Venus",   col:"#27ae60",deg:30,  traits:["Patient","Reliable","Devoted"],  stone:"Emerald"},
  {name:"Gemini",     sym:"♊",dates:"May 21–Jun 20",el:"Air",  ruler:"Mercury", col:"#f1c40f",deg:60,  traits:["Curious","Versatile","Witty"],   stone:"Agate"},
  {name:"Cancer",     sym:"♋",dates:"Jun 21–Jul 22",el:"Water",ruler:"Moon",    col:"#5dade2",deg:90,  traits:["Intuitive","Nurturing","Loyal"], stone:"Pearl"},
  {name:"Leo",        sym:"♌",dates:"Jul 23–Aug 22",el:"Fire", ruler:"Sun",     col:"#e67e22",deg:120, traits:["Creative","Passionate","Generous"],stone:"Ruby"},
  {name:"Virgo",      sym:"♍",dates:"Aug 23–Sep 22",el:"Earth",ruler:"Mercury", col:"#82b974",deg:150, traits:["Analytical","Practical","Kind"], stone:"Sapphire"},
  {name:"Libra",      sym:"♎",dates:"Sep 23–Oct 22",el:"Air",  ruler:"Venus",   col:"#e8a0b0",deg:180, traits:["Diplomatic","Fair","Charming"],  stone:"Opal"},
  {name:"Scorpio",    sym:"♏",dates:"Oct 23–Nov 21",el:"Water",ruler:"Pluto",   col:"#c0392b",deg:210, traits:["Brave","Resourceful","Focused"], stone:"Topaz"},
  {name:"Sagittarius",sym:"♐",dates:"Nov 22–Dec 21",el:"Fire", ruler:"Jupiter", col:"#8e44ad",deg:240, traits:["Generous","Idealistic","Free"],  stone:"Turquoise"},
  {name:"Capricorn",  sym:"♑",dates:"Dec 22–Jan 19",el:"Earth",ruler:"Saturn",  col:"#7f8c8d",deg:270, traits:["Responsible","Disciplined","Wise"],stone:"Garnet"},
  {name:"Aquarius",   sym:"♒",dates:"Jan 20–Feb 18",el:"Air",  ruler:"Uranus",  col:"#1abc9c",deg:300, traits:["Progressive","Original","Humane"],stone:"Amethyst"},
  {name:"Pisces",     sym:"♓",dates:"Feb 19–Mar 20",el:"Water",ruler:"Neptune", col:"#9b59b6",deg:330, traits:["Compassionate","Artistic","Wise"],stone:"Aquamarine"},
];

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
const ELEM_COL = {Fire:"#FF6B35", Earth:"#78A55A", Air:"#A8D5E2", Water:"#5B8DB8"};

const ORB_R = {Moon:62, Mercury:88, Venus:110, Sun:138, Mars:160, Jupiter:182, Saturn:202, Uranus:218, Neptune:230};
const ZBELT = {in:248, out:274};
const PHASE_D = [2000, 2200, 3500, 2200, 2500, 2200, 2500, 3200];
const TOTAL_D = PHASE_D.reduce((a,b) => a+b, 0);

const eclRad = d => (d - 90) * Math.PI / 180;
const eOut = t => 1 - Math.pow(1-t, 3);
const eIO = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;

function getPhaseProgress(elapsed) {
  let rem = elapsed;
  for (let i = 0; i < PHASE_D.length; i++) {
    if (rem <= PHASE_D[i]) return {phase: i, p: Math.min(1, rem/PHASE_D[i])};
    rem -= PHASE_D[i];
  }
  return {phase: PHASE_D.length-1, p: 1};
}

// ── Canvas draw functions ────────────────────────────────────
function drawBg(ctx, w, h) {
  const g = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w,h)*0.7);
  g.addColorStop(0, "#050d1c"); g.addColorStop(1, "#000208");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

function drawRings(ctx, cx, cy, p) {
  [62, 88, 110, 138, 160, 182, 202, 218, 230, 248, 274].forEach((r, i) => {
    const rp = eOut(Math.max(0, Math.min(1, (p - i*0.07)/0.5)));
    if (rp <= 0) return;
    const isZ = i >= 9;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2);
    ctx.strokeStyle = `rgba(40,130,255,${(isZ ? 0.4 : 0.09) * rp})`;
    ctx.lineWidth = isZ ? 1.8 : 0.7; ctx.stroke();
  });
  const dp = eOut(Math.min(1, p*4));
  const dg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 8);
  dg.addColorStop(0, `rgba(120,200,255,${dp})`); dg.addColorStop(1, "rgba(40,100,220,0)");
  ctx.beginPath(); ctx.arc(cx, cy, 8*dp, 0, Math.PI*2); ctx.fillStyle = dg; ctx.fill();
}

function drawZodiacBelt(ctx, cx, cy, activeNames, p) {
  const {in:IR, out:OR} = ZBELT;
  ZODIAC.forEach(z => {
    const a0 = eclRad(z.deg), a1 = eclRad(z.deg+30), am = eclRad(z.deg+15);
    const active = activeNames.includes(z.name);
    ctx.beginPath();
    ctx.arc(cx, cy, OR, a0, a1); ctx.arc(cx, cy, IR, a1, a0, true); ctx.closePath();
    ctx.fillStyle = active ? `rgba(255,210,60,${0.14*p})` : `rgba(8,20,55,${0.55*p})`;
    ctx.strokeStyle = active ? `rgba(255,210,60,${0.85*p})` : `rgba(35,90,200,${0.18*p})`;
    ctx.lineWidth = active ? 1.6 : 0.5; ctx.fill(); ctx.stroke();
    const mr = (IR+OR)/2;
    ctx.font = `${active ? 15 : 11}px serif`;
    ctx.fillStyle = active ? `rgba(255,218,80,${p})` : `rgba(70,130,255,${0.55*p})`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(z.sym, cx + mr*Math.cos(am), cy + mr*Math.sin(am));
    ctx.beginPath();
    ctx.moveTo(cx + IR*Math.cos(a0), cy + IR*Math.sin(a0));
    ctx.lineTo(cx + OR*Math.cos(a0), cy + OR*Math.sin(a0));
    ctx.strokeStyle = `rgba(35,90,200,${0.2*p})`; ctx.lineWidth = 0.5; ctx.stroke();
  });
}

function drawEarth(ctx, cx, cy, p) {
  const r = 20 * eOut(p);
  const g = ctx.createRadialGradient(cx-r*0.3, cy-r*0.3, 0, cx, cy, r);
  g.addColorStop(0, "#1a4a8a"); g.addColorStop(0.5, "#0d3065"); g.addColorStop(1, "#040f28");
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fillStyle = g; ctx.fill();
  const ag = ctx.createRadialGradient(cx, cy, r, cx, cy, r*2.4);
  ag.addColorStop(0, `rgba(40,120,255,${0.32*eOut(p)})`); ag.addColorStop(1, "rgba(40,120,255,0)");
  ctx.beginPath(); ctx.arc(cx, cy, r*2.4, 0, Math.PI*2); ctx.fillStyle = ag; ctx.fill();
}

function drawHUD(ctx, cx, cy, p, lat, lon, time) {
  if (p < 0.25) return;
  const tp = eOut((p - 0.25)/0.75);
  ctx.font = "11px Courier New"; ctx.fillStyle = `rgba(80,200,255,${0.65*tp})`; ctx.textAlign = "left";
  [`LAT  ${lat}° N`, `LON  ${lon}° W`, `UTC  ${time}`].forEach((line, i) => {
    const lp = Math.max(0, Math.min(1, (tp - i*0.25)/0.5));
    ctx.fillText(line.slice(0, Math.floor(line.length*lp)), cx+28, cy-14+i*17);
  });
}

function drawSunPhase(ctx, cx, cy, p, sunDeg) {
  const angle = eclRad(sunDeg), sr = ORB_R.Sun;
  const sx = cx + sr*Math.cos(angle), sy = cy + sr*Math.sin(angle);
  const sp = eOut(Math.min(1, p*2.5));
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 22*sp);
  sg.addColorStop(0, `rgba(255,218,60,${sp})`);
  sg.addColorStop(0.5, `rgba(255,175,30,${0.5*sp})`);
  sg.addColorStop(1, "rgba(255,140,0,0)");
  ctx.beginPath(); ctx.arc(sx, sy, 22*sp, 0, Math.PI*2); ctx.fillStyle = sg; ctx.fill();
  ctx.beginPath(); ctx.arc(sx, sy, 8*sp, 0, Math.PI*2); ctx.fillStyle = `rgba(255,235,120,${sp})`; ctx.fill();

  if (p > 0.15) {
    const vp = eIO(Math.min(1, (p-0.15)/0.55));
    const startA = -Math.PI/2;
    let diff = angle - startA;
    if (diff < 0) diff += Math.PI*2;
    const sweepA = startA + diff*vp;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (ZBELT.out+4)*Math.cos(sweepA), cy + (ZBELT.out+4)*Math.sin(sweepA));
    ctx.strokeStyle = `rgba(255,210,60,${0.55*vp})`; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (p > 0.78) {
    const lp = eOut((p-0.78)/0.22);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (ZBELT.out+4)*Math.cos(angle), cy + (ZBELT.out+4)*Math.sin(angle));
    ctx.strokeStyle = `rgba(255,220,60,${lp})`; ctx.lineWidth = 2.8; ctx.stroke();
  }
}

function drawAscendantPhase(ctx, cx, cy, p, ascDeg) {
  const aA = eclRad(ascDeg), dA = aA + Math.PI;
  const hp = eOut(Math.min(1, p*2)), hR = ZBELT.out + 8;
  ctx.beginPath();
  ctx.moveTo(cx + hR*Math.cos(aA), cy + hR*Math.sin(aA));
  ctx.lineTo(cx + hR*Math.cos(dA), cy + hR*Math.sin(dA));
  ctx.strokeStyle = `rgba(100,210,255,${0.45*hp})`;
  ctx.lineWidth = 1; ctx.setLineDash([5,5]); ctx.stroke(); ctx.setLineDash([]);
  if (p > 0.45) {
    const lp = eOut((p-0.45)/0.55), lR = ZBELT.in - 20;
    ctx.font = "10px Courier New"; ctx.fillStyle = `rgba(100,210,255,${0.8*lp})`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("ASC ↑", cx + lR*Math.cos(aA), cy + lR*Math.sin(aA));
  }
}

function drawPlanetsPhase(ctx, cx, cy, p, planets) {
  (planets||[]).forEach((pl, i) => {
    const delay = i / Math.max(planets.length, 1);
    const pp = eOut(Math.max(0, Math.min(1, (p - delay*0.75)/0.35)));
    if (pp <= 0) return;
    const r = ORB_R[pl.name] || 138, angle = eclRad(pl.degree || 0);
    const px = cx + r*Math.cos(angle), py = cy + r*Math.sin(angle);
    const pg = ctx.createRadialGradient(px, py, 0, px, py, 14*pp);
    pg.addColorStop(0, `rgba(255,218,80,${pp})`); pg.addColorStop(1, "rgba(255,180,40,0)");
    ctx.beginPath(); ctx.arc(px, py, 14*pp, 0, Math.PI*2); ctx.fillStyle = pg; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, 4.5*pp, 0, Math.PI*2); ctx.fillStyle = `rgba(255,235,110,${pp})`; ctx.fill();
    if (pp > 0.6) {
      ctx.font = "9px Courier New"; ctx.fillStyle = `rgba(160,210,255,${(pp-0.6)/0.4*0.85})`;
      ctx.textAlign = "center"; ctx.textBaseline = "bottom";
      ctx.fillText(pl.name.slice(0,2).toUpperCase(), px, py - 13*pp);
    }
  });
}

function drawHousesPhase(ctx, cx, cy, p) {
  for (let i = 0; i < 12; i++) {
    const hp = eOut(Math.max(0, Math.min(1, (p - (i/12)*0.7)/0.4)));
    if (hp <= 0) continue;
    const angle = eclRad(i*30);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + ZBELT.in*Math.cos(angle), cy + ZBELT.in*Math.sin(angle));
    ctx.strokeStyle = `rgba(40,110,210,${0.3*hp})`;
    ctx.lineWidth = 0.7; ctx.setLineDash([3,7]); ctx.stroke(); ctx.setLineDash([]);
    if (hp > 0.5) {
      const nr = ZBELT.in - 22, na = eclRad(i*30 + 15);
      ctx.font = "8px serif"; ctx.fillStyle = `rgba(50,110,200,${0.55*hp})`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(ROMAN[i], cx + nr*Math.cos(na), cy + nr*Math.sin(na));
    }
  }
}

function drawAspectsPhase(ctx, cx, cy, p, planets) {
  const all = planets || [], pairs = [];
  for (let i = 0; i < all.length; i++)
    for (let j = i+1; j < all.length; j++)
      pairs.push([all[i], all[j]]);
  pairs.slice(0, 10).forEach(([p1, p2], i) => {
    const ap = eOut(Math.max(0, Math.min(1, (p - (i/10)*0.75)/0.35)));
    if (ap <= 0) return;
    const r1 = ORB_R[p1.name] || 138, r2 = ORB_R[p2.name] || 138;
    const a1 = eclRad(p1.degree || 0), a2 = eclRad(p2.degree || 0);
    ctx.beginPath();
    ctx.moveTo(cx + r1*Math.cos(a1), cy + r1*Math.sin(a1));
    ctx.lineTo(cx + r2*Math.cos(a2), cy + r2*Math.sin(a2));
    ctx.strokeStyle = `rgba(255,210,60,${0.22*ap})`;
    ctx.lineWidth = 0.9; ctx.stroke();
  });
}

function drawPhaseLabel(ctx, cx, h, phase, p) {
  const labels = ["INITIALIZING COSMIC RADAR","LOCKING BIRTH COORDINATES","CALCULATING SUN POSITION","EXTRACTING THE ASCENDANT","MAPPING PLANETARY BODIES","DIVIDING CELESTIAL HOUSES","ANALYZING COSMIC ASPECTS","GENERATING COSMIC ID"];
  ctx.font = "11px Courier New"; ctx.fillStyle = `rgba(50,150,255,${0.55*Math.min(1, p*4)})`;
  ctx.textAlign = "center";
  ctx.fillText(`[ ${labels[phase]} ]`, cx, h-28);
  const prog = (PHASE_D.slice(0, phase).reduce((a,b) => a+b, 0) + PHASE_D[phase]*p) / TOTAL_D;
  ctx.fillStyle = "rgba(30,80,160,0.3)"; ctx.fillRect(cx-110, h-14, 220, 2);
  ctx.fillStyle = "rgba(60,180,255,0.7)"; ctx.fillRect(cx-110, h-14, 220*prog, 2);
}

// ── CosmicCanvas ─────────────────────────────────────────────
function CosmicCanvas({chartData, onComplete}) {
  const ref = useRef(null);
  const rafRef = useRef(null);
  const startRef = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !chartData) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const w = canvas.width, h = canvas.height, cx = w/2, cy = h/2;
    const allPlanets = [
      {name:"Sun", degree: chartData.sunDegree || 120},
      {name:"Moon", degree: chartData.moonDegree || 210},
      ...(chartData.planets || [])
    ];
    const activeSigns = [chartData.sunSign, chartData.ascendant].filter(Boolean);
    startRef.current = performance.now();

    function frame(now) {
      const elapsed = now - startRef.current;
      const {phase, p} = getPhaseProgress(elapsed);
      ctx.clearRect(0, 0, w, h); drawBg(ctx, w, h);
      ctx.save();
      if (phase === 7) {
        const rp = eIO(p);
        ctx.translate(cx, cy); ctx.rotate(rp*0.18); ctx.translate(-cx, -cy);
      }
      drawRings(ctx, cx, cy, phase === 0 ? p : 1);
      if (phase >= 1) {
        drawZodiacBelt(ctx, cx, cy, phase >= 2 ? activeSigns : [], phase === 1 ? eOut(p) : 1);
        drawEarth(ctx, cx, cy, phase === 1 ? p : 1);
        drawHUD(ctx, cx, cy, phase === 1 ? p : 1, chartData._lat || "48.8", chartData._lon || "2.3", chartData._time || "--:--");
      }
      if (phase >= 2) drawSunPhase(ctx, cx, cy, phase === 2 ? p : 1, chartData.sunDegree || 120);
      if (phase >= 3) drawAscendantPhase(ctx, cx, cy, phase === 3 ? p : 1, chartData.ascendantDegree || 305);
      if (phase >= 4) drawPlanetsPhase(ctx, cx, cy, phase === 4 ? p : 1, allPlanets);
      if (phase >= 5) drawHousesPhase(ctx, cx, cy, phase === 5 ? p : 1);
      if (phase >= 6) drawAspectsPhase(ctx, cx, cy, phase === 6 ? p : 1, allPlanets);
      ctx.restore();
      if (phase < 7) drawPhaseLabel(ctx, cx, h, phase, p);
      if (phase === 7) {
        ctx.fillStyle = `rgba(0,2,8,${eIO(p)})`; ctx.fillRect(0, 0, w, h);
      }
      if (elapsed >= TOTAL_D + 300) { onComplete && onComplete(); return; }
      rafRef.current = requestAnimationFrame(frame);
    }
    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, [chartData]);

  return <canvas ref={ref} style={{position:"fixed",inset:0,zIndex:200,display:"block"}}/>;
}

// ── Typewriter ────────────────────────────────────────────────
function TypewriterText({text, delay=0, speed=42}) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown(""); let i = 0;
    const t = setTimeout(() => {
      const iv = setInterval(() => {
        i++; setShown(text.slice(0, i));
        if (i >= text.length) clearInterval(iv);
      }, speed);
      return () => clearInterval(iv);
    }, delay);
    return () => clearTimeout(t);
  }, [text, delay, speed]);
  return (
    <span>{shown}<span style={{opacity:shown.length<text.length?1:0,borderRight:"1.5px solid rgba(80,200,255,0.7)",marginLeft:1}}>&nbsp;</span></span>
  );
}

// ── StarField ─────────────────────────────────────────────────
function StarField() {
  const stars = [...Array(100)].map(() => ({x:Math.random()*100,y:Math.random()*100,r:Math.random()*1.8+.4,o:Math.random()*.6+.2,d:Math.random()*3+2}));
  return (
    <div style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none"}}>
      <svg width="100%" height="100%">
        {stars.map((s, i) => (
          <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="white" opacity={s.o}>
            <animate attributeName="opacity" values={`${s.o};${s.o*.2};${s.o}`} dur={`${s.d}s`} repeatCount="indefinite"/>
          </circle>
        ))}
      </svg>
    </div>
  );
}

// ── ZodiacWheel ───────────────────────────────────────────────
function ZodiacWheel({selected, onSelect}) {
  const S = 340, cx = S/2, cy = S/2, OR = 152, IR = 96;
  return (
    <div style={{display:"flex",justifyContent:"center"}}>
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} style={{filter:"drop-shadow(0 0 22px rgba(120,100,255,0.22))"}}>
        <circle cx={cx} cy={cy} r={OR+6} fill="none" stroke="rgba(120,80,255,0.1)" strokeWidth="13"/>
        <circle cx={cx} cy={cy} r={OR+1} fill="none" stroke="rgba(140,90,255,0.26)" strokeWidth="1.2"/>
        {ZODIAC.map(z => {
          const a0 = (z.deg-90)*Math.PI/180;
          const a1 = (z.deg+30-90)*Math.PI/180;
          const am = (z.deg+15-90)*Math.PI/180;
          const iS = selected?.name === z.name;
          const x1o = cx+OR*Math.cos(a0), y1o = cy+OR*Math.sin(a0);
          const x2o = cx+OR*Math.cos(a1), y2o = cy+OR*Math.sin(a1);
          const x1i = cx+IR*Math.cos(a0), y1i = cy+IR*Math.sin(a0);
          const x2i = cx+IR*Math.cos(a1), y2i = cy+IR*Math.sin(a1);
          const path = `M${x1i} ${y1i}L${x1o} ${y1o}A${OR} ${OR} 0 0 1 ${x2o} ${y2o}L${x2i} ${y2i}A${IR} ${IR} 0 0 0 ${x1i} ${y1i}Z`;
          return (
            <g key={z.name} style={{cursor:"pointer"}} onClick={() => onSelect(z)}>
              <path d={path} fill={iS ? `${z.col}42` : "rgba(12,6,30,0.7)"} stroke={iS ? z.col : "rgba(140,90,255,0.18)"} strokeWidth={iS ? 1.8 : .7}/>
              <text x={cx+128*Math.cos(am)} y={cy+128*Math.sin(am)} textAnchor="middle" dominantBaseline="middle" fontSize={iS ? 17 : 13} fill={iS ? z.col : "rgba(200,170,255,0.72)"}>{z.sym}</text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={IR-2} fill="#130828"/>
        <circle cx={cx} cy={cy} r={IR-2} fill="none" stroke="rgba(140,90,255,0.32)" strokeWidth="1.2"/>
        <text x={cx} y={cy+5} textAnchor="middle" fontSize="24" fill="rgba(255,215,100,0.82)">☀</text>
      </svg>
    </div>
  );
}

// ── Cosmic ID Card ────────────────────────────────────────────
function CosmicIDCard({chartData, name, onClose, visible}) {
  const sunZ = ZODIAC.find(z => z.name === chartData.sunSign) || ZODIAC[0];
  const moonZ = ZODIAC.find(z => z.name === chartData.moonSign) || ZODIAC[0];
  const ascZ = ZODIAC.find(z => z.name === chartData.ascendant) || ZODIAC[0];
  return (
    <div style={{position:"absolute",inset:0,overflowY:"auto",padding:"32px 20px",opacity:visible?1:0,transition:"opacity 0.9s ease",display:"flex",flexDirection:"column",alignItems:"center"}}>
      <div style={{width:"100%",maxWidth:"560px",background:"rgba(4,10,30,0.96)",border:"1px solid rgba(60,140,255,0.22)",borderRadius:"4px",boxShadow:"0 0 70px rgba(40,100,255,0.1)",overflow:"hidden",marginTop:"10px"}}>
        <div style={{height:"2px",background:"linear-gradient(90deg,transparent,rgba(80,180,255,0.6),rgba(255,210,60,0.6),transparent)"}}/>
        <div style={{padding:"34px 34px 22px",textAlign:"center",borderBottom:"1px solid rgba(40,100,200,0.12)"}}>
          <div style={{fontSize:"10px",letterSpacing:"6px",color:"rgba(60,140,255,0.45)",textTransform:"uppercase",marginBottom:"14px"}}>COSMIC IDENTITY RECORD</div>
          <div style={{fontSize:"40px",color:sunZ.col,filter:`drop-shadow(0 0 18px ${sunZ.col})`,marginBottom:"10px"}}>{sunZ.sym}</div>
          <h1 style={{fontSize:"clamp(22px,4vw,34px)",fontWeight:300,letterSpacing:"7px",color:"rgba(210,230,255,0.95)",margin:"0 0 6px",textTransform:"uppercase"}}>{name}</h1>
          <div style={{fontSize:"11px",color:"rgba(80,150,255,0.45)",letterSpacing:"3px"}}>{new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}</div>
        </div>
        <div style={{padding:"26px 34px",borderBottom:"1px solid rgba(40,100,200,0.1)"}}>
          <div style={{fontSize:"9px",letterSpacing:"4px",color:"rgba(60,140,255,0.4)",textTransform:"uppercase",marginBottom:"16px",textAlign:"center"}}>THE BIG THREE</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"10px"}}>
            {[
              {label:"☀ Sun", sign:chartData.sunSign, z:sunZ, sub:"Core Self"},
              {label:"☽ Moon", sign:chartData.moonSign, z:moonZ, sub:"Inner World"},
              {label:"↑ Rising", sign:chartData.ascendant, z:ascZ, sub:"Outer Mask"}
            ].map(({label, sign, z, sub}) => (
              <div key={label} style={{textAlign:"center",padding:"16px 8px",background:"rgba(20,50,120,0.14)",border:`1px solid ${z.col}20`,borderRadius:"4px"}}>
                <div style={{fontSize:"26px",color:z.col,filter:`drop-shadow(0 0 8px ${z.col})`,marginBottom:"7px"}}>{z.sym}</div>
                <div style={{fontSize:"9px",letterSpacing:"2px",color:"rgba(80,160,255,0.45)",textTransform:"uppercase",marginBottom:"4px"}}>{label}</div>
                <div style={{fontSize:"13px",color:"rgba(200,220,255,0.9)"}}>{sign}</div>
                <div style={{fontSize:"9px",color:"rgba(80,130,255,0.4)",marginTop:"3px"}}>{sub}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{padding:"16px 34px",borderBottom:"1px solid rgba(40,100,200,0.1)",display:"flex",alignItems:"center",gap:"14px"}}>
          <div style={{fontSize:"9px",letterSpacing:"3px",color:"rgba(60,140,255,0.38)",textTransform:"uppercase",flexShrink:0}}>Dominant Element</div>
          <div style={{flex:1,height:"1px",background:"rgba(40,100,200,0.12)"}}/>
          <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
            <div style={{width:"8px",height:"8px",borderRadius:"50%",background:ELEM_COL[chartData.dominantElement]||"#aaa",boxShadow:`0 0 8px ${ELEM_COL[chartData.dominantElement]||"#aaa"}`}}/>
            <span style={{fontSize:"13px",color:ELEM_COL[chartData.dominantElement]||"#aaa",letterSpacing:"2px"}}>{chartData.dominantElement}</span>
          </div>
        </div>
        <div style={{padding:"22px 34px",borderBottom:"1px solid rgba(40,100,200,0.1)"}}>
          <div style={{fontSize:"9px",letterSpacing:"4px",color:"rgba(60,140,255,0.38)",textTransform:"uppercase",marginBottom:"14px"}}>PLANETARY POSITIONS</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"7px"}}>
            {(chartData.planets||[]).map(pl => (
              <div key={pl.name} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 10px",background:"rgba(15,35,90,0.28)",borderRadius:"3px"}}>
                <span style={{fontSize:"10px",color:"rgba(80,150,255,0.55)",letterSpacing:"1px",textTransform:"uppercase"}}>{pl.name}</span>
                <span style={{fontSize:"12px",color:"rgba(200,220,255,0.85)"}}>{ZODIAC.find(z => z.name === pl.sign)?.sym || ""} {pl.sign}</span>
              </div>
            ))}
          </div>
        </div>
        {(chartData.aspects || []).length > 0 && (
          <div style={{padding:"20px 34px",borderBottom:"1px solid rgba(40,100,200,0.1)"}}>
            <div style={{fontSize:"9px",letterSpacing:"4px",color:"rgba(60,140,255,0.38)",textTransform:"uppercase",marginBottom:"12px"}}>KEY ASPECTS</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:"7px"}}>
              {(chartData.aspects||[]).map((a, i) => (
                <span key={i} style={{padding:"4px 12px",fontSize:"11px",background:"rgba(255,210,60,0.07)",border:"1px solid rgba(255,210,60,0.18)",borderRadius:"20px",color:"rgba(255,210,80,0.75)"}}>{a.planet1} {a.type} {a.planet2}</span>
              ))}
            </div>
          </div>
        )}
        <div style={{padding:"26px 34px"}}>
          <div style={{fontSize:"9px",letterSpacing:"4px",color:"rgba(60,140,255,0.38)",textTransform:"uppercase",marginBottom:"14px"}}>COSMIC SIGNATURE</div>
          <p style={{fontSize:"13.5px",lineHeight:1.95,color:"rgba(190,215,255,0.78)",margin:0,fontStyle:"italic"}}>"{chartData.cosmicSummary}"</p>
        </div>
        <div style={{height:"2px",background:"linear-gradient(90deg,transparent,rgba(255,210,60,0.4),rgba(80,180,255,0.4),transparent)"}}/>
      </div>
      <button onClick={onClose} style={{marginTop:"28px",marginBottom:"50px",background:"transparent",border:"1px solid rgba(60,140,255,0.28)",color:"rgba(100,180,255,0.65)",fontSize:"10px",letterSpacing:"4px",textTransform:"uppercase",padding:"12px 30px",cursor:"pointer",fontFamily:"serif"}}>
        ← Return to ASTRA
      </button>
    </div>
  );
}

// ── Ritual Step ───────────────────────────────────────────────
const iSt = {background:"transparent",border:"none",borderBottom:"1px solid rgba(60,140,255,0.35)",color:"rgba(200,225,255,0.9)",fontSize:"17px",padding:"10px 0",width:"100%",outline:"none",fontFamily:"serif",textAlign:"center",letterSpacing:"2px"};
const lSt = {fontSize:"10px",letterSpacing:"4px",color:"rgba(60,140,255,0.5)",textTransform:"uppercase",textAlign:"center",display:"block",marginBottom:"10px"};

function RitualStep({stepNum, symbol, title, subtitle, children, onContinue, btnLabel="Continue →", visible}) {
  return (
    <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"40px 20px",opacity:visible?1:0,transition:"opacity 0.75s ease",pointerEvents:visible?"all":"none"}}>
      <div style={{fontSize:"11px",letterSpacing:"6px",color:"rgba(50,150,255,0.45)",textTransform:"uppercase",marginBottom:"30px"}}>STEP {ROMAN[stepNum-1]} OF III</div>
      <div style={{fontSize:"50px",marginBottom:"22px",filter:"drop-shadow(0 0 22px rgba(80,160,255,0.45))"}}>{symbol}</div>
      <h2 style={{fontSize:"clamp(20px,3vw,30px)",fontWeight:300,letterSpacing:"5px",textTransform:"uppercase",color:"rgba(200,225,255,0.92)",margin:"0 0 10px",textAlign:"center",fontFamily:"serif"}}>
        {visible && <TypewriterText text={title} delay={200} speed={42}/>}
      </h2>
      <p style={{fontSize:"12px",color:"rgba(70,150,255,0.5)",letterSpacing:"2px",textAlign:"center",margin:"0 0 46px"}}>{subtitle}</p>
      <div style={{width:"100%",maxWidth:"480px",display:"flex",flexDirection:"column",gap:"26px",marginBottom:"50px"}}>{children}</div>
      <button onClick={onContinue}
        style={{background:"transparent",border:"1px solid rgba(60,140,255,0.38)",color:"rgba(120,200,255,0.85)",fontSize:"11px",letterSpacing:"5px",textTransform:"uppercase",padding:"14px 46px",cursor:"pointer",fontFamily:"serif",transition:"all 0.3s"}}>
        {btnLabel}
      </button>
    </div>
  );
}

// ── Ritual Modal ──────────────────────────────────────────────
function RitualModal({onClose}) {
  const [step, setStep] = useState(1);
  const [vis, setVis] = useState(1);
  const [form, setForm] = useState({name:"",day:"",month:"",year:"",hour:"",minute:"",ampm:"AM",location:""});
  const [chartData, setChartData] = useState(null);
  const f = (k, v) => setForm(p => ({...p, [k]: v}));
  function goNext(next) { setVis(0); setTimeout(() => { setStep(next); setVis(next); }, 720); }

  async function generate() {
    setVis(0);
    setTimeout(() => { setStep("loading"); setVis("loading"); }, 720);
    setTimeout(async () => {
      try {
        const bd = `${form.year}-${String(MONTHS.indexOf(form.month)+1).padStart(2,"0")}-${String(form.day).padStart(2,"0")}`;
        const bt = `${form.hour.padStart(2,"0")}:${form.minute.padStart(2,"0")} ${form.ampm}`;
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1100,
            messages: [{role: "user", content: `You are a precise astrological calculation engine. Calculate this person's birth chart.
Birth Data: Name: ${form.name}, Date: ${bd}, Time: ${bt}, Location: ${form.location}
Return ONLY valid JSON (no markdown):
{"sunSign":"Leo","sunDegree":127,"moonSign":"Scorpio","moonDegree":218,"ascendant":"Aquarius","ascendantDegree":305,"dominantElement":"Fire","planets":[{"name":"Mercury","sign":"Virgo","degree":155},{"name":"Venus","sign":"Cancer","degree":95},{"name":"Mars","sign":"Aries","degree":12},{"name":"Jupiter","sign":"Taurus","degree":42},{"name":"Saturn","sign":"Pisces","degree":352},{"name":"Uranus","sign":"Taurus","degree":50},{"name":"Neptune","sign":"Pisces","degree":336}],"aspects":[{"planet1":"Sun","planet2":"Moon","type":"trine"},{"planet1":"Venus","planet2":"Mars","type":"square"},{"planet1":"Sun","planet2":"Jupiter","type":"sextile"}],"cosmicSummary":"3-4 poetic personal sentences addressing ${form.name} by name, referencing sun sign, moon sign, and rising sign as a revelation."}
Rules: calculate sunSign precisely from ${bd}. Estimate moonSign from date. All degrees 0-359 ecliptic longitude.`}]
          })
        });
        const data = await res.json();
        const raw = data.content?.find(b => b.type === "text")?.text || "{}";
        const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
        parsed._lat = "48.8"; parsed._lon = "2.3"; parsed._time = bt;
        setChartData(parsed); setVis(0);
        setTimeout(() => { setStep("animating"); setVis("animating"); }, 720);
      } catch(e) {
        console.error(e); setStep(3); setVis(3);
      }
    }, 900);
  }

  const days = Array.from({length:31},(_,i)=>i+1);
  const years = Array.from({length:100},(_,i)=>2006-i);
  const hours = Array.from({length:12},(_,i)=>String(i+1).padStart(2,"0"));
  const minutes = Array.from({length:60},(_,i)=>String(i).padStart(2,"0"));
  const selSt = {...iSt, cursor:"pointer", appearance:"none", textAlignLast:"center"};

  return (
    <div style={{position:"fixed",inset:0,zIndex:300,background:"#000208",display:"flex",flexDirection:"column"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"18px 26px",borderBottom:"1px solid rgba(40,100,200,0.1)",flexShrink:0,zIndex:1}}>
        <div style={{fontSize:"12px",letterSpacing:"6px",color:"rgba(60,140,255,0.38)",textTransform:"uppercase"}}>✦ COSMIC ID</div>
        {step !== "animating" && (
          <button onClick={onClose} style={{background:"none",border:"none",color:"rgba(80,140,255,0.38)",fontSize:"20px",cursor:"pointer"}}>✕</button>
        )}
      </div>
      <div style={{flex:1,position:"relative",overflow:"hidden"}}>
        <RitualStep stepNum={1} symbol="✦" title="Who Are You?" subtitle="The name and date the cosmos sealed into being"
          onContinue={() => form.name && form.day && form.month && form.year ? goNext(2) : null}
          visible={step===1 && vis===1}>
          <div>
            <label style={lSt}>Your Full Name</label>
            <input style={iSt} value={form.name} onChange={e => f("name", e.target.value)} placeholder="Enter your name"/>
          </div>
          <div>
            <label style={lSt}>Date of Birth</label>
            <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:"14px"}}>
              <select style={selSt} value={form.month} onChange={e => f("month", e.target.value)}>
                <option value="">Month</option>
                {MONTHS.map(m => <option key={m}>{m}</option>)}
              </select>
              <select style={selSt} value={form.day} onChange={e => f("day", e.target.value)}>
                <option value="">Day</option>
                {days.map(d => <option key={d}>{d}</option>)}
              </select>
              <select style={selSt} value={form.year} onChange={e => f("year", e.target.value)}>
                <option value="">Year</option>
                {years.map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </div>
        </RitualStep>

        <RitualStep stepNum={2} symbol="☽" title="The Moment You Arrived" subtitle="The precise hour that shapes your Ascendant"
          onContinue={() => form.hour && form.minute ? goNext(3) : null}
          visible={step===2 && vis===2}>
          <div>
            <label style={lSt}>Hour · Minute · Meridiem</label>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"14px"}}>
              <select style={selSt} value={form.hour} onChange={e => f("hour", e.target.value)}>
                <option value="">Hour</option>
                {hours.map(h => <option key={h}>{h}</option>)}
              </select>
              <select style={selSt} value={form.minute} onChange={e => f("minute", e.target.value)}>
                <option value="">Min</option>
                {minutes.map(m => <option key={m}>{m}</option>)}
              </select>
              <select style={selSt} value={form.ampm} onChange={e => f("ampm", e.target.value)}>
                <option>AM</option>
                <option>PM</option>
              </select>
            </div>
          </div>
        </RitualStep>

        <RitualStep stepNum={3} symbol="◎" title="Where Did You Enter This World?" subtitle="The horizon at birth determines your Rising Sign"
          onContinue={() => form.location ? generate() : null}
          btnLabel="Generate My Cosmic ID ✦"
          visible={step===3 && vis===3}>
          <div>
            <label style={lSt}>City & Country of Birth</label>
            <input style={iSt} value={form.location} onChange={e => f("location", e.target.value)} placeholder="e.g. Cairo, Egypt"/>
          </div>
        </RitualStep>

        {step === "loading" && (
          <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",opacity:vis==="loading"?1:0,transition:"opacity 0.75s ease"}}>
            <div style={{fontSize:"50px",animation:"spin 4s linear infinite",marginBottom:"26px"}}>✦</div>
            <div style={{fontSize:"11px",letterSpacing:"6px",color:"rgba(60,180,255,0.6)",textTransform:"uppercase",marginBottom:"10px"}}>Consulting the Stars</div>
            <div style={{fontSize:"13px",color:"rgba(60,120,255,0.38)",letterSpacing:"2px"}}>Mapping {form.name}'s cosmic blueprint…</div>
          </div>
        )}

        {step === "animating" && chartData && (
          <CosmicCanvas chartData={chartData} onComplete={() => { setStep("card"); setVis("card"); }}/>
        )}

        {step === "card" && chartData && (
          <CosmicIDCard chartData={chartData} name={form.name} onClose={onClose} visible={vis === "card"}/>
        )}
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────
export default function App() {
  const [selected, setSelected] = useState(null);
  const [prediction, setPrediction] = useState("");
  const [loadingPred, setLoadingPred] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const dateStr = new Date().toLocaleDateString("en-US", {weekday:"long", year:"numeric", month:"long", day:"numeric"});

  async function fetchPrediction(sign) {
    setLoadingPred(true); setPrediction("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{role: "user", content: `You are a sophisticated astrologer. Daily horoscope for ${sign.name} (${sign.dates}) for ${dateStr}. 4 sections: ✨ **Cosmic Overview**, 💼 **Career & Purpose**, 💞 **Love & Relationships**, 🌿 **Wellbeing & Spirit**. End with **Mantra for Today**. Reference ${sign.ruler}, ${sign.el} element. ~270 words. Poetic and insightful.`}]
        })
      });
      const data = await res.json();
      setPrediction(data.content?.find(b => b.type === "text")?.text || "The stars are quiet today.");
    } catch { setPrediction("Cosmic signals disrupted."); }
    setLoadingPred(false);
  }

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#040010 0%,#0c0430 45%,#080220 75%,#020012 100%)",fontFamily:"'Georgia','Times New Roman',serif",color:"#e8e0ff",position:"relative",overflowX:"hidden"}}>
      <StarField/>
      <div style={{position:"fixed",top:"-10%",right:"-8%",width:"480px",height:"480px",background:"radial-gradient(circle,rgba(80,40,200,0.12) 0%,transparent 70%)",zIndex:0,pointerEvents:"none"}}/>
      <div style={{position:"fixed",bottom:"-8%",left:"-6%",width:"400px",height:"400px",background:"radial-gradient(circle,rgba(40,80,200,0.09) 0%,transparent 70%)",zIndex:0,pointerEvents:"none"}}/>
      <div style={{position:"relative",zIndex:1,maxWidth:"1060px",margin:"0 auto",padding:"0 20px 80px"}}>

        <header style={{textAlign:"center",padding:"48px 0 26px"}}>
          <div style={{fontSize:"11px",letterSpacing:"7px",color:"rgba(160,120,255,0.55)",textTransform:"uppercase",marginBottom:"14px"}}>✦ Divine Celestial Guidance ✦</div>
          <h1 style={{fontSize:"clamp(44px,7vw,82px)",fontWeight:400,margin:"0 0 6px",background:"linear-gradient(135deg,#e8d4ff 0%,#c098ff 40%,#eec8ff 70%,#ffe098 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",letterSpacing:"10px",textTransform:"uppercase"}}>ASTRA</h1>
          <div style={{fontSize:"12px",letterSpacing:"5px",color:"rgba(180,150,255,0.42)",textTransform:"uppercase"}}>The Living Zodiac Oracle</div>
          <div style={{marginTop:"16px",fontSize:"12px",color:"rgba(160,120,255,0.48)",letterSpacing:"2px"}}>☽ {dateStr} ☾</div>
        </header>

        <div style={{textAlign:"center",marginBottom:"42px"}}>
          <button onClick={() => setShowModal(true)}
            style={{background:"linear-gradient(135deg,rgba(40,80,200,0.14),rgba(20,40,120,0.08))",border:"1px solid rgba(80,160,255,0.32)",borderRadius:"3px",color:"rgba(140,210,255,0.88)",fontSize:"12px",letterSpacing:"5px",textTransform:"uppercase",padding:"16px 42px",cursor:"pointer",fontFamily:"serif"}}>
            ✦ Generate My Cosmic ID ✦
          </button>
          <div style={{fontSize:"11px",color:"rgba(80,130,255,0.32)",letterSpacing:"2px",marginTop:"10px"}}>Reveal your birth chart · Sun · Moon · Rising · Planets</div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:selected ? "1fr 1fr" : "1fr",gap:"44px",alignItems:"start",transition:"all 0.4s"}}>
          <div>
            <div style={{textAlign:"center",fontSize:"10px",letterSpacing:"3px",color:"rgba(160,120,255,0.38)",textTransform:"uppercase",marginBottom:"10px"}}>Select Your Sign</div>
            <ZodiacWheel selected={selected} onSelect={s => { setSelected(s); setPrediction(""); }}/>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"6px",marginTop:"18px"}}>
              {ZODIAC.map(z => (
                <button key={z.name} onClick={() => { setSelected(z); setPrediction(""); }}
                  style={{background:selected?.name===z.name ? `${z.col}18` : "rgba(140,90,255,0.04)",border:`1px solid ${selected?.name===z.name ? z.col+"50" : "rgba(140,90,255,0.12)"}`,borderRadius:"6px",padding:"7px 3px",cursor:"pointer",color:selected?.name===z.name ? z.col : "rgba(190,165,255,0.62)",fontSize:"10px",display:"flex",flexDirection:"column",alignItems:"center",gap:"3px",fontFamily:"serif"}}>
                  <span style={{fontSize:"14px"}}>{z.sym}</span>
                  <span>{z.name}</span>
                </button>
              ))}
            </div>
          </div>

          {selected && (
            <div>
              <div style={{background:"rgba(12,6,35,0.85)",border:`1px solid ${selected.col}32`,borderRadius:"12px",padding:"24px",marginBottom:"12px"}}>
                <div style={{display:"flex",alignItems:"center",gap:"14px",marginBottom:"18px"}}>
                  <div style={{fontSize:"48px",lineHeight:1,filter:`drop-shadow(0 0 10px ${selected.col})`}}>{selected.sym}</div>
                  <div>
                    <h2 style={{margin:0,fontSize:"26px",fontWeight:400,color:selected.col,letterSpacing:"4px",textTransform:"uppercase"}}>{selected.name}</h2>
                    <div style={{fontSize:"12px",color:"rgba(180,155,255,0.5)",marginTop:"4px"}}>{selected.dates}</div>
                  </div>
                </div>
                <div style={{display:"flex",gap:"7px",flexWrap:"wrap",marginBottom:14}}>
                  {selected.traits.map(t => (
                    <span key={t} style={{padding:"4px 12px",borderRadius:"20px",fontSize:"11px",background:`${selected.col}12`,border:`1px solid ${selected.col}32`,color:selected.col}}>{t}</span>
                  ))}
                </div>
                <div style={{fontSize:12,color:"rgba(180,155,255,0.7)"}}>
                  <strong style={{color:selected.col}}>Element:</strong> {selected.el} · <strong style={{color:selected.col}}>Ruler:</strong> {selected.ruler} · <strong style={{color:selected.col}}>Stone:</strong> {selected.stone}
                </div>
              </div>

              <div style={{background:"rgba(12,6,35,0.85)",border:"1px solid rgba(140,90,255,0.13)",borderRadius:"12px",padding:"22px",minHeight:"170px"}}>
                {!prediction && !loadingPred && (
                  <div style={{textAlign:"center",paddingTop:"18px"}}>
                    <p style={{fontSize:"13px",color:"rgba(160,120,255,0.42)",marginBottom:"18px"}}>Receive your celestial guidance for today</p>
                    <button onClick={() => fetchPrediction(selected)} style={{background:`${selected.col}16`,border:`1px solid ${selected.col}48`,borderRadius:"8px",color:selected.col,fontSize:"11px",letterSpacing:"3px",textTransform:"uppercase",padding:"11px 26px",cursor:"pointer",fontFamily:"serif"}}>☽ Today's Reading</button>
                  </div>
                )}
                {loadingPred && (
                  <div style={{textAlign:"center",padding:"28px 0"}}>
                    <div style={{fontSize:"28px",animation:"spin 3s linear infinite",display:"inline-block",marginBottom:"12px"}}>✦</div>
                    <div style={{fontSize:"11px",letterSpacing:"3px",color:"rgba(160,120,255,0.5)",textTransform:"uppercase"}}>Reading the Stars...</div>
                  </div>
                )}
                {prediction && (
                  <div>
                    <div style={{fontSize:"10px",letterSpacing:"3px",color:"rgba(160,120,255,0.42)",textTransform:"uppercase",marginBottom:"14px"}}>☽ {selected.name} · {dateStr}</div>
                    <div style={{fontSize:"13px",lineHeight:1.9,color:"rgba(210,195,255,0.8)",whiteSpace:"pre-wrap"}}>
                      {prediction.split(/(\*\*.*?\*\*)/).map((pt, i) => (
                        pt.startsWith("**") && pt.endsWith("**")
                          ? <strong key={i} style={{color:selected.col}}>{pt.slice(2,-2)}</strong>
                          : <span key={i}>{pt}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {!selected && (
          <div style={{textAlign:"center",marginTop:"34px",padding:"26px",border:"1px solid rgba(140,90,255,0.07)",borderRadius:"14px"}}>
            <div style={{fontSize:"22px",marginBottom:"9px"}}>✦ ☽ ✦</div>
            <p style={{fontSize:"13px",color:"rgba(160,120,255,0.45)",letterSpacing:"1px",margin:0}}>Select a zodiac sign from the celestial wheel to receive your cosmic reading</p>
          </div>
        )}
      </div>

      {showModal && <RitualModal onClose={() => setShowModal(false)}/>}

      <style>{`
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        *{box-sizing:border-box}
        select option{background:#060d1c;color:#c8e0ff}
      `}</style>
    </div>
  );
}
