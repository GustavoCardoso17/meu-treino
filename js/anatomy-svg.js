const MUSCLE_LABELS = {
  'peito': 'Peitoral',
  'deltoide-anterior': 'Ombro Anterior',
  'deltoide-lateral': 'Ombro Lateral',
  'deltoide-posterior': 'Posterior de Ombro',
  'biceps': 'Bíceps',
  'triceps': 'Tríceps',
  'antebraco': 'Antebraço',
  'costas-dorsal': 'Costas / Dorsal',
  'trapezio': 'Trapézio',
  'lombar': 'Lombar',
  'abdomen': 'Abdômen / Core',
  'quadriceps': 'Quadríceps',
  'posterior-coxa': 'Posterior de Coxa',
  'gluteos': 'Glúteos',
  'panturrilha': 'Panturrilha'
};

function renderAnatomySVG({ primary = [], secondary = [], interactive = false, selectedMuscle = null } = {}) {
  const cls = (id) => {
    let c = 'muscle-part';
    if (selectedMuscle === id || primary.includes(id)) c += ' muscle-primary';
    else if (secondary.includes(id)) c += ' muscle-secondary';
    return c;
  };
  const clickAttr = (id) => interactive ? `onclick="selectMapMuscle('${id}')"` : '';
  const wrapClass = interactive ? 'muscle-interactive' : '';

  return `
    <div class="grid grid-cols-2 gap-3 ${wrapClass}">
      <div class="bg-[#0F1219] border border-borderSubtle rounded-2xl p-2.5 flex flex-col items-center">
        <span class="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">Frente</span>
        <svg viewBox="0 0 180 340" class="w-full max-w-[140px] h-auto" aria-label="Mapa Corporal Frontal">
          <ellipse cx="90" cy="28" rx="16" ry="20" fill="#1F2533" stroke="#2D3548" stroke-width="1.2"/>
          <rect x="82" y="47" width="16" height="12" rx="4" fill="#1F2533"/>
          <path data-muscle="trapezio" class="${cls('trapezio')}" ${clickAttr('trapezio')} d="M78,56 L58,66 L76,72 Z M102,56 L122,66 L104,72 Z"/>
          <path data-muscle="deltoide-lateral" class="${cls('deltoide-lateral')}" ${clickAttr('deltoide-lateral')} d="M56,66 C45,68 41,79 44,92 L54,88 Z M124,66 C135,68 139,79 136,92 L126,88 Z"/>
          <path data-muscle="deltoide-anterior" class="${cls('deltoide-anterior')}" ${clickAttr('deltoide-anterior')} d="M56,66 L68,72 L62,92 L50,88 Z M124,66 L112,72 L118,92 L130,88 Z"/>
          <path data-muscle="peito" class="${cls('peito')}" ${clickAttr('peito')} d="M68,72 C76,70 86,72 89,78 L89,106 C76,108 65,102 64,90 Z M112,72 C104,70 94,72 91,78 L91,106 C104,108 115,102 116,90 Z"/>
          <path data-muscle="biceps" class="${cls('biceps')}" ${clickAttr('biceps')} d="M48,92 L60,94 L57,132 L45,129 Z M132,92 L120,94 L123,132 L135,129 Z"/>
          <path data-muscle="antebraco" class="${cls('antebraco')}" ${clickAttr('antebraco')} d="M44,132 L56,134 L50,174 L39,171 Z M136,132 L124,134 L130,174 L141,171 Z"/>
          <ellipse cx="43" cy="184" rx="6" ry="9" fill="#1F2533"/>
          <ellipse cx="137" cy="184" rx="6" ry="9" fill="#1F2533"/>
          <path data-muscle="abdomen" class="${cls('abdomen')}" ${clickAttr('abdomen')} d="M72,110 L88,110 L88,125 L73,125 Z M92,110 L108,110 L107,125 L92,125 Z M73,128 L88,128 L88,143 L74,143 Z M92,128 L107,128 L106,143 L92,143 Z M75,146 L88,146 L88,164 L78,162 Z M92,146 L105,146 L102,162 L92,164 Z"/>
          <path data-muscle="abdomen" class="${cls('abdomen')}" ${clickAttr('abdomen')} d="M65,108 L71,111 L73,156 L66,152 Z M115,108 L109,111 L107,156 L114,152 Z"/>
          <path d="M66,158 L114,158 L116,178 L90,186 L64,178 Z" fill="#1F2533"/>
          <path data-muscle="quadriceps" class="${cls('quadriceps')}" ${clickAttr('quadriceps')} d="M64,180 L87,186 L84,250 L66,248 C60,224 60,200 64,180 Z M116,180 L93,186 L96,250 L114,248 C120,224 120,200 116,180 Z"/>
          <ellipse cx="75" cy="256" rx="9" ry="7" fill="#1F2533"/>
          <ellipse cx="105" cy="256" rx="9" ry="7" fill="#1F2533"/>
          <path data-muscle="panturrilha" class="${cls('panturrilha')}" ${clickAttr('panturrilha')} d="M67,264 L82,264 L80,318 L69,318 C64,298 64,280 67,264 Z M113,264 L98,264 L100,318 L111,318 C116,298 116,280 113,264 Z"/>
          <ellipse cx="74" cy="327" rx="9" ry="6" fill="#1F2533"/>
          <ellipse cx="106" cy="327" rx="9" ry="6" fill="#1F2533"/>
        </svg>
      </div>
      <div class="bg-[#0F1219] border border-borderSubtle rounded-2xl p-2.5 flex flex-col items-center">
        <span class="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">Costas</span>
        <svg viewBox="0 0 180 340" class="w-full max-w-[140px] h-auto" aria-label="Mapa Corporal Traseiro">
          <ellipse cx="90" cy="28" rx="16" ry="20" fill="#1F2533" stroke="#2D3548" stroke-width="1.2"/>
          <rect x="82" y="47" width="16" height="10" rx="3" fill="#1F2533"/>
          <path data-muscle="trapezio" class="${cls('trapezio')}" ${clickAttr('trapezio')} d="M81,55 L99,55 L118,70 L90,104 L62,70 Z"/>
          <path data-muscle="deltoide-posterior" class="${cls('deltoide-posterior')}" ${clickAttr('deltoide-posterior')} d="M56,67 L68,74 L62,94 L46,90 C45,78 49,70 56,67 Z M124,67 L112,74 L118,94 L134,90 C135,78 131,70 124,67 Z"/>
          <path data-muscle="costas-dorsal" class="${cls('costas-dorsal')}" ${clickAttr('costas-dorsal')} d="M64,78 L88,106 L88,142 L68,136 C61,118 60,96 64,78 Z M116,78 L92,106 L92,142 L112,136 C119,118 120,96 116,78 Z"/>
          <path data-muscle="lombar" class="${cls('lombar')}" ${clickAttr('lombar')} d="M72,140 L108,140 L106,162 L74,162 Z"/>
          <path data-muscle="triceps" class="${cls('triceps')}" ${clickAttr('triceps')} d="M46,93 L60,96 L56,133 L44,130 Z M134,93 L120,96 L124,133 L136,130 Z"/>
          <path data-muscle="antebraco" class="${cls('antebraco')}" ${clickAttr('antebraco')} d="M43,133 L55,135 L49,174 L39,171 Z M137,133 L125,135 L131,174 L141,171 Z"/>
          <ellipse cx="43" cy="184" rx="6" ry="9" fill="#1F2533"/>
          <ellipse cx="137" cy="184" rx="6" ry="9" fill="#1F2533"/>
          <path data-muscle="gluteos" class="${cls('gluteos')}" ${clickAttr('gluteos')} d="M66,163 L89,165 L89,198 C74,200 63,190 64,176 Z M114,163 L91,165 L91,198 C106,200 117,190 116,176 Z"/>
          <path data-muscle="posterior-coxa" class="${cls('posterior-coxa')}" ${clickAttr('posterior-coxa')} d="M65,198 L87,201 L84,252 L67,250 Z M115,198 L93,201 L96,252 L113,250 Z"/>
          <path data-muscle="panturrilha" class="${cls('panturrilha')}" ${clickAttr('panturrilha')} d="M66,258 L83,258 C86,276 84,296 80,318 L69,318 C64,296 63,276 66,258 Z M114,258 L97,258 C94,276 96,296 100,318 L111,318 C116,296 117,276 114,258 Z"/>
          <ellipse cx="74" cy="327" rx="9" ry="6" fill="#1F2533"/>
          <ellipse cx="106" cy="327" rx="9" ry="6" fill="#1F2533"/>
        </svg>
      </div>
    </div>
  `;
}

function renderExerciseAnimSVG(animType) {
  const figColor = '#334155';
  const equipColor = '#64748B';
  const head = (cx, cy, r = 6.5) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${figColor}"/>`;
  let inner = '';
  switch (animType) {
    case 'bench_flat':
      inner = `<rect x="22" y="76" width="76" height="8" rx="3" fill="${equipColor}"/><rect x="30" y="84" width="6" height="18" rx="2" fill="${equipColor}"/><rect x="84" y="84" width="6" height="18" rx="2" fill="${equipColor}"/>${head(32,68,6)}<rect x="40" y="66" width="38" height="10" rx="5" fill="${figColor}"/><ellipse cx="52" cy="68" rx="10" ry="5" class="target-muscle"/><path d="M78,70 L95,70 L98,96" stroke="${figColor}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><g class="anim-push"><line x1="52" y1="68" x2="52" y2="44" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><line x1="34" y1="43" x2="70" y2="43" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round"/><rect x="31" y="34" width="6" height="18" rx="2" fill="#EF4444"/><rect x="67" y="34" width="6" height="18" rx="2" fill="#EF4444"/></g>`;
      break;
    case 'bench_incline':
      inner = `<line x1="28" y1="54" x2="66" y2="82" stroke="${equipColor}" stroke-width="7" stroke-linecap="round"/><line x1="66" y1="82" x2="90" y2="82" stroke="${equipColor}" stroke-width="7" stroke-linecap="round"/>${head(35,45,6)}<line x1="41" y1="52" x2="68" y2="74" stroke="${figColor}" stroke-width="10" stroke-linecap="round"/><ellipse cx="52" cy="59" rx="9" ry="5" transform="rotate(36 52 59)" class="target-muscle"/><path d="M70,76 L88,78 L93,98" stroke="${figColor}" stroke-width="6" stroke-linecap="round" fill="none"/><g class="anim-incline"><line x1="50" y1="57" x2="64" y2="34" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><rect x="57" y="27" width="14" height="7" rx="2.5" fill="#EF4444"/></g>`;
      break;
    case 'pec_deck':
      inner = `<rect x="54" y="36" width="12" height="54" rx="4" fill="#CBD5E1"/>${head(60,26,7)}<path d="M47,38 L73,38 L69,74 L51,74 Z" fill="${figColor}"/><path d="M50,42 Q60,52 70,42 L68,55 Q60,58 52,55 Z" class="target-muscle"/><path d="M53,74 L48,100 M67,74 L72,100" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><g class="anim-fly-l"><path d="M48,44 L26,48 L32,64" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round" fill="none"/><rect x="23" y="42" width="5" height="22" rx="2" fill="#EF4444"/></g><g class="anim-fly-r"><path d="M72,44 L94,48 L88,64" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round" fill="none"/><rect x="92" y="42" width="5" height="22" rx="2" fill="#EF4444"/></g>`;
      break;
    case 'crossover':
      inner = `<rect x="12" y="14" width="6" height="90" rx="2" fill="${equipColor}"/><rect x="102" y="14" width="6" height="90" rx="2" fill="${equipColor}"/>${head(60,28,6.5)}<path d="M49,38 L71,38 L67,72 L53,72 Z" fill="${figColor}"/><ellipse cx="60" cy="48" rx="10" ry="6" class="target-muscle"/><path d="M55,72 L50,102 M65,72 L70,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><g class="anim-fly-l"><line x1="18" y1="36" x2="36" y2="54" stroke="#94A3B8" stroke-width="2" stroke-dasharray="3 2"/><line x1="50" y1="42" x2="36" y2="54" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="54" r="3.5" fill="#EF4444"/></g><g class="anim-fly-r"><line x1="102" y1="36" x2="84" y2="54" stroke="#94A3B8" stroke-width="2" stroke-dasharray="3 2"/><line x1="70" y1="42" x2="84" y2="54" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><circle cx="84" cy="54" r="3.5" fill="#EF4444"/></g>`;
      break;
    case 'shoulder_press':
      inner = `<rect x="54" y="44" width="12" height="54" rx="4" fill="#CBD5E1"/>${head(60,32,6.5)}<path d="M48,43 L72,43 L68,78 L52,78 Z" fill="${figColor}"/><circle cx="48" cy="45" r="5" class="target-muscle"/><circle cx="72" cy="45" r="5" class="target-muscle"/><path d="M54,78 L48,102 M66,78 L72,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><g class="anim-push"><path d="M48,45 L34,42 L34,30" stroke="${figColor}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M72,45 L86,42 L86,30" stroke="${figColor}" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="26" y="25" width="16" height="6" rx="2" fill="#EF4444"/><rect x="78" y="25" width="16" height="6" rx="2" fill="#EF4444"/></g>`;
      break;
    case 'lateral_cable':
      inner = `<rect x="18" y="16" width="8" height="88" rx="2" fill="${equipColor}"/>${head(62,26,6.5)}<path d="M52,36 L72,36 L68,70 L56,70 Z" fill="${figColor}"/><circle cx="72" cy="40" r="5.5" class="target-muscle"/><path d="M58,70 L54,102 M66,70 L70,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><line x1="52" y1="40" x2="26" y2="54" stroke="${figColor}" stroke-width="4.5" stroke-linecap="round"/><g class="anim-raise-r" style="transform-origin:72px 40px;"><line x1="72" y1="40" x2="76" y2="72" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><line x1="26" y1="88" x2="76" y2="72" stroke="#94A3B8" stroke-width="2"/><circle cx="76" cy="72" r="4" fill="#EF4444"/></g>`;
      break;
    case 'lateral_db':
      inner = `${head(60,26,6.5)}<path d="M50,36 L70,36 L66,70 L54,70 Z" fill="${figColor}"/><circle cx="49" cy="40" r="5" class="target-muscle"/><circle cx="71" cy="40" r="5" class="target-muscle"/><path d="M56,70 L52,102 M64,70 L68,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><g class="anim-raise-l" style="transform-origin:49px 40px;"><line x1="49" y1="40" x2="42" y2="72" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><rect x="36" y="70" width="12" height="5" rx="2" fill="#EF4444"/></g><g class="anim-raise-r" style="transform-origin:71px 40px;"><line x1="71" y1="40" x2="78" y2="72" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><rect x="72" y="70" width="12" height="5" rx="2" fill="#EF4444"/></g>`;
      break;
    case 'triceps_rope':
      inner = `<rect x="86" y="12" width="8" height="92" rx="2" fill="${equipColor}"/>${head(46,28,6.5)}<path d="M42,38 L54,38 L52,70 L42,70 Z" fill="${figColor}"/><path d="M44,70 L40,102 M50,70 L54,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><line x1="48" y1="42" x2="56" y2="54" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><ellipse cx="48" cy="48" rx="4" ry="7" class="target-muscle"/><g class="anim-triceps" style="transform-origin:56px 54px;"><line x1="56" y1="54" x2="74" y2="48" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><line x1="86" y1="20" x2="74" y2="48" stroke="#94A3B8" stroke-width="2"/><circle cx="74" cy="48" r="4" fill="#EF4444"/></g>`;
      break;
    case 'lat_pulldown':
      inner = `<line x1="20" y1="14" x2="100" y2="14" stroke="${equipColor}" stroke-width="5" stroke-linecap="round"/><rect x="44" y="76" width="32" height="6" rx="2" fill="${equipColor}"/>${head(60,42,6)}<path d="M48,50 L72,50 L66,76 L54,76 Z" fill="${figColor}"/><path d="M49,52 L60,68 L71,52 L67,72 L53,72 Z" class="target-muscle"/><path d="M55,76 L50,100 M65,76 L70,100" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><g class="anim-pulldown"><line x1="26" y1="26" x2="94" y2="26" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/><circle cx="26" cy="26" r="3.5" fill="#EF4444"/><circle cx="94" cy="26" r="3.5" fill="#EF4444"/><path d="M49,52 L34,38 L30,26 M71,52 L86,38 L90,26" stroke="${figColor}" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>`;
      break;
    case 'bent_row':
      inner = `<path d="M42,66 L48,84 L44,102 M48,66 L54,84 L52,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round" fill="none"/><line x1="45" y1="66" x2="78" y2="44" stroke="${figColor}" stroke-width="11" stroke-linecap="round"/><ellipse cx="62" cy="54" rx="12" ry="6" transform="rotate(-33 62 54)" class="target-muscle"/>${head(86,38,6.5)}<g class="anim-row-v"><line x1="72" y1="50" x2="72" y2="82" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><circle cx="72" cy="84" r="9" fill="#EF4444"/><circle cx="72" cy="84" r="3" fill="#FFFFFF"/></g>`;
      break;
    case 'seated_row':
      inner = `<rect x="20" y="78" width="52" height="6" rx="2" fill="${equipColor}"/><rect x="94" y="20" width="8" height="82" rx="2" fill="${equipColor}"/>${head(42,34,6.5)}<line x1="42" y1="44" x2="42" y2="74" stroke="${figColor}" stroke-width="10" stroke-linecap="round"/><ellipse cx="40" cy="56" rx="5" ry="11" class="target-muscle"/><path d="M44,74 L74,74 L84,84" stroke="${figColor}" stroke-width="6" stroke-linecap="round" fill="none"/><g class="anim-row-h"><line x1="46" y1="52" x2="74" y2="56" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><line x1="74" y1="56" x2="94" y2="56" stroke="#94A3B8" stroke-width="2"/><polygon points="72,51 78,56 72,61" fill="#EF4444"/></g>`;
      break;
    case 'face_pull':
      inner = `<rect x="18" y="14" width="8" height="90" rx="2" fill="${equipColor}"/>${head(76,32,6.5)}<path d="M70,42 L82,42 L80,74 L70,74 Z" fill="${figColor}"/><circle cx="74" cy="46" r="5.5" class="target-muscle"/><path d="M72,74 L68,102 M78,74 L84,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><g class="anim-facepull"><line x1="26" y1="34" x2="54" y2="36" stroke="#94A3B8" stroke-width="2"/><line x1="72" y1="44" x2="54" y2="36" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><circle cx="54" cy="36" r="4" fill="#EF4444"/></g>`;
      break;
    case 'shrug':
      inner = `${head(60,26,6.5)}<path d="M52,38 L68,38 L66,72 L54,72 Z" fill="${figColor}"/><path d="M56,72 L53,102 M64,72 L67,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><g class="anim-shrug"><polygon points="54,34 66,34 74,42 46,42" class="target-muscle"/><line x1="47" y1="42" x2="44" y2="74" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><line x1="73" y1="42" x2="76" y2="74" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><rect x="37" y="72" width="14" height="6" rx="2" fill="#EF4444"/><rect x="69" y="72" width="14" height="6" rx="2" fill="#EF4444"/></g>`;
      break;
    case 'biceps_curl':
      inner = `${head(50,26,6.5)}<path d="M44,36 L58,36 L56,70 L46,70 Z" fill="${figColor}"/><path d="M48,70 L46,102 M54,70 L56,102" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><line x1="53" y1="40" x2="54" y2="56" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><ellipse cx="56" cy="48" rx="4.5" ry="7" class="target-muscle"/><g class="anim-curl" style="transform-origin:54px 56px;"><line x1="54" y1="56" x2="56" y2="76" stroke="${figColor}" stroke-width="5" stroke-linecap="round"/><circle cx="57" cy="77" r="5" fill="#EF4444"/></g>`;
      break;
    case 'incline_curl':
      inner = `<line x1="30" y1="50" x2="64" y2="80" stroke="${equipColor}" stroke-width="7" stroke-linecap="round"/><line x1="64" y1="80" x2="86" y2="80" stroke="${equipColor}" stroke-width="7" stroke-linecap="round"/>${head(38,42,6)}<line x1="43" y1="49" x2="64" y2="72" stroke="${figColor}" stroke-width="9" stroke-linecap="round"/><path d="M66,74 L84,76 L88,98" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round" fill="none"/><line x1="48" y1="54" x2="50" y2="70" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/><ellipse cx="52" cy="62" rx="4" ry="6.5" class="target-muscle"/><g class="anim-curl" style="transform-origin:50px 70px;"><line x1="50" y1="70" x2="52" y2="88" stroke="${figColor}" stroke-width="4.5" stroke-linecap="round"/><circle cx="52" cy="89" r="4.5" fill="#EF4444"/></g>`;
      break;
    case 'squat':
      inner = `<line x1="22" y1="102" x2="98" y2="102" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round"/><g class="anim-squat"><line x1="26" y1="34" x2="94" y2="34" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round"/><rect x="24" y="26" width="6" height="16" rx="2" fill="#EF4444"/><rect x="90" y="26" width="6" height="16" rx="2" fill="#EF4444"/>${head(60,24,6.5)}<path d="M51,34 L69,34 L67,62 L53,62 Z" fill="${figColor}"/><path d="M54,62 L44,82 L50,98 M66,62 L76,82 L70,98" stroke="${figColor}" stroke-width="6.5" stroke-linecap="round" fill="none"/><ellipse cx="49" cy="72" rx="5" ry="10" transform="rotate(24 49 72)" class="target-muscle"/><ellipse cx="71" cy="72" rx="5" ry="10" transform="rotate(-24 71 72)" class="target-muscle"/></g>`;
      break;
    case 'leg_press':
      inner = `<line x1="22" y1="54" x2="50" y2="84" stroke="${equipColor}" stroke-width="7" stroke-linecap="round"/><line x1="50" y1="84" x2="72" y2="84" stroke="${equipColor}" stroke-width="7" stroke-linecap="round"/>${head(28,48,6)}<line x1="34" y1="55" x2="54" y2="77" stroke="${figColor}" stroke-width="9" stroke-linecap="round"/><g class="anim-legpress"><path d="M56,77 L68,54 L84,42" stroke="${figColor}" stroke-width="6.5" stroke-linecap="round" fill="none"/><ellipse cx="62" cy="65" rx="5" ry="11" transform="rotate(28 62 65)" class="target-muscle"/><line x1="78" y1="26" x2="96" y2="48" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/><circle cx="92" cy="30" r="6" fill="#EF4444"/></g>`;
      break;
    case 'leg_extension':
      inner = `<rect x="28" y="34" width="8" height="42" rx="3" fill="${equipColor}"/><rect x="28" y="70" width="42" height="8" rx="3" fill="${equipColor}"/>${head(42,30,6.5)}<line x1="42" y1="40" x2="42" y2="66" stroke="${figColor}" stroke-width="10" stroke-linecap="round"/><line x1="44" y1="66" x2="64" y2="66" stroke="${figColor}" stroke-width="8" stroke-linecap="round"/><ellipse cx="55" cy="64" rx="10" ry="4.5" class="target-muscle"/><g class="anim-legext" style="transform-origin:64px 66px;"><line x1="64" y1="66" x2="64" y2="94" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><circle cx="71" cy="88" r="5" fill="#EF4444"/></g>`;
      break;
    case 'leg_curl':
      inner = `<rect x="28" y="34" width="8" height="42" rx="3" fill="${equipColor}"/><rect x="28" y="70" width="42" height="8" rx="3" fill="${equipColor}"/>${head(42,30,6.5)}<line x1="42" y1="40" x2="42" y2="66" stroke="${figColor}" stroke-width="10" stroke-linecap="round"/><line x1="44" y1="66" x2="64" y2="66" stroke="${figColor}" stroke-width="8" stroke-linecap="round"/><ellipse cx="55" cy="70" rx="10" ry="4.5" class="target-muscle"/><g class="anim-legcurl" style="transform-origin:64px 66px;"><line x1="64" y1="66" x2="90" y2="68" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><circle cx="84" cy="74" r="5" fill="#EF4444"/></g>`;
      break;
    case 'calf_raise':
      inner = `<rect x="36" y="94" width="48" height="8" rx="2" fill="${equipColor}"/><g class="anim-calf">${head(60,22,6.5)}<path d="M52,32 L68,32 L66,62 L54,62 Z" fill="${figColor}"/><line x1="56" y1="62" x2="56" y2="92" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><line x1="64" y1="62" x2="64" y2="92" stroke="${figColor}" stroke-width="6" stroke-linecap="round"/><ellipse cx="54" cy="80" rx="4" ry="8" class="target-muscle"/><ellipse cx="66" cy="80" rx="4" ry="8" class="target-muscle"/></g>`;
      break;
    case 'stiff':
      inner = `<line x1="54" y1="64" x2="52" y2="100" stroke="${figColor}" stroke-width="6.5" stroke-linecap="round"/><line x1="62" y1="64" x2="60" y2="100" stroke="${figColor}" stroke-width="6.5" stroke-linecap="round"/><ellipse cx="51" cy="78" rx="4.5" ry="11" class="target-muscle"/><circle cx="53" cy="65" r="5.5" class="target-muscle"/><g class="anim-hinge" style="transform-origin:56px 64px;"><line x1="56" y1="64" x2="56" y2="34" stroke="${figColor}" stroke-width="10" stroke-linecap="round"/>${head(56,24,6)}<line x1="58" y1="38" x2="66" y2="66" stroke="${figColor}" stroke-width="4.5" stroke-linecap="round"/><circle cx="67" cy="69" r="6" fill="#EF4444"/></g>`;
      break;
    case 'lunge':
      inner = `<line x1="18" y1="102" x2="102" y2="102" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round"/><g class="anim-squat">${head(58,24,6.5)}<line x1="58" y1="34" x2="58" y2="62" stroke="${figColor}" stroke-width="10" stroke-linecap="round"/><path d="M60,62 L78,74 L78,98" stroke="${figColor}" stroke-width="6.5" stroke-linecap="round" fill="none"/><ellipse cx="70" cy="67" rx="9" ry="5" transform="rotate(28 70 67)" class="target-muscle"/><path d="M56,62 L42,78 L34,94" stroke="${figColor}" stroke-width="6" stroke-linecap="round" fill="none"/><line x1="58" y1="40" x2="58" y2="68" stroke="${figColor}" stroke-width="4.5" stroke-linecap="round"/><rect x="52" y="66" width="12" height="5" rx="2" fill="#EF4444"/></g>`;
      break;
    default:
      inner = `${head(60,28,6.5)}<rect x="52" y="38" width="16" height="32" rx="6" fill="${figColor}"/><circle cx="60" cy="50" r="6" class="target-muscle"/><path d="M55,70 L52,100 M65,70 L68,100" stroke="${figColor}" stroke-width="5.5" stroke-linecap="round"/>`;
  }
  return `<svg viewBox="0 0 120 112" class="w-full h-full" xmlns="http://www.w3.org/2000/svg"><rect width="120" height="112" fill="#FFFFFF"/>${inner}</svg>`;
}
