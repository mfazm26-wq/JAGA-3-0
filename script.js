
'use strict';

const $ = (id) => document.getElementById(id);
const STORE = 'jaga-3-progress-v3';

const initial = {
  score: 0,
  actions: [],
  challenges: [],
  theme: 'light',
  reflection: '',
  prayer: {},
  notified: []
};

let state;

try {
  state = {
    ...initial,
    ...JSON.parse(localStorage.getItem(STORE) || '{}')
  };
} catch {
  state = { ...initial };
}

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch (error) {
    console.warn('Penyimpanan tidak tersedia:', error);
  }
  renderStats();
}

function toast(message) {
  const el = $('toast');
  if (!el) return;

  el.textContent = message;
  el.classList.add('show');

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    el.classList.remove('show');
  }, 2600);
}

function award(key, points = 10) {
  if (state.actions.includes(key)) return false;

  state.actions.push(key);
  state.score += points;
  save();

  toast(`Bagus! Kamu memperoleh ${points} poin.`);
  return true;
}

function go(page) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.toggle('active', p.id === page);
  });

  document.querySelectorAll('[data-page]').forEach(b => {
    b.classList.toggle('active', b.dataset.page === page);
  });

  $('mobileNav')?.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('[data-page]').forEach(b => {
  b.addEventListener('click', () => go(b.dataset.page));
});

document.querySelectorAll('[data-go]').forEach(b => {
  b.addEventListener('click', () => go(b.dataset.go));
});

$('mobileToggle')?.addEventListener('click', () => {
  $('mobileNav').classList.toggle('open');
});

function renderStats() {
  $('totalScore').textContent = state.score;
  $('practiceScore').textContent = state.score;
  $('completedActions').textContent =
    state.actions.length + state.challenges.length;
  $('badgeCount').textContent = badges().filter(b => b.ok).length;

  renderBadges();
}

function badges() {
  return [
    {
      name: 'Langkah Pertama',
      icon: 'footprints',
      ok: state.actions.length >= 1
    },
    {
      name: 'Penjaga Kata',
      icon: 'message-circle-heart',
      ok: state.actions.includes('rewrite')
    },
    {
      name: 'Pencari Kebenaran',
      icon: 'search-check',
      ok: state.actions.includes('tabayyun')
    },
    {
      name: 'Konsisten Berbuat Baik',
      icon: 'calendar-check',
      ok: state.challenges.length >= 7
    },
    {
      name: 'Teladan Digital',
      icon: 'award',
      ok: state.score >= 100
    }
  ];
}

function renderBadges() {
  const el = $('badgeList');
  if (!el) return;

  el.innerHTML = badges().map(b => `
    <div class="badge-item ${b.ok ? '' : 'locked'}">
      <i data-lucide="${b.icon}"></i>
      <span>${b.name} ${b.ok ? '✓' : '🔒'}</span>
    </div>
  `).join('');

  icons();
}

function icons() {
  if (window.lucide) window.lucide.createIcons();
}

/* MODE GELAP */
$('themeToggle')?.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';

  document.body.classList.toggle(
    'dark',
    state.theme === 'dark'
  );

  save();

  $('themeToggle').innerHTML =
    state.theme === 'dark'
      ? '<i data-lucide="sun"></i>'
      : '<i data-lucide="moon"></i>';

  icons();
});

if (state.theme === 'dark') {
  document.body.classList.add('dark');
  $('themeToggle').innerHTML = '<i data-lucide="sun"></i>';
}

/* CEK SEBELUM POSTING */
const riskWords = [
  'aib',
  'memalukan',
  'jelek',
  'bodoh',
  'hina',
  'sebar',
  'bongkar',
  'rahasia',
  'perselingkuhan',
  'miskin',
  'aibnya'
];

$('checkPostBtn')?.addEventListener('click', () => {
  const text = $('postText').value.trim();

  if (!text) {
    toast('Tuliskan konten terlebih dahulu.');
    return;
  }

  const lower = text.toLowerCase();

  const found = [
    ...new Set(riskWords.filter(w => lower.includes(w)))
  ];

  if (found.length) {
    $('postResult').innerHTML = `
      <div class="result-box warning">
        <b>Perlu ditinjau kembali.</b>
        <p>Kami menemukan kata yang mungkin perlu diperhatikan:
        ${found.join(', ')}.</p>
        <p>Pastikan konten tidak membuka privasi, mempermalukan,
        atau menyebarkan informasi yang belum terverifikasi.</p>
      </div>
    `;
  } else {
    $('postResult').innerHTML = `
      <div class="result-box">
        <b>Tidak ditemukan kata pemicu pada pemeriksaan sederhana.</b>
        <p>Ini bukan jaminan konten aman. Periksa kembali konteks,
        izin, fakta, dan dampaknya terhadap orang lain.</p>
      </div>
    `;
  }

  award('check-post', 5);
});

/* PERBAIKI KOMENTAR */
$('rewriteBtn')?.addEventListener('click', () => {
  let text = $('commentText').value.trim();

  if (!text) {
    toast('Masukkan komentar terlebih dahulu.');
    return;
  }

  let clean = text.replace(
    /\b(anjing|bangsat|tolol|bodoh|goblok|idiot)\b/gi,
    'kurang tepat'
  );

  clean = clean
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?');

  let first =
    clean.charAt(0).toUpperCase() + clean.slice(1);

  if (!/[.!?]$/.test(first)) first += '.';

  const polite =
    /menurut saya|mohon|tolong|saya memahami|terima kasih/i.test(first)
      ? first
      : `Menurut saya, ${first.charAt(0).toLowerCase() + first.slice(1)}`;

  $('rewriteResult').innerHTML = `
    <div class="result-box">
      <b>Alternatif komentar yang lebih santun:</b>
      <p id="rewrittenText"></p>
      <button class="btn secondary" id="copyRewrite">
        Salin komentar
      </button>
    </div>
  `;

  $('rewrittenText').textContent = polite;

  $('copyRewrite').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(polite);
      toast('Komentar disalin.');
    } catch {
      toast('Salin teks secara manual.');
    }
  });

  award('rewrite', 10);
});

/* LATIHAN TABAYYUN */
$('tabayyunDone')?.addEventListener('click', () => {
  const v = document.querySelector(
    'input[name="tabayyun"]:checked'
  );

  if (!v) {
    toast('Pilih salah satu jawaban.');
    return;
  }

  const ok = v.value === 'b';

  $('tabayyunResult').innerHTML = `
    <div class="result-box ${ok ? '' : 'warning'}">
      <b>${ok ? 'Benar!' : 'Belum tepat.'}</b>
      <p>
        ${
          ok
            ? 'Sikap tabayyun mengajarkan kita untuk memeriksa informasi dan tidak ikut menyebarkan hal yang dapat merugikan orang lain.'
            : 'Pilih tindakan yang menjaga privasi dan tidak menyebarkan informasi sebelum jelas kebenaran serta konteksnya.'
        }
      </p>
    </div>
  `;

  if (ok) award('tabayyun', 10);
});

/* SIMULASI KEJADIAN */
const scenarios = [
  {
    q: 'Teman mengirim tangkapan layar percakapan pribadi seseorang ke grup. Apa tindakan terbaik?',
    a: [
      'Meneruskan ke grup lain.',
      'Tidak ikut menyebarkan dan mengingatkan teman untuk menghormati privasi.',
      'Mengunggahnya ke status.'
    ],
    correct: 1,
    why: 'Menghormati privasi berarti tidak meneruskan percakapan pribadi tanpa izin.'
  },
  {
    q: 'Kamu melihat kabar buruk tentang seseorang yang belum jelas sumbernya.',
    a: [
      'Langsung membagikannya.',
      'Menambahkan komentar yang memperkeruh suasana.',
      'Memeriksa sumber dan tidak menyebarkannya sebelum jelas.'
    ],
    correct: 2,
    why: 'Tabayyun mengajarkan kita memeriksa informasi sebelum mempercayai atau menyebarkannya.'
  },
  {
    q: 'Seseorang menjadi sasaran komentar yang mempermalukan.',
    a: [
      'Ikut mengejek.',
      'Tidak ikut menyebarkan, mendukung dengan baik, dan melaporkan konten yang melanggar.',
      'Menyimpan lalu menyebarkan ulang.'
    ],
    correct: 1,
    why: 'Dukungan yang baik tidak memperluas penyebaran konten yang merugikan.'
  }
];

let scenarioIndex = 0;

function renderScenario() {
  const s = scenarios[scenarioIndex];

  $('scenarioContainer').innerHTML = `
    <div class="scenario-card">
      <small>Situasi ${scenarioIndex + 1} dari ${scenarios.length}</small>
      <h3>${s.q}</h3>
      <div class="scenario-options">
        ${s.a.map((a, i) => `
          <button data-answer="${i}">
            ${String.fromCharCode(65 + i)}. ${a}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  document.querySelectorAll('[data-answer]').forEach(b => {
    b.addEventListener('click', () => {
      const ok = Number(b.dataset.answer) === s.correct;

      $('scenarioResult').innerHTML = `
        <div class="result-box ${ok ? '' : 'warning'}">
          <b>${ok ? 'Pilihan tepat!' : 'Coba pikirkan kembali.'}</b>
          <p>${s.why}</p>
        </div>
      `;

      if (ok) award(`scenario-${scenarioIndex}`, 10);
    });
  });
}

$('nextScenario')?.addEventListener('click', () => {
  scenarioIndex = (scenarioIndex + 1) % scenarios.length;
  $('scenarioResult').innerHTML = '';
  renderScenario();
});

/* TANTANGAN 7 HARI */
const challenges = [
  'Tidak membagikan informasi pribadi orang lain tanpa izin.',
  'Memeriksa kebenaran informasi sebelum membagikannya.',
  'Menghindari komentar yang menghina atau merendahkan.',
  'Tidak meneruskan tangkapan layar percakapan pribadi.',
  'Menggunakan bahasa yang santun saat berbeda pendapat.',
  'Memberi dukungan kepada orang yang dirugikan.',
  'Mengingatkan teman dengan cara yang baik untuk menjaga privasi.'
];

function renderChallenges() {
  const el = $('challengeList');
  if (!el) return;

  el.innerHTML = challenges.map((c, i) => `
    <label class="challenge-item">
      <input
        type="checkbox"
        data-challenge="${i}"
        ${state.challenges.includes(i) ? 'checked' : ''}
      >
      <span>Hari ${i + 1}: ${c}</span>
    </label>
  `).join('');

  document.querySelectorAll('[data-challenge]').forEach(box => {
    box.addEventListener('change', () => {
      const n = Number(box.dataset.challenge);

      if (box.checked && !state.challenges.includes(n)) {
        state.challenges.push(n);
        state.score += 10;
      } else if (
        !box.checked &&
        state.challenges.includes(n)
      ) {
        state.challenges = state.challenges.filter(x => x !== n);
        state.score = Math.max(0, state.score - 10);
      }

      save();
      renderChallenges();
    });
  });

  const count = state.challenges.length;

  $('challengeProgressText').textContent = `${count}/7 hari`;
  $('challengeProgressBar').style.width = `${count / 7 * 100}%`;
}

/* ATUR ULANG PROGRES */
$('resetProgress')?.addEventListener('click', () => {
  if (!confirm('Yakin ingin mengatur ulang skor dan seluruh progres?')) {
    return;
  }

  state.score = 0;
  state.actions = [];
  state.challenges = [];

  save();
  renderChallenges();
  toast('Progres berhasil diatur ulang.');
});

/* MATERI PEMBELAJARAN */
const topics = {
  etika: {
    title: 'Etika Digital',
    text: 'Etika digital adalah prinsip bersikap bertanggung jawab, sopan, dan menghormati hak orang lain saat menggunakan teknologi.',
    points: [
      'Pikirkan dampak sebelum mengunggah.',
      'Hormati privasi dan persetujuan orang lain.',
      'Gunakan bahasa yang santun.',
      'Jangan ikut menyebarkan kabar yang belum jelas.'
    ]
  },

  ghibah: {
    title: 'Menjaga Aib dan Menghindari Ghibah',
    text: 'Dalam QS Al-Hujurat ayat 12, umat Islam diingatkan untuk menjauhi ghibah. Di media sosial, membicarakan kekurangan orang lain atau menyebarkan hal pribadi dapat melukai kehormatan.',
    points: [
      'Jangan menyebarkan rahasia atau percakapan pribadi.',
      'Hindari unggahan yang mempermalukan orang.',
      'Pikirkan apakah informasi perlu dibagikan dan apakah ada izin.'
    ]
  },

  korban: {
    title: 'Mendukung Orang yang Dirugikan',
    text: 'Ketika seseorang mengalami penyebaran informasi pribadi, jangan memperluas penyebarannya. Tunjukkan empati dan dukung langkah yang aman.',
    points: [
      'Jangan meneruskan atau mengomentari konten yang merugikan.',
      'Dengarkan dan dukung tanpa menyalahkan korban.',
      'Gunakan fitur pelaporan platform jika diperlukan.',
      'Ajak mencari bantuan orang tepercaya bila situasi mengganggu keselamatan atau kenyamanan.'
    ]
  },

  tabayyun: {
    title: 'Nilai Tabayyun',
    text: 'QS Al-Hujurat ayat 6 mengajarkan pentingnya memeriksa berita agar tidak merugikan orang lain karena ketidaktahuan.',
    points: [
      'Periksa sumber dan konteks informasi.',
      'Bandingkan dengan sumber tepercaya.',
      'Jangan menyebarkan informasi yang belum terverifikasi.',
      'Bedakan fakta, opini, dan dugaan.'
    ]
  }
};

document.querySelectorAll('[data-topic]').forEach(b => {
  b.addEventListener('click', () => {
    const t = topics[b.dataset.topic];

    $('topicPanel').innerHTML = `
      <h3>${t.title}</h3>
      <p>${t.text}</p>
      <ul>${t.points.map(p => `<li>${p}</li>`).join('')}</ul>
    `;

    award(`topic-${b.dataset.topic}`, 5);
  });
});

/* REFLEKSI DIRI */
$('reflectionText').value = state.reflection || '';

$('saveReflection')?.addEventListener('click', () => {
  const t = $('reflectionText').value.trim();

  if (!t) {
    toast('Tuliskan refleksi terlebih dahulu.');
    return;
  }

  state.reflection = t;
  save();

  $('reflectionResult').innerHTML =
    '<div class="result-box">Refleksi tersimpan di perangkat ini.</div>';

  award('reflection', 5);
});

/* PENGINGAT SALAT */
const prayerFields = {
  Subuh: 'prayerFajr',
  Zuhur: 'prayerDhuhr',
  Asar: 'prayerAsr',
  Magrib: 'prayerMaghrib',
  Isya: 'prayerIsha'
};

Object.entries(prayerFields).forEach(([name, id]) => {
  if (state.prayer[name]) {
    $(id).value = state.prayer[name];
  }
});

$('savePrayerTimes')?.addEventListener('click', () => {
  const values = {};

  for (const [name, id] of Object.entries(prayerFields)) {
    values[name] = $(id).value;
  }

  if (Object.values(values).every(v => !v)) {
    toast('Masukkan setidaknya satu jadwal salat.');
    return;
  }

  state.prayer = values;
  save();
  updateNextPrayer();

  $('prayerResult').innerHTML =
    '<div class="result-box">Jadwal salat tersimpan di perangkat ini.</div>';
});

$('enablePrayerNotification')?.addEventListener('click', async () => {
  if (!('Notification' in window)) {
    toast('Browser ini tidak mendukung notifikasi.');
    return;
  }

  const permission = await Notification.requestPermission();

  $('prayerResult').innerHTML = `
    <div class="result-box">
      ${
        permission === 'granted'
          ? 'Izin notifikasi diberikan. Biarkan halaman JAGA tetap terbuka.'
          : 'Izin notifikasi belum diberikan.'
      }
    </div>
  `;
});

function updateNextPrayer() {
  const now = new Date();
  let next = null;

  for (const [name, time] of Object.entries(state.prayer || {})) {
    if (!time) continue;

    const [h, m] = time.split(':').map(Number);
    const d = new Date();

    d.setHours(h, m, 0, 0);

    if (d <= now) d.setDate(d.getDate() + 1);

    if (!next || d < next.date) {
      next = { name, time, date: d };
    }
  }

  if (!next) {
    $('nextPrayerName').textContent = 'Belum diatur';
    $('nextPrayerTime').textContent = '--:--';
    $('nextPrayerCountdown').textContent =
      'Masukkan jadwal salat terlebih dahulu.';
    return;
  }

  const diff = next.date - now;
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor(diff % 3600000 / 60000);

  $('nextPrayerName').textContent = next.name;
  $('nextPrayerTime').textContent = next.time;
  $('nextPrayerCountdown').textContent =
    `Sekitar ${hours} jam ${mins} menit lagi`;
}

function checkPrayerNotification() {
  if (
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) return;

  const now = new Date();
  const today =
    `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

  for (const [name, time] of Object.entries(state.prayer || {})) {
    if (!time) continue;

    const key = `${today}-${name}`;

    if (
      now.getHours() === Number(time.slice(0, 2)) &&
      now.getMinutes() === Number(time.slice(3, 5)) &&
      !state.notified.includes(key)
    ) {
      new Notification(`Waktu salat ${name}`, {
        body: 'Saatnya menunaikan salat. Jaga waktu ibadahmu.'
      });

      state.notified.push(key);
      save();
    }
  }
}

/* MENJALANKAN APLIKASI */
renderStats();
renderChallenges();
renderScenario();
updateNextPrayer();
setInterval(() => {
  updateNextPrayer();
  checkPrayerNotification();
}, 30000);

icons();

/* SERVICE WORKER */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .catch(err => console.warn('Service worker:', err));
  });
}

/* PINTASAN MANIFEST */
const menu = new URLSearchParams(location.search).get('menu');

if (menu === 'cek') {
  go('check');
}

if (menu === 'komentar') {
  go('check');
  setTimeout(() => $('commentText')?.focus(), 250);
}
