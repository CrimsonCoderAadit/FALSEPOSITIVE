const fs = require('fs');
let code = fs.readFileSync('public/index.html', 'utf8');

// 1. Navigation controls on screens

// scr.select -> ◂ ALL CASES -> hub
code = code.replace(
  /<div style="font-family:'Bodoni Moda',Didot,serif;font-size:32px;color:#f4efe5">FALSE P<span style="color:#c1121f">O<\/span>SITIVE<\/div>/,
  `<button onClick="{{ () => go('hub') }}" style="background:transparent;border:none;padding:0;margin-bottom:12px;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.22em;color:#a1a1aa;text-transform:uppercase;display:flex;align-items:center;gap:6px">◂ ALL CASES</button>\n      <div style="font-family:'Bodoni Moda',Didot,serif;font-size:32px;color:#f4efe5">FALSE P<span style="color:#c1121f">O</span>SITIVE</div>`
);

// scr.play -> ◂ LEAVE INTERVIEW -> select
code = code.replace(
  /<div style="display:flex;align-items:center;gap:18px;margin-bottom:16px">/,
  `<div style="display:flex;align-items:center;gap:18px;margin-bottom:16px">\n    <button onClick="{{ () => { if(window.confirm('Your progress in this interview will be kept.')) go('select') } }}" style="background:transparent;border:none;padding:0;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.22em;color:#a1a1aa;text-transform:uppercase;display:flex;align-items:center;gap:6px;flex:none">◂ LEAVE INTERVIEW</button>`
);

// scr.acc -> ◂ BACK TO EPISODES -> select
code = code.replace(
  /<div style="height:52px;flex:none;border-bottom:1px solid #2a2119;display:flex;align-items:center;gap:18px;padding:0 20px;background:#0f0c0e">/,
  `<div style="height:52px;flex:none;border-bottom:1px solid #2a2119;display:flex;align-items:center;gap:18px;padding:0 20px;background:#0f0c0e">\n    <button onClick="{{ () => go('select') }}" style="background:transparent;border:none;padding:0;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.22em;color:#a1a1aa;text-transform:uppercase;display:flex;align-items:center;gap:6px">◂ BACK TO EPISODES</button>`
);
// And we also need to fix acc's internal back function:
code = code.replace(
  /back: \(\) => { if \(G\.doneEps\[3\] \|\| !G\.npcId\) this\.go\("select"\); else this\.go\("play"\); },/,
  `back: () => { this.go("select"); },`
);


// scr.debrief -> ◂ ALL CASES -> hub
code = code.replace(
  /<div style="font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:\.34em;color:#c1121f;text-transform:uppercase">{{ review }}<\/div>/,
  `<button onClick="{{ () => go('hub') }}" style="background:transparent;border:none;padding:0;margin-bottom:20px;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.22em;color:#a1a1aa;text-transform:uppercase;display:flex;align-items:center;gap:6px">◂ ALL CASES</button>\n  <div style="font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.34em;color:#c1121f;text-transform:uppercase">{{ review }}</div>`
);

// scr.epilogue -> ◂ ALL CASES -> hub
code = code.replace(
  /<div style="font-family:'Bodoni Moda',Didot,serif;font-size:48px;color:#f4efe5;margin-bottom:16px;max-width:800px;text-wrap:pretty">"Well done, Detective\. Until the next case\."<\/div>/,
  `<button onClick="{{ () => go('hub') }}" style="position:absolute;top:40px;left:60px;background:transparent;border:none;padding:0;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.22em;color:#a1a1aa;text-transform:uppercase;display:flex;align-items:center;gap:6px">◂ ALL CASES</button>\n  <div style="font-family:'Bodoni Moda',Didot,serif;font-size:48px;color:#f4efe5;margin-bottom:16px;max-width:800px;text-wrap:pretty">"Well done, Detective. Until the next case."</div>`
);
// Fix epilogue button:
code = code.replace(
  /<button onClick="{{ toSelect }}" style="background:transparent;border:1px solid #3f3f46;padding:13px 24px;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:\.2em;color:#d4d4d8;text-transform:uppercase">BACK TO EPISODES<\/button>/,
  `<button onClick="{{ () => go('hub') }}" style="background:transparent;border:1px solid #3f3f46;padding:13px 24px;font-family:'Outfit',sans-serif;font-size:10px;letter-spacing:.2em;color:#d4d4d8;text-transform:uppercase">◂ ALL CASES</button>`
);

// 2. Escape logic
// The global keydown listener
code = code.replace(
  /if \(e\.key === "Escape"\) { e\.preventDefault\(\); this\.closeDossier\(\); this\.toggleBoard\(false\); return; }/,
  `if (e.key === "Escape") {
        e.preventDefault();
        if (G.boardOpen) { this.toggleBoard(false); return; }
        if (G.dosOpen) { this.closeDossier(); return; }
        if (G.railOpen) { this.closeRail(); return; }
        if (G.veritasOpen) { this.toggleVeritas(); return; }
        // If no overlay is open, and we are on a gameplay screen, show pause
        const cutscenes = ["cold", "agent", "back", "interstitial", "brief", "cliff", "recap", "mbeki"];
        if (!cutscenes.includes(G.scr)) {
          G.pauseOpen = true;
          this.up();
        }
        return;
      }`
);

// Add pause overlay to template
const pauseOverlay = `
<sc-if value="{{ G.pauseOpen }}">
<div style="position:absolute;inset:0;background:rgba(0,0,0,0.85);z-index:100;display:flex;align-items:center;justify-content:center;animation:fadein .2s ease-out">
  <div style="background:#111114;border:1px solid #27272a;padding:40px;display:flex;flex-direction:column;gap:16px;min-width:300px;text-align:center">
    <div style="font-family:'Outfit',sans-serif;font-size:12px;letter-spacing:.24em;color:#a1a1aa;text-transform:uppercase;margin-bottom:20px">PAUSED</div>
    <button onClick="{{ () => { G.pauseOpen = false; up(); } }}" style="background:#a4161a;border:none;padding:14px 20px;font-family:'Outfit',sans-serif;font-size:11px;letter-spacing:.22em;color:#f6f1e7;text-transform:uppercase">RESUME</button>
    <button onClick="{{ () => { G.pauseOpen = false; go('select'); } }}" style="background:transparent;border:1px solid #3f3f46;padding:14px 20px;font-family:'Outfit',sans-serif;font-size:11px;letter-spacing:.22em;color:#d4d4d8;text-transform:uppercase">SEASON DASHBOARD</button>
    <button onClick="{{ () => { G.pauseOpen = false; go('hub'); } }}" style="background:transparent;border:1px solid #3f3f46;padding:14px 20px;font-family:'Outfit',sans-serif;font-size:11px;letter-spacing:.22em;color:#d4d4d8;text-transform:uppercase">ALL CASES</button>
  </div>
</div>
</sc-if>
`;
code = code.replace(/<sc-if value="{{ scr\.cold }}" hint-placeholder-val="{{ true }}">/, pauseOverlay + '\n<sc-if value="{{ scr.cold }}" hint-placeholder-val="{{ true }}">');

// Expose 'go' to the template in renderVals
code = code.replace(
  /restart: this\.restart, beginSeries: this\.beginSeries,/,
  `restart: this.restart, beginSeries: this.beginSeries, go: (s) => this.go(s), G: this.G,`
);

// 3. Fix S1 E3 completion and cliffSkip
code = code.replace(
  /if \(G\.ep === 3\) { this\.buildAcc\(\); return this\.go\("acc"\); }\n    G\.doneEps\[G\.ep\] = true;\n    G\.cliffCount = 5;\n    this\.go\("cliff"\);/,
  `G.doneEps[G.ep] = true;
    if (G.ep === 3) { this.go("select"); return; }
    G.cliffCount = 5;
    this.go("cliff");`
);
code = code.replace(
  /cliffSkip = \(\) => {\n    if \(this\.cliffI\) { clearInterval\(this\.cliffI\); this\.cliffI = null; }\n    this\.startEp\(Math\.min\(3, this\.G\.ep \+ 1\)\);\n  };/,
  `cliffSkip = () => {
    if (this.cliffI) { clearInterval(this.cliffI); this.cliffI = null; }
    this.go("select");
  };`
);

// 4. Episode replay logic
code = code.replace(
  /startEp = \(n\) => {\n    const G = this\.G;\n    G\.briefFor = n;\n    if \(n > 1\) { G\.recapOf = n - 1; this\.startRecap\(\); }\n    else this\.go\("brief"\);\n  };/,
  `startEp = (n) => {
    const G = this.G;
    G.briefFor = n;
    if (G.doneEps[n]) {
      G.replayed = G.replayed || {};
      G.replayed[n] = true;
      if (this.D && this.D.eps && this.D.eps[n - 1]) {
        this.D.eps[n - 1].npcs.forEach(id => { G.ns[id] = null; });
      }
    }
    if (n > 1 && !G.doneEps[n]) { G.recapOf = n - 1; this.startRecap(); }
    else this.go("brief");
  };`
);

// 5. Visually mark replayed episodes in dashboard
code = code.replace(
  /status: done \? "✓ COMPLETE" : unlocked \? "AVAILABLE" : e\.lock,/,
  `status: done ? (G.replayed && G.replayed[e.n] ? "REPLAY" : "✓ COMPLETE") : unlocked ? "AVAILABLE" : e.lock,`
);
code = code.replace(
  /statusColour: done \? "#5c8e63" : unlocked \? "#d9a34b" : "#71717a",/,
  `statusColour: done ? (G.replayed && G.replayed[e.n] ? "#a4161a" : "#5c8e63") : unlocked ? "#d9a34b" : "#71717a",`
);


fs.writeFileSync('public/index.html', code);
console.log('Patch applied successfully.');
