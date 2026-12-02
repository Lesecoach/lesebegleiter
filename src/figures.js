/* Lesebegleiter-Figuren als SVG aus Einzelteilen.
   FIG_SVG.dog, .lion, .unicorn, .car, .dragon, .fairy liefern das Markup.
   Alle Figuren schauen nach rechts; der Boden liegt bei y = 146–150 im viewBox 0 0 200 160.
   Bewegt werden sie über Zustandsklassen eines Vorfahren (moving, emph, up, down, sit) – siehe figures.css. */
(function(){
  "use strict";

  /* Bein mit Kniegelenk: Oberschenkel dreht an der Hüfte (hx|hy), Unterschenkel am Knie (hx|hy+17). */
  function leg(cls, hx, hy, col, paw, o){
    o = o || {};
    const w = o.w || 15, sw = w - 2, kneeY = hy + 17, footY = o.hoof ? 139 : 142;
    const foot = o.hoof
      ? `<rect x="${hx - sw/2 - 1.5}" y="138" width="${sw + 3}" height="8" rx="2.5" fill="${paw}"/>`
      : `<ellipse cx="${hx + 2}" cy="143" rx="${(w * 0.7).toFixed(1)}" ry="6" fill="${paw}"/>`;
    const st = o.stroke ? ` stroke="${o.stroke}" stroke-width="1.2"` : "";
    return `<g class="leg ${cls}"><rect x="${hx - w/2}" y="${hy - 7}" width="${w}" height="28" rx="${w/2}" fill="${col}"${st}/>`
         + `<g class="shin"><rect x="${hx - sw/2}" y="${kneeY - 4}" width="${sw}" height="${footY - (kneeY - 4)}" rx="${sw/2}" fill="${col}"${st}/>${foot}</g></g>`;
  }
  function legs(farCol, nearCol, farPaw, nearPaw, o){
    return {
      far:  leg("lb2", 84, 104, farCol, farPaw, o) + leg("lf2", 112, 100, farCol, farPaw, o),
      near: leg("lb1", 70, 104, nearCol, nearPaw, o) + leg("lf1", 126, 100, nearCol, nearPaw, o)
    };
  }
  function star(cx, cy, r, fill, cls){
    const pts = [];
    for(let i = 0; i < 10; i++){
      const a = -Math.PI/2 + i * Math.PI/5, rr = i % 2 ? r * 0.42 : r;
      pts.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1));
    }
    return `<polygon${cls ? ` class="${cls}"` : ""} points="${pts.join(" ")}" fill="${fill}"/>`;
  }
  const svg = (cls, inner) => `<svg class="fg ${cls}" viewBox="0 0 200 160" overflow="visible" aria-hidden="true" focusable="false">${inner}</svg>`;

  /* ---------- Hund Fino ---------- */
  function dog(){
    const L = legs("#a96d36", "#c98a4b", "#e9d2ae", "#f6e3c6");
    return svg("quad dog", `<g class="pose"><g class="bob">
      ${L.far}
      <g class="tail"><path d="M58 90 C44 84 36 70 40 54" fill="none" stroke="#c98a4b" stroke-width="12" stroke-linecap="round"/><circle cx="40" cy="54" r="6.5" fill="#f6e3c6"/></g>
      <g class="torso"><ellipse cx="98" cy="96" rx="46" ry="25" fill="#c98a4b"/><ellipse cx="104" cy="108" rx="30" ry="11" fill="#f6e3c6"/></g>
      ${L.near}
      <g class="head">
        <ellipse cx="134" cy="82" rx="17" ry="20" fill="#c98a4b"/>
        <g class="ear-far"><path d="M156 42 C160 26 176 28 174 46 C170 52 162 50 156 42 Z" fill="#8a5530"/></g>
        <circle cx="150" cy="60" r="28" fill="#c98a4b"/>
        <path d="M150 34 C146 46 146 58 152 66 C160 58 158 44 150 34 Z" fill="#f6e3c6"/>
        <ellipse cx="164" cy="73" rx="17" ry="12.5" fill="#f6e3c6"/>
        <ellipse cx="177" cy="67" rx="6.5" ry="5" fill="#2b1d14"/>
        <path d="M160 79 Q166 86 174 79" fill="none" stroke="#2b1d14" stroke-width="2.2" stroke-linecap="round"/>
        <g class="tongue"><path d="M163 81 Q166 92 171 81 Z" fill="#e86f86"/></g>
        <g class="eyes"><circle cx="146" cy="55" r="6" fill="#2b1d14"/><circle cx="148" cy="53" r="2" fill="#fff"/><circle cx="162" cy="53" r="5.5" fill="#2b1d14"/><circle cx="164" cy="51" r="1.8" fill="#fff"/></g>
        <g class="ear-near"><path d="M138 40 C120 36 112 64 122 82 C132 86 138 66 144 48 Z" fill="#8a5530"/></g>
        <path d="M118 84 L152 86 L137 108 Z" fill="#d9433b"/>
        <circle cx="136" cy="93" r="3.6" fill="#fff"/><circle cx="132" cy="89" r="1.4" fill="#fff"/><circle cx="136" cy="87.6" r="1.4" fill="#fff"/><circle cx="140" cy="89" r="1.4" fill="#fff"/>
      </g></g></g>`);
  }

  /* ---------- Löwe Fiete ---------- */
  function lion(){
    const L = legs("#cf8f2c", "#e9a93a", "#f1d18f", "#f8e0a8");
    let mane = "", rays = "";
    for(let i = 0; i < 14; i++){
      const a = i / 14 * Math.PI * 2;
      mane += `<circle cx="${(146 + 29 * Math.cos(a)).toFixed(1)}" cy="${(60 + 29 * Math.sin(a)).toFixed(1)}" r="11.5"/>`;
    }
    for(let i = 0; i < 12; i++){
      const a = i / 12 * Math.PI * 2;
      rays += `<path d="M${(146 + 46 * Math.cos(a)).toFixed(1)} ${(60 + 46 * Math.sin(a)).toFixed(1)} L${(146 + 56 * Math.cos(a)).toFixed(1)} ${(60 + 56 * Math.sin(a)).toFixed(1)}"/>`;
    }
    return svg("quad lion", `<g class="pose"><g class="bob">
      ${L.far}
      <g class="tail"><path d="M58 94 C42 100 30 92 29 74" fill="none" stroke="#e9a93a" stroke-width="7" stroke-linecap="round"/><ellipse cx="29" cy="67" rx="7.5" ry="9.5" fill="#c8641f"/></g>
      <g class="torso"><ellipse cx="98" cy="97" rx="46" ry="24" fill="#e9a93a"/><ellipse cx="104" cy="109" rx="30" ry="10" fill="#f8e0a8"/></g>
      ${L.near}
      <g class="head">
        <g class="rays" stroke="#ffcf33" stroke-width="4.5" stroke-linecap="round">${rays}</g>
        <g class="mane" fill="#d8752a">${mane}<circle cx="146" cy="60" r="31"/></g>
        <circle cx="133" cy="41" r="7.5" fill="#e9a93a"/><circle cx="133" cy="41" r="3.6" fill="#f3b39a"/>
        <circle cx="160" cy="38" r="7.5" fill="#e9a93a"/><circle cx="160" cy="38" r="3.6" fill="#f3b39a"/>
        <circle cx="150" cy="62" r="21.5" fill="#f0b448"/>
        <ellipse cx="164" cy="71" rx="13.5" ry="9.5" fill="#fbe7bf"/>
        <g class="maw"><ellipse cx="164" cy="80" rx="7.5" ry="6.5" fill="#7a2626"/><ellipse cx="164" cy="83.5" rx="4.2" ry="2.4" fill="#e86f86"/><path d="M158.5 76.5 l2 2.6 l2 -2.6 M165.5 76.5 l2 2.6 l2 -2.6" fill="#fff"/></g>
        <g class="jaw"><path d="M155 82 Q164 90 173 82 Q164 86 155 82 Z" fill="#fbe7bf"/></g>
        <path d="M157 77 Q164 81.5 171 77" fill="none" stroke="#5a3420" stroke-width="2" stroke-linecap="round"/>
        <path d="M168.5 62.5 L177.5 62.5 L173 68.5 Z" fill="#5a3420" stroke="#5a3420" stroke-width="2" stroke-linejoin="round"/>
        <g class="eyes"><circle cx="148" cy="56" r="5.5" fill="#2b1d14"/><circle cx="150" cy="54" r="1.8" fill="#fff"/><circle cx="161" cy="54" r="5" fill="#2b1d14"/><circle cx="163" cy="52" r="1.6" fill="#fff"/></g>
      </g></g></g>`);
  }

  /* ---------- Einhorn Funkel ---------- */
  function unicorn(){
    const W = "#fdfbff", E = "#e2d9ef";
    const L = legs("#ece6f6", W, "#d9a83a", "#f0c24a", {w: 12, hoof: true, stroke: E});
    return svg("quad unicorn", `<g class="pose"><g class="bob">
      ${L.far}
      <g class="tail" fill="none" stroke-linecap="round">
        <path d="M58 90 C38 84 26 92 20 110" stroke="#ffd66b" stroke-width="6"/>
        <path d="M58 90 C40 88 30 102 26 124" stroke="#6fd3d8" stroke-width="8"/>
        <path d="M58 92 C44 94 38 108 36 128" stroke="#b98ce8" stroke-width="7"/>
        <path d="M58 94 C48 100 46 112 47 130" stroke="#f59ac0" stroke-width="6"/>
      </g>
      <g class="torso"><ellipse cx="98" cy="96" rx="44" ry="23" fill="${W}" stroke="${E}" stroke-width="1.5"/>${star(76, 92, 6, "#ffd66b")}</g>
      ${L.near}
      <g class="head">
        <g class="mane" fill="none" stroke-linecap="round">
          <path d="M140 34 C126 42 118 58 112 76" stroke="#ffd66b" stroke-width="7"/>
          <path d="M144 34 C132 44 127 60 123 82" stroke="#6fd3d8" stroke-width="7.5"/>
          <path d="M148 38 C138 50 134 66 132 88" stroke="#b98ce8" stroke-width="7"/>
        </g>
        <path d="M118 88 C122 68 130 52 140 43 L159 54 C151 64 147 80 143 100 Z" fill="${W}" stroke="${E}" stroke-width="1.5"/>
        <path class="mane-front" d="M152 42 C144 54 140 70 140 90" fill="none" stroke="#f59ac0" stroke-width="6.5" stroke-linecap="round"/>
        <ellipse cx="156" cy="48" rx="17" ry="14" fill="${W}" stroke="${E}" stroke-width="1.5"/>
        <ellipse cx="170" cy="58" rx="11.5" ry="9" fill="${W}" stroke="${E}" stroke-width="1.5"/>
        <circle cx="175.5" cy="56.5" r="1.7" fill="#c3b1dc"/>
        <path d="M166 63 Q170 66 175 63" fill="none" stroke="#c3b1dc" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="160" cy="56" r="4" fill="#f9c4d6"/>
        <path d="M145 40 L147 22 L156 35 Z" fill="${W}" stroke="${E}" stroke-width="1.5"/><path d="M147.5 35 L148.5 27 L152.5 34 Z" fill="#f9c4d6"/>
        <g class="horn"><path d="M156 35 L170 8 L164 38 Z" fill="#f0c24a"/><path d="M158.5 31 L165.5 29 M160.5 24.5 L167 22.5 M163 18 L168.5 16" stroke="#d29a2e" stroke-width="1.6" stroke-linecap="round"/></g>
        <path d="M150 33 C146 38 146 44 150 48" fill="none" stroke="#f59ac0" stroke-width="5" stroke-linecap="round"/>
        <g class="eyes"><circle cx="157.5" cy="45.5" r="4.8" fill="#2b1d3a"/><circle cx="159" cy="44" r="1.6" fill="#fff"/></g>
        <path d="M153 41.5 l-3.2 -2.6 M155 40.2 l-1.4 -3.6" stroke="#2b1d3a" stroke-width="1.4" stroke-linecap="round"/>
        <g class="hornglow"><circle cx="170" cy="8" r="15" fill="#ffe27a" opacity=".55"/><circle cx="170" cy="8" r="7" fill="#fff6c8"/>
          ${star(188, -2, 8, "#ffcf33", "spark s1")}${star(154, -8, 7, "#ffcf33", "spark s2")}${star(192, 20, 6, "#ffcf33", "spark s3")}${star(170, -16, 6, "#f59ac0", "spark s2")}</g>
      </g></g></g>`);
  }

  /* ---------- Rennauto Ferri ---------- */
  function car(){
    const wheel = (cls, cx) => `<g class="wheel ${cls}"><circle cx="${cx}" cy="130" r="16" fill="#2b2b33"/><circle cx="${cx}" cy="130" r="8.5" fill="#c9ced6"/>`
      + `<path d="M${cx} 122.5 L${cx} 137.5 M${cx - 7.5} 130 L${cx + 7.5} 130" stroke="#7d8591" stroke-width="2.6" stroke-linecap="round"/><circle cx="${cx}" cy="130" r="2.4" fill="#7d8591"/></g>`;
    return svg("car", `<g class="pose">
      <g class="beam"><polygon points="188,96 252,74 252,126 188,104" fill="#ffe27a" opacity=".45"/><polygon points="188,98 236,86 236,114 188,102" fill="#fff3b0" opacity=".75"/></g>
      <g class="puffs"><circle class="p1" cx="20" cy="122" r="6" fill="#d5dbe3"/><circle class="p2" cx="12" cy="116" r="4.5" fill="#d5dbe3"/></g>
      <g class="bob">
        <path d="M24 90 L52 90 L52 95 L24 95 Z" fill="#b82c2c"/><rect x="35" y="95" width="5" height="12" fill="#b82c2c"/>
        <path d="M28 118 C28 102 40 95 60 93 L84 72 C90 66 98 63 108 63 L136 63 C146 63 152 67 158 75 L172 92 C186 94 192 102 192 114 L192 124 C192 128 188 130 184 130 L32 130 C29 130 28 126 28 122 Z" fill="#e43b3b"/>
        <path d="M30 104 L191 104 L191 111 L30 111 Z" fill="#ffd34d"/>
        <path d="M92 75 L106 67 L134 67 C142 67 146 71 150 77 L155 92 L88 92 Z" fill="#cfe8ff" stroke="#b82c2c" stroke-width="2"/>
        <g class="eyes"><ellipse cx="114" cy="80" rx="8.5" ry="9.5" fill="#fff"/><circle cx="116.5" cy="81" r="4.8" fill="#22334a"/><circle cx="118" cy="79.3" r="1.6" fill="#fff"/>
          <ellipse cx="138" cy="80" rx="8.5" ry="9.5" fill="#fff"/><circle cx="140.5" cy="81" r="4.8" fill="#22334a"/><circle cx="142" cy="79.3" r="1.6" fill="#fff"/></g>
        <circle cx="64" cy="118" r="9.5" fill="#fff"/><path d="M61.5 114 L65 112 L65 124" fill="none" stroke="#22334a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M168 117 Q178 125 188 116" fill="none" stroke="#7a1c1c" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse class="lamp" cx="185" cy="99" rx="5.5" ry="4.8" fill="#fff3b0" stroke="#b82c2c" stroke-width="1.2"/>
      </g>
      ${wheel("wb", 62)}${wheel("wf", 160)}
    </g>`);
  }

  /* ---------- Drache Frido ---------- */
  function dragon(){
    const M = "#7fd8b0", B = "#dff7d6";
    return svg("dragon", `<g class="pose"><g class="bob">
      <g class="wing wing-far"><g transform="translate(-30 0)"><path d="M104 82 C108 62 114 50 122 42 C130 34 142 26 152 18 C152 30 156 38 162 46 C154 46 148 50 146 58 C140 56 134 60 130 68 C122 66 114 72 108 84 Z" fill="#3a9fc0"/><path d="M122 42 L152 18 M122 42 L162 46 M122 42 L146 58 M122 42 L130 68" stroke="#2a7f9e" stroke-width="2.4" stroke-linecap="round"/></g></g>
      <g class="wind" stroke="#9fd6e6" stroke-width="3" stroke-linecap="round"><path d="M44 66 L18 66"/><path d="M30 88 L2 88"/><path d="M50 116 L22 116"/></g>
      <g class="tail"><path d="M64 98 C46 108 30 102 20 88" fill="none" stroke="${M}" stroke-width="11" stroke-linecap="round"/><path d="M22 90 L6 78 L12 96 Z" fill="#3fb5c9"/></g>
      <g class="dleg dl-back"><rect x="74" y="104" width="12" height="20" rx="6" fill="#6cc8a0"/><ellipse cx="82" cy="124" rx="7" ry="4.5" fill="#6cc8a0"/></g>
      <g class="torso">
        <path d="M70 76 L74 66 L80 74 L86 62 L92 72 L98 60 L104 72" fill="#3fb5c9"/>
        <ellipse cx="96" cy="94" rx="35" ry="23" fill="${M}"/>
        <ellipse cx="101" cy="103" rx="25" ry="12" fill="${B}"/>
        <path d="M86 100 L116 100 M88 106 L114 106" stroke="#c4ebbd" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="dleg dl-front"><rect x="110" y="102" width="12" height="20" rx="6" fill="${M}"/><ellipse cx="119" cy="122" rx="7" ry="4.5" fill="${M}"/></g>
      <g class="head">
        <ellipse cx="122" cy="80" rx="13" ry="17" fill="${M}"/>
        <path d="M130 50 L122 30 L138 46 Z" fill="#f4e6b4"/><path d="M144 47 L142 28 L152 46 Z" fill="#f4e6b4"/>
        <ellipse cx="140" cy="64" rx="22" ry="18" fill="${M}"/>
        <ellipse cx="158" cy="71" rx="15" ry="10.5" fill="${M}"/>
        <g class="maw"><ellipse cx="163" cy="78" rx="8" ry="5.5" fill="#7a2626"/></g>
        <path d="M150 77 Q160 82 171 76" fill="none" stroke="#2f7d62" stroke-width="2" stroke-linecap="round"/>
        <circle cx="164" cy="67" r="1.7" fill="#2f7d62"/><circle cx="169" cy="68" r="1.7" fill="#2f7d62"/>
        <circle cx="132" cy="70" r="4.5" fill="#ffb3c4" opacity=".8"/>
        <g class="eyes"><circle cx="141" cy="58" r="6.5" fill="#1f2d3a"/><circle cx="143" cy="55.5" r="2.2" fill="#fff"/></g>
        <g class="flame"><path d="M168 76 C182 60 204 62 224 70 C208 75 208 81 226 88 C205 93 184 90 168 80 Z" fill="#ff8a1e"/>
          <path d="M170 77 C182 68 198 69 210 73 C200 77 200 80 212 84 C198 87 184 85 170 79 Z" fill="#ffcf33"/>
          <path d="M172 77.5 C180 74 188 74 194 76 C188 78 188 79 194 81 C186 82 178 81 172 78.5 Z" fill="#fff6c2"/></g>
      </g>
      <g class="wing wing-near"><g transform="translate(-28 4)"><path d="M104 82 C108 60 116 48 124 40 C134 30 148 20 160 12 C160 26 164 36 170 46 C160 46 154 50 150 60 C142 58 136 62 132 70 C122 68 114 74 108 86 Z" fill="#4fbfdf"/><path d="M124 40 L160 12 M124 40 L170 46 M124 40 L150 60 M124 40 L132 70" stroke="#2f93b5" stroke-width="2.6" stroke-linecap="round"/><path d="M124 40 L121 33 L127 37 Z" fill="#f4e6b4"/></g></g>
    </g></g>`);
  }

  /* ---------- Fee Feli ---------- */
  function fairy(){
    const S = "#ffdcc6", H = "#f4c95d", D = "#b57be0";
    return svg("fairy", `<g class="pose"><g class="bob">
      <g class="wing wing-far" opacity=".8"><path d="M96 74 C78 44 60 26 46 32 C36 42 52 66 92 80 Z" fill="#cdb8f3"/><path d="M94 84 C72 88 58 104 66 112 C78 116 88 100 96 88 Z" fill="#e3c9f5"/></g>
      <path class="hair-back" d="M100 48 C88 66 84 92 72 106 C88 104 100 88 104 70 Z" fill="${H}"/>
      <g class="fleg fl-back"><path d="M104 118 C102 128 98 134 92 140" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/><ellipse cx="90" cy="141" rx="6" ry="3.6" fill="#9b5fd0"/></g>
      <g class="fleg fl-front"><path d="M112 118 C112 128 110 136 106 144" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/><ellipse cx="104" cy="145" rx="6" ry="3.6" fill="#9b5fd0"/></g>
      <g class="arm-far"><path d="M102 80 C96 88 94 96 96 102" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/></g>
      <path d="M98 84 C92 98 84 110 80 122 C96 130 120 130 134 121 C128 108 122 96 116 84 Z" fill="${D}"/>
      <path d="M80 122 C86 116 92 126 98 120 C104 128 110 118 116 126 C122 118 128 126 134 121 C130 130 86 132 80 122 Z" fill="#e79bd0"/>
      <rect x="98" y="72" width="19" height="17" rx="7" fill="${D}"/>
      ${star(107, 104, 4, "#f7d7f2")}
      <g class="head">
        <circle cx="109" cy="57" r="16.5" fill="${S}"/>
        <path d="M93 54 C92 38 104 32 114 34 C124 36 128 44 124 50 C116 44 104 46 98 58 Z" fill="${H}"/>
        <circle cx="98" cy="40" r="4" fill="#f59ac0"/><circle cx="106" cy="35" r="4" fill="#fff"/><circle cx="115" cy="35" r="4" fill="#f59ac0"/><circle cx="122" cy="40" r="3.6" fill="#fff"/>
        <circle cx="106" cy="35" r="1.4" fill="#ffd66b"/><circle cx="122" cy="40" r="1.3" fill="#ffd66b"/>
        <g class="eyes"><ellipse cx="115" cy="56" rx="3" ry="3.6" fill="#3a2a4a"/><circle cx="116" cy="54.8" r="1.1" fill="#fff"/></g>
        <path d="M117 51.5 l2.6 -2" stroke="#3a2a4a" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="118" cy="63" r="3.2" fill="#f7a8b8" opacity=".75"/>
        <path d="M113 66 Q117 69 121 65.5" fill="none" stroke="#c0566f" stroke-width="1.6" stroke-linecap="round"/>
      </g>
      <g class="arm-wand">
        <path d="M114 78 C122 76 130 72 136 68" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>
        <path d="M136 68 L150 42" stroke="#d6a83a" stroke-width="3" stroke-linecap="round"/>
        <g class="wandglow"><circle cx="151" cy="40" r="13" fill="#ffe27a" opacity=".55"/>${star(171, 32, 5, "#ffcf33", "spark s1")}${star(140, 24, 4.5, "#f59ac0", "spark s2")}${star(166, 54, 4, "#ffcf33", "spark s3")}</g>
        ${star(151, 40, 7.5, "#ffd447", "wand-tip")}
      </g>
      <g class="wing wing-near" opacity=".85"><path d="M100 74 C86 40 72 18 56 22 C44 30 58 60 96 80 Z" fill="#d9c7f7"/><path d="M98 84 C78 92 66 110 76 116 C88 118 96 100 100 88 Z" fill="#edd5f8"/>
        <path d="M96 74 C84 54 72 38 60 30" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/></g>
    </g></g>`);
  }

  window.FIG_SVG = {dog: dog(), lion: lion(), unicorn: unicorn(), car: car(), dragon: dragon(), fairy: fairy()};
})();
