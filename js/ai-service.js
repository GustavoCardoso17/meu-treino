// Serviço de IA para identificar músculos, dicas e link de GIF de qualquer exercício novo.
// Suporta Google Gemini API (gratuita no Google AI Studio) + fallback inteligente local offline.

const VALID_MUSCLES = Object.keys(MUSCLE_LABELS);

function localSmartAnalyze(exerciseName) {
  const n = exerciseName.toLowerCase();
  let primary = ['peito'];
  let secondary = ['triceps'];
  let anim = 'bench_flat';
  let gifSearch = `${exerciseName} fitnessprogramer gif`;

  if (/(supino|crucifixo|voador|peck|crossover|flexao|flexão)/.test(n)) {
    primary = ['peito'];
    secondary = ['deltoide-anterior', 'triceps'];
    anim = /inclinad/.test(n) ? 'bench_incline' : (/cross/.test(n) ? 'crossover' : (/voador|peck|crucifixo/.test(n) ? 'pec_deck' : 'bench_flat'));
  } else if (/(puxada|pulldown|barra fixa|remada|serrote|pullover)/.test(n)) {
    primary = ['costas-dorsal'];
    secondary = ['biceps', 'deltoide-posterior', 'antebraco'];
    anim = /puxada|pulldown|barra fixa/.test(n) ? 'lat_pulldown' : (/baixa|sentada/.test(n) ? 'seated_row' : 'bent_row');
  } else if (/(face pull|posterior|inverso)/.test(n)) {
    primary = ['deltoide-posterior'];
    secondary = ['trapezio', 'costas-dorsal'];
    anim = 'face_pull';
  } else if (/(elevação lateral|elevacao lateral)/.test(n)) {
    primary = ['deltoide-lateral'];
    secondary = ['trapezio'];
    anim = /polia|cabo/.test(n) ? 'lateral_cable' : 'lateral_db';
  } else if (/(desenvolvimento|elevação frontal|elevacao frontal|militar)/.test(n)) {
    primary = ['deltoide-anterior', 'deltoide-lateral'];
    secondary = ['triceps', 'trapezio'];
    anim = 'shoulder_press';
  } else if (/(encolhimento|trapézio|trapezio)/.test(n)) {
    primary = ['trapezio'];
    secondary = ['antebraco'];
    anim = 'shrug';
  } else if (/(rosca|bíceps|biceps|scott)/.test(n)) {
    primary = /martelo/.test(n) ? ['biceps', 'antebraco'] : ['biceps'];
    secondary = /martelo/.test(n) ? [] : ['antebraco'];
    anim = /45|inclinad/.test(n) ? 'incline_curl' : 'biceps_curl';
  } else if (/(tríceps|triceps|testa|francês|frances|corda|pulley)/.test(n)) {
    primary = ['triceps'];
    secondary = ['antebraco'];
    anim = 'triceps_rope';
  } else if (/(agachamento|hack|leg press|extensora)/.test(n)) {
    primary = ['quadriceps'];
    secondary = /extensora/.test(n) ? [] : ['gluteos', 'posterior-coxa'];
    anim = /leg press/.test(n) ? 'leg_press' : (/extensora/.test(n) ? 'leg_extension' : 'squat');
  } else if (/(stiff|terra|levantamento|elevação pélvica|elevacao pelvica|hip thrust)/.test(n)) {
    primary = /pélvica|pelvica|hip/.test(n) ? ['gluteos'] : ['posterior-coxa', 'gluteos'];
    secondary = ['lombar', 'antebraco'];
    anim = 'stiff';
  } else if (/(flexora|mesa|cadeira flexora)/.test(n)) {
    primary = ['posterior-coxa'];
    secondary = ['panturrilha', 'gluteos'];
    anim = 'leg_curl';
  } else if (/(afundo|búlgaro|bulgaro|passada|avanço|avanco)/.test(n)) {
    primary = ['gluteos', 'quadriceps'];
    secondary = ['posterior-coxa', 'abdomen'];
    anim = 'lunge';
  } else if (/(panturrilha|gêmeos|gemeos|soleo|sóleo)/.test(n)) {
    primary = ['panturrilha'];
    secondary = [];
    anim = 'calf_raise';
  } else if (/(abdom|prancha|infra|supra|oblíquo|obliquo|core)/.test(n)) {
    primary = ['abdomen'];
    secondary = ['lombar'];
    anim = 'squat';
  } else if (/(lombar|hiperextensão|hiperextensao|bom dia)/.test(n)) {
    primary = ['lombar'];
    secondary = ['gluteos', 'posterior-coxa'];
    anim = 'stiff';
  }

  return {
    primary,
    secondary,
    anim,
    gifSearch,
    videoSearchQuery: `execucao correta ${exerciseName}`,
    tips: [
      `Postura inicial: Ajuste o aparelho/base com coluna neutra e abdômen firme para "${exerciseName}".`,
      `Execução: Movimento controlado focando no músculo alvo (${primary.map(m => MUSCLE_LABELS[m]).join(', ')}).`,
      'Erro a evitar: Usar carga excessiva e perder a amplitude ou dar impulso com o corpo.'
    ],
    source: 'local'
  };
}

async function analyzeExerciseWithAI(exerciseName, apiKey) {
  const key = (apiKey || '').trim();
  if (!key) {
    return localSmartAnalyze(exerciseName);
  }

  const prompt = `Você é um personal trainer especialista em biomecânica. Analise o exercício de musculação: "${exerciseName}".
Responda SOMENTE em JSON válido (sem markdown, sem crases) com exatamente este formato:
{
  "primary": ["id_do_musculo"],
  "secondary": ["id_do_musculo"],
  "gifSearch": "english exercise name fitnessprogramer gif",
  "videoSearchQuery": "execucao correta ${exerciseName}",
  "anim": "bench_flat",
  "tips": [
    "Postura inicial: ...",
    "Execução: ...",
    "Erro a evitar: ..."
  ]
}
Use APENAS estes IDs válidos em primary e secondary: ${VALID_MUSCLES.join(', ')}.
Use APENAS um destes valores em anim: bench_flat, bench_incline, pec_deck, crossover, shoulder_press, lateral_cable, lateral_db, triceps_rope, lat_pulldown, bent_row, seated_row, face_pull, shrug, biceps_curl, incline_curl, squat, leg_press, leg_extension, leg_curl, calf_raise, stiff, lunge.`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    const primary = (parsed.primary || []).filter(m => VALID_MUSCLES.includes(m));
    const secondary = (parsed.secondary || []).filter(m => VALID_MUSCLES.includes(m) && !primary.includes(m));

    if (primary.length === 0) return localSmartAnalyze(exerciseName);

    return {
      primary,
      secondary,
      gifSearch: parsed.gifSearch || `${exerciseName} fitnessprogramer gif`,
      videoSearchQuery: parsed.videoSearchQuery || `execucao correta ${exerciseName}`,
      anim: parsed.anim || 'bench_flat',
      tips: Array.isArray(parsed.tips) && parsed.tips.length === 3
        ? parsed.tips
        : localSmartAnalyze(exerciseName).tips,
      source: 'gemini'
    };
  } catch (err) {
    console.warn('Falha na API Gemini, usando análise local:', err);
    const fallback = localSmartAnalyze(exerciseName);
    fallback.aiError = true;
    return fallback;
  }
}
