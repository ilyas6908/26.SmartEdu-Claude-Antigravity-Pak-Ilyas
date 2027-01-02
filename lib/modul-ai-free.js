/* ============================================================================
 * SIM Sekolah Pro — Bank Modul & Asisten AI Gratis (0 Token + Multi-AI Fallback)
 * 1) Mode 0-Token: Salin Prompt Super -> Gemini/ChatGPT/Claude Free Web -> Tempel JSON
 * 2) Pustaka Template JSON Lokal (6 Preset SMP Deep Learning + Template Kustom + Cloud BankModul)
 * 3) Audit Kualitas Modul Otomatis (Identitas, JP vs Kaldik Jatim, KKO Bloom, Deep Learning, Rubrik KKTP)
 * ============================================================================ */
(function (global) {
  "use strict";

  var TPL_STORE_KEY = "sim_modul_custom_templates_v1";

  var SEED_TEMPLATES = [
    {
      id: "tpl-bin-deskripsi",
      source: "Bawaan",
      type: "MODUL_AJAR",
      fase: "Fase D (SMP 7-9)",
      subject: "Bahasa Indonesia",
      className: "VII-A",
      duration: "3 x 40 Menit",
      title: "Teks Deskripsi Kearifan Lokal Mojokerto",
      objectives: "Peserta didik mampu mengidentifikasi struktur & kaidah kebahasaan teks deskripsi, menganalisis citraan indra pada teks bertema wisata Trowulan/Gondang, serta menyusun satu teks deskripsi utuh secara kreatif dan kolaboratif (Dimensi Penalaran Kritis, Kreativitas, Komunikasi & Kewargaan).",
      steps: "A. Awal Berkesadaran (15 mnt): Salam, doa, asesmen diagnostik cepat, dan pemantik foto kawasan bersejarah Trowulan/Pacet.\nB. Memahami (30 mnt): Membaca contoh teks deskripsi lokal, mengidentifikasi objek, kalimat perincian & majas secara terbimbing (bermakna).\nC. Mengaplikasi (50 mnt): Kerja kelompok LKPD Pro+ menyusun draf teks deskripsi (diferensiasi: reguler = 3 paragraf, pengayaan = majas & infografis, remedial = kerangka panduan).\nD. Merefleksi (15 mnt): Umpan balik sejawat (gallery walk menggembirakan) dan jurnal refleksi 3-2-1.\nE. Penutup (10 mnt): Simpulan bersama & penguatan 7 Kebiasaan Anak Indonesia Hebat.",
      assessment: "Asesmen Awal (tanya jawab kesiapan). Formatif (lembar observasi kolaborasi & ceklis struktur). Sumatif (rubrik KKTP 4 Level: Baru Berkembang <65, Layak 65-75, Cakap 76-89, Mahir 90-100 pada aspek isi, struktur, ejaan EYD V & kreativitas)."
    },
    {
      id: "tpl-ipa-klasifikasi",
      source: "Bawaan",
      type: "MODUL_AJAR",
      fase: "Fase D (SMP 7-9)",
      subject: "IPA",
      className: "VII-A",
      duration: "2 x 40 Menit",
      title: "Klasifikasi Makhluk Hidup di Lingkungan Sekolah",
      objectives: "Peserta didik mampu mengklasifikasikan makhluk hidup menggunakan kunci dikotomi sederhana serta membandingkan ciri 5 kingdom berdasarkan pengamatan nyata di halaman SMPN 1 Gondang (Penalaran Kritis, Kolaborasi, Kemandirian).",
      steps: "A. Awal Berkesadaran (10 mnt): Mindfulness napas singkat, doa & pemantik perbedaan daun di halaman sekolah.\nB. Memahami (20 mnt): Demonstrasi kunci determinasi sederhana & konsep taksonomi dasar secara bermakna.\nC. Mengaplikasi (35 mnt): Observasi luar kelas (menggembirakan) mencatat 6 spesimen tumbuhan/serangga sekolah & menyusun kunci dikotomi pada LKPD (diferensiasi kelompok).\nD. Merefleksi (10 mnt): Presentasi temuan & verifikasi silang antarkelompok.\nE. Penutup (5 mnt): Refleksi keterkaitan keanekaragaman hayati & tindak lanjut.",
      assessment: "Diagnostik lisan. Formatif (observasi keterampilan proses sains & kerja tim). Sumatif (rubrik KKTP 4 Level: Baru Berkembang, Layak, Cakap, Mahir menilai ketepatan klasifikasi, diagram dikotomi & komunikasi ilmiah)."
    },
    {
      id: "tpl-mtk-plsv",
      source: "Bawaan",
      type: "MODUL_AJAR",
      fase: "Fase D (SMP 7-9)",
      subject: "Matematika",
      className: "VII-B",
      duration: "2 x 40 Menit",
      title: "Persamaan Linear Satu Variabel dalam Jual Beli Kantin",
      objectives: "Peserta didik mampu merumuskan model matematika PLSV dari masalah kontekstual, memecahkan persamaan dengan sifat kesetaraan, serta membuktikan kebenaran solusi melalui substitusi (Penalaran Kritis, Kreativitas, Komunikasi).",
      steps: "A. Awal Berkesadaran (10 mnt): Ice breaking tebak angka & pertanyaan pemantik transaksi kantin sekolah.\nB. Memahami (20 mnt): Analog timbangan setara untuk memaknai operasi kedua ruas (bermakna).\nC. Mengaplikasi (35 mnt): Tantangan kartu soal kontekstual bertingkat (menggembirakan; remedial = bilangan bulat positif, reguler = 2 langkah, pengayaan = pecahan/soal cerita majemuk).\nD. Merefleksi (10 mnt): Pembahasan miskonsepsi umum & cek mandiri.\nE. Penutup (5 mnt): Exit ticket 1 soal PLSV.",
      assessment: "Asesmen Awal (pra-syarat operasi aljabar). Formatif (exit ticket & observasi diskusi). Sumatif (rubrik KKTP 4 Level: Baru Berkembang, Layak, Cakap, Mahir untuk ketepatan model, langkah penyelesaian & pembuktian)."
    },
    {
      id: "tpl-ips-konektivitas",
      source: "Bawaan",
      type: "MODUL_AJAR",
      fase: "Fase D (SMP 7-9)",
      subject: "IPS",
      className: "VIII-A",
      duration: "2 x 40 Menit",
      title: "Konektivitas Antarruang & Potensi Pertanian Gondang",
      objectives: "Peserta didik mampu menganalisis hubungan kondisi geografis dengan aktivitas ekonomi lokal serta merancang solusi sederhana pemasaran hasil pertanian/wisata lereng Gondang-Pacet (Penalaran Kritis, Kewargaan, Kreativitas).",
      steps: "A. Awal Berkesadaran (10 mnt): Pemantik peta kontur Jawa Timur & Kabupaten Mojokerto.\nB. Memahami (20 mnt): Analisis visual komoditas unggulan dataran rendah vs pegunungan secara bermakna.\nC. Mengaplikasi (35 mnt): Proyek mini infografis rantai distribusi lokal (menggembirakan & kolaboratif, diferensiasi produk poster/slide/teks).\nD. Merefleksi (10 mnt): Umpan balik sejawat & pertanyaan metakognitif dampak bagi warga sekitar.\nE. Penutup (5 mnt): Simpulan & rencana aksi belajar.",
      assessment: "Formatif (observasi analisis peta & kerja kelompok). Sumatif (rubrik KKTP 4 Level: Baru Berkembang, Layak, Cakap, Mahir menilai ketepatan data ruang, logika ekonomi & kualitas produk)."
    },
    {
      id: "tpl-kka-logika",
      source: "Bawaan",
      type: "MODUL_KKA",
      fase: "Fase D (SMP 7-9)",
      subject: "Koding dan Kecerdasan Artifisial (KKA)",
      className: "VII-A",
      duration: "2 x 40 Menit",
      title: "Berpikir Komputasional & Etika Prompt AI Gratis",
      objectives: "Peserta didik mampu menerapkan dekomposisi & algoritma langkah demi langkah untuk menyelesaikan masalah harian serta mengevaluasi etika dan keamanan data pribadi saat memakai AI (Penalaran Kritis, Kreativitas, Keamanan Digital).",
      steps: "A. Awal Berkesadaran (10 mnt): Diskusi singkat contoh AI yang ditemui sehari-hari & pengingat privasi data.\nB. Memahami (20 mnt): Konsep dekomposisi, pola, abstraksi, algoritma & prinsip verifikasi fakta AI (bermakna).\nC. Mengaplikasi (35 mnt): Aktivitas unplugged kartu algoritma jadwal piket/kantong sampah terpilah (menggembirakan & tanpa gawai wajib) + latihan menyusun prompt aman tanpa data pribadi.\nD. Merefleksi (10 mnt): Uji silang algoritma teman & refleksi bahaya hoaks/bias AI.\nE. Penutup (5 mnt): Komitmen literasi digital sekolah.",
      assessment: "Diagnostik pengalaman AI. Formatif (cek kejelasan flowchart/algoritma). Sumatif (rubrik KKTP 4 Level: Baru Berkembang, Layak, Cakap, Mahir pada logika algoritma, dekomposisi & etika privasi)."
    },
    {
      id: "tpl-koku-7kebiasaan",
      source: "Bawaan",
      type: "KOKURIKULER",
      fase: "Fase D (SMP 7-9)",
      subject: "Kokurikuler 7 Kebiasaan",
      className: "Semua Kelas",
      duration: "2 x 40 Menit",
      title: "Aksi Karakter: Gemar Belajar & Peduli Lingkungan",
      objectives: "Peserta didik mampu mempraktikkan pembiasaan bangun pagi, gemar belajar, dan bermasyarakat melalui proyek kecil kebersihan kelas serta menyimpulkan manfaatnya bagi kesehatan mental dan lingkungan (Kemandirian, Keimanan, Kewargaan, Kolaborasi).",
      steps: "A. Awal Berkesadaran (10 mnt): Cek kondisi pagi, doa & refleksi kebiasaan minggu ini.\nB. Memahami (15 mnt): Video/cerita inspiratif pembiasaan kecil berdampak besar (bermakna).\nC. Mengaplikasi (40 mnt): Aksi nyata pojok baca & pilah sampah kelas bersama kelompok (menggembirakan).\nD. Merefleksi (10 mnt): Mengisi kartu refleksi 7 Kebiasaan & apresiasi teman.\nE. Penutup (5 mnt): Janji pembiasaan 7 hari ke depan.",
      assessment: "Formatif (jurnal pembiasaan & observasi sikap). Sumatif (rubrik KKTP 4 Level: Baru Berkembang, Layak, Cakap, Mahir berdasarkan konsistensi praktik, refleksi diri & kerja sama)."
    }
  ];

  var BLOOM_VERBS = [
    "mengidentifikasi", "menjelaskan", "menganalisis", "mengevaluasi", "merancang",
    "menyusun", "membandingkan", "menyajikan", "memecahkan", "menyimpulkan",
    "membuat", "mengolah", "membuktikan", "menerapkan", "mengklasifikasikan",
    "merumuskan", "mengkritisi", "mempraktikkan", "mencipta", "menghitung",
    "memahami", "menemukan", "menghubungkan", "mengembangkan"
  ];

  function S() { return global.SimStore; }
  function esc(v) {
    if (S() && typeof S().esc === "function") return S().esc(v);
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(title, msg, tag) {
    if (global.SimUI && typeof global.SimUI.toast === "function") {
      global.SimUI.toast(title, msg, tag || "MODUL AI");
    }
  }

  function getGasEndpoint() {
    try {
      if (global.SEApi && typeof global.SEApi.getGasUrl === "function") {
        var u = global.SEApi.getGasUrl();
        if (u) return String(u).trim();
      }
    } catch (e) {}
    var st = S() && S().getState ? S().getState() : {};
    var fromState = (st.cloud && (st.cloud.gasUrl || st.cloud.url)) || (st.school && st.school.gasUrl) || "";
    if (fromState) return String(fromState).trim();
    try {
      return String(
        localStorage.getItem("se26_gas_url") ||
        localStorage.getItem("sim_gas_url") ||
        localStorage.getItem("sim_cloud_url") || ""
      ).trim();
    } catch (e) { return ""; }
  }

  function getGasToken() {
    try {
      if (global.UnifiedBridge && typeof global.UnifiedBridge.getSession === "function") {
        var s = global.UnifiedBridge.getSession();
        if (s && s.token) return String(s.token).trim();
      }
    } catch (e) {}
    try {
      return String(
        localStorage.getItem("se26_tok") ||
        localStorage.getItem("sim_gas_token") || ""
      ).trim();
    } catch (e) { return ""; }
  }

  function callGas(action, payload) {
    var url = getGasEndpoint();
    if (!url) return Promise.reject(new Error("URL Cloud GAS belum diatur. Gunakan Mode Salin Prompt (0 Token) atau atur Cloud GAS dulu."));
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, token: getGasToken() || null, payload: payload || {} })
    }).then(function (r) {
      return r.json();
    }).then(function (res) {
      if (!res || !res.ok) throw new Error((res && res.error) || "Respons Cloud GAS gagal.");
      return res.data;
    });
  }

  function getCustomTemplates() {
    try {
      var arr = JSON.parse(localStorage.getItem(TPL_STORE_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveCustomTemplates(arr) {
    try { localStorage.setItem(TPL_STORE_KEY, JSON.stringify(arr || [])); } catch (e) {}
  }

  function readRppForm(root) {
    var q = function (sel) { return (root || document).querySelector(sel); };
    return {
      type: (q("#rppType") && q("#rppType").value) || "MODUL_AJAR",
      fase: (q("#rppFase") && q("#rppFase").value.trim()) || "Fase D (SMP 7-9)",
      subject: (q("#rppSubject") && q("#rppSubject").value.trim()) || "",
      title: (q("#rppTitle") && q("#rppTitle").value.trim()) || "",
      className: (q("#rppClass") && q("#rppClass").value.trim()) || "VII-A",
      duration: (q("#rppDuration") && q("#rppDuration").value.trim()) || "2 x 40 Menit",
      objectives: (q("#rppObjectives") && q("#rppObjectives").value.trim()) || "",
      steps: (q("#rppSteps") && q("#rppSteps").value.trim()) || "",
      assessment: (q("#rppAssessment") && q("#rppAssessment").value.trim()) || ""
    };
  }

  function writeRppForm(doc, root) {
    var q = function (sel) { return (root || document).querySelector(sel); };
    if (doc.type && q("#rppType")) q("#rppType").value = doc.type;
    if (doc.fase !== undefined && q("#rppFase")) q("#rppFase").value = doc.fase;
    if (doc.subject !== undefined && q("#rppSubject")) q("#rppSubject").value = doc.subject;
    if (doc.title !== undefined && q("#rppTitle")) q("#rppTitle").value = doc.title;
    if (doc.className !== undefined && q("#rppClass")) q("#rppClass").value = doc.className;
    if (doc.duration !== undefined && q("#rppDuration")) q("#rppDuration").value = doc.duration;
    if (doc.objectives !== undefined && q("#rppObjectives")) q("#rppObjectives").value = doc.objectives;
    if (doc.steps !== undefined && q("#rppSteps")) q("#rppSteps").value = doc.steps;
    if (doc.assessment !== undefined && q("#rppAssessment")) q("#rppAssessment").value = doc.assessment;
  }

  function extractJson(raw) {
    var t = String(raw || "").trim();
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try { return JSON.parse(t); } catch (e) {}
    var a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) {
      return JSON.parse(t.slice(a, b + 1));
    }
    throw new Error("Format JSON tidak ditemukan. Pastikan respons AI berisi blok { ... }.");
  }

  function buildSuperPrompt(d, opts) {
    var o = opts || {};
    var lokal = (o.localContext || "SMPN 1 Gondang, Kab. Mojokerto (kearifan lokal Trowulan/Pacet/Gondang)").trim();
    var dif = (o.diffMode || "Reguler + Remedial + Pengayaan").trim();
    var note = (o.extra || "").trim();
    return [
      "Anda adalah pakar Kurikulum Merdeka & Pembelajaran Mendalam (Deep Learning) SMP Indonesia.",
      "Buatkan 1 perangkat ajar lengkap dalam FORMAT JSON MURNI (tanpa teks pengantar, tanpa markdown luar).",
      "",
      "SPESIFIKASI:",
      "- Jenis Perangkat: " + d.type,
      "- Mata Pelajaran: " + (d.subject || "(isi sesuai topik)"),
      "- Fase / Kelas: " + d.fase + " / " + d.className,
      "- Judul / Topik: " + (d.title || "(isi topik inti)"),
      "- Alokasi Waktu (mengacu standar SMP 40 menit/JP & Kaldik Jatim): " + d.duration,
      "- Konteks Lokal: " + lokal,
      "- Diferensiasi: " + dif,
      (note ? "- Catatan Guru: " + note : ""),
      "",
      "WAJIB MEMUAT:",
      "1. Tujuan Pembelajaran menggunakan KKO Bloom terukur + 8 Dimensi Profil Lulusan.",
      "2. Langkah Pembelajaran 3 prinsip Deep Learning (Berkesadaran/Mindful, Bermakna/Meaningful, Menggembirakan/Joyful) dengan alur Awal → Memahami → Mengaplikasi (LKPD) → Merefleksi → Penutup + penguatan 7 Kebiasaan Anak Indonesia Hebat.",
      "3. Asesmen Awal/Diagnostik, Formatif, Sumatif + Rubrik KKTP 4 Level (Baru Berkembang, Layak, Cakap, Mahir).",
      "4. JANGAN mencantumkan nama/NISN/data pribadi siswa nyata.",
      "",
      "STRUKTUR JSON WAJIB (ikuti nama kunci persis):",
      JSON.stringify({
        type: d.type,
        fase: d.fase,
        subject: d.subject || "Bahasa Indonesia",
        title: d.title || "Judul Modul",
        className: d.className,
        duration: d.duration,
        objectives: "Teks tujuan pembelajaran + KKO Bloom + 8 Dimensi Profil Lulusan",
        steps: "A. Awal Berkesadaran (...)\nB. Memahami (...)\nC. Mengaplikasi / LKPD (...)\nD. Merefleksi (...)\nE. Penutup (...)",
        assessment: "Awal: ...\nFormatif: ...\nSumatif & Rubrik KKTP 4 Level (Baru Berkembang, Layak, Cakap, Mahir): ..."
      }, null, 2)
    ].filter(Boolean).join("\n");
  }

  function parseJpCount(durText) {
    var s = String(durText || "").toLowerCase();
    var m1 = s.match(/(\d+)\s*[x×]\s*(\d+)/);
    if (m1) return { jp: parseInt(m1[1], 10), minPerJp: parseInt(m1[2], 10), raw: durText };
    var m2 = s.match(/(\d+)\s*jp/);
    if (m2) return { jp: parseInt(m2[1], 10), minPerJp: 40, raw: durText };
    var m3 = s.match(/(\d+)\s*(?:menit|mnt)/);
    if (m3) return { jp: Math.round((parseInt(m3[1], 10) / 40) * 10) / 10, minPerJp: 40, raw: durText };
    return null;
  }

  function auditDraft(doc) {
    var d = doc || readRppForm();
    var checks = [];
    var score = 0;

    // 1. Identitas (15)
    var missingId = [];
    if (!d.title) missingId.push("Judul");
    if (!d.subject) missingId.push("Mapel");
    if (!d.fase) missingId.push("Fase");
    if (!d.className) missingId.push("Kelas");
    if (!d.duration) missingId.push("Alokasi Waktu");
    if (!missingId.length) {
      checks.push({ ok: true, label: "Identitas Modul Lengkap", pts: 15, note: d.subject + " • " + d.className + " • " + d.duration });
      score += 15;
    } else {
      var partial = Math.max(0, 15 - missingId.length * 4);
      checks.push({ ok: false, label: "Identitas Modul Kurang", pts: partial, note: "Lengkapi: " + missingId.join(", ") });
      score += partial;
    }

    // 2. Keselarasan JP vs Kaldik Jatim (15)
    var jpInfo = parseJpCount(d.duration);
    if (!jpInfo) {
      checks.push({ ok: false, label: "Format Alokasi JP Belum Jelas", pts: 4, note: "Gunakan format mis. '2 x 40 Menit' atau '3 JP' agar selaras Kaldik Jatim." });
      score += 4;
    } else if (jpInfo.jp >= 1 && jpInfo.jp <= 6 && jpInfo.minPerJp >= 35 && jpInfo.minPerJp <= 45) {
      checks.push({ ok: true, label: "Alokasi JP Selaras SMP & Kaldik Jatim", pts: 15, note: jpInfo.jp + " JP × " + jpInfo.minPerJp + " menit (ideal untuk 1–2 pertemuan efektif)." });
      score += 15;
    } else {
      checks.push({ ok: false, label: "Alokasi JP Perlu Dicek", pts: 9, note: "Terdeteksi " + jpInfo.jp + " JP × " + jpInfo.minPerJp + " mnt (standar SMP: 40 mnt/JP, maks. 4–6 JP/pertemuan)." });
      score += 9;
    }

    // 3. Tujuan & KKO Bloom (15)
    var objLower = String(d.objectives || "").toLowerCase();
    var foundVerbs = BLOOM_VERBS.filter(function (v) { return objLower.indexOf(v) >= 0; });
    if (d.objectives.length >= 40 && foundVerbs.length >= 1) {
      checks.push({ ok: true, label: "Tujuan Pembelajaran & KKO Bloom Terukur", pts: 15, note: "KKO ditemukan: " + foundVerbs.slice(0, 4).join(", ") });
      score += 15;
    } else {
      checks.push({ ok: false, label: "Tujuan Pembelajaran Kurang Terukur", pts: objLower.length > 10 ? 7 : 0, note: "Awali dengan KKO Bloom (mis. mengidentifikasi, menganalisis, merancang, menyimpulkan)." });
      score += (objLower.length > 10 ? 7 : 0);
    }

    // 4. 3 Prinsip Deep Learning & Alur (20)
    var stLower = String(d.steps || "").toLowerCase();
    var dlTerms = [
      { k: /memahami/.test(stLower), n: "Memahami" },
      { k: /mengaplikasi|aplikasi|lkpd|proyek/.test(stLower), n: "Mengaplikasi" },
      { k: /merefleksi|refleksi/.test(stLower), n: "Merefleksi" },
      { k: /berkesadaran|mindful|pemantik/.test(stLower), n: "Berkesadaran" },
      { k: /bermakna|meaningful|kontekstual|nyata/.test(stLower), n: "Bermakna" },
      { k: /menggembirakan|joyful|kolaboratif|permainan|gallery walk/.test(stLower), n: "Menggembirakan" }
    ];
    var hitDl = dlTerms.filter(function (x) { return x.k; }).map(function (x) { return x.n; });
    var missDl = dlTerms.filter(function (x) { return !x.k; }).map(function (x) { return x.n; });
    var ptsDl = Math.round((hitDl.length / dlTerms.length) * 20);
    checks.push({
      ok: hitDl.length >= 5,
      label: "Prinsip & Alur Deep Learning (" + hitDl.length + "/6)",
      pts: ptsDl,
      note: missDl.length ? "Tambahkan: " + missDl.join(", ") : "Lengkap (Mindful, Meaningful, Joyful & 3 tahap inti)."
    });
    score += ptsDl;

    // 5. Asesmen Diagnostik / Formatif / Sumatif (15)
    var asLower = String(d.assessment || "").toLowerCase();
    var asHits = [];
    if (/awal|diagnostik|kesiapan/.test(asLower)) asHits.push("Awal/Diagnostik");
    if (/formatif|observasi|diskusi|exit ticket/.test(asLower)) asHits.push("Formatif");
    if (/sumatif|produk|tes|ujian|proyek/.test(asLower)) asHits.push("Sumatif");
    var ptsAs = asHits.length >= 3 ? 15 : (asHits.length === 2 ? 11 : (asHits.length === 1 ? 6 : 0));
    checks.push({
      ok: asHits.length >= 2,
      label: "Rangkaian Asesmen (" + asHits.length + "/3)",
      pts: ptsAs,
      note: asHits.length ? "Terdeteksi: " + asHits.join(", ") : "Lengkapi asesmen Awal/Diagnostik, Formatif, dan Sumatif."
    });
    score += ptsAs;

    // 6. Rubrik KKTP 4 Level (10)
    var hasKktp = /kktp|baru berkembang|layak|cakap|mahir|rubrik|skor/.test(asLower);
    checks.push({
      ok: hasKktp,
      label: "Rubrik KKTP / Kriteria Ketuntasan",
      pts: hasKktp ? 10 : 0,
      note: hasKktp ? "Kriteria KKTP/rubrik sudah dicantumkan." : "Tambahkan rubrik KKTP 4 Level (Baru Berkembang, Layak, Cakap, Mahir)."
    });
    score += hasKktp ? 10 : 0;

    // 7. Konteks Lokal / Diferensiasi / 7 Kebiasaan (10)
    var full = (objLower + " " + stLower + " " + asLower);
    var bonus = [];
    if (/gondang|mojokerto|trowulan|pacet|lokal|sekolah/.test(full)) bonus.push("Konteks Lokal");
    if (/diferensiasi|remedial|pengayaan/.test(full)) bonus.push("Diferensiasi");
    if (/7 kebiasaan|refleksi|karakter/.test(full)) bonus.push("7 Kebiasaan/Karakter");
    var ptsBn = bonus.length >= 2 ? 10 : (bonus.length === 1 ? 6 : 0);
    checks.push({
      ok: bonus.length >= 2,
      label: "Konteks Lokal, Diferensiasi & Karakter",
      pts: ptsBn,
      note: bonus.length ? "Terdeteksi: " + bonus.join(", ") : "Sisipkan diferensiasi (remedial/pengayaan), konteks Mojokerto, atau 7 Kebiasaan."
    });
    score += ptsBn;

    var status = score >= 85 ? "Siap Cetak Supervisi" : (score >= 65 ? "Cukup Baik — Perlu Poles" : "Perlu Dilengkapi");
    var color = score >= 85 ? "#10b981" : (score >= 65 ? "#f59e0b" : "#ef4444");
    return { score: score, status: status, color: color, checks: checks, doc: d };
  }

  function ensureMafStyle() {
    if (typeof document === "undefined" || document.getElementById("sim-maf-style")) return;
    var st = document.createElement("style");
    st.id = "sim-maf-style";
    st.textContent =
      ".sim-maf-box{background:var(--surface,var(--bg-elevated,#0f172a));color:var(--tx,var(--text,#f1f5f9));border:1px solid var(--bd,var(--border,rgba(148,163,184,.3)));border-radius:16px;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,.45);}" +
      ".sim-maf-box .input,.sim-maf-box .select,.sim-maf-box .textarea{width:100%;box-sizing:border-box;padding:7px 10px;border-radius:9px;border:1px solid var(--bd,var(--border,rgba(148,163,184,.35)));background:var(--bg,#0b1220);color:var(--tx,var(--text,#f1f5f9));font:inherit;font-size:.82rem;}" +
      ".sim-maf-box .field-group{margin-bottom:8px;}.sim-maf-box .field-label{display:block;font-size:.76rem;font-weight:700;margin-bottom:4px;opacity:.9;}" +
      ".sim-maf-box .grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}" +
      ".sim-maf-box .grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}" +
      "@media(max-width:640px){.sim-maf-box .grid-2,.sim-maf-box .grid-3{grid-template-columns:1fr;}}" +
      ".sim-maf-box .btn-primary{background:linear-gradient(120deg,#0d9488,#2563eb);color:#fff;border:0;border-radius:9px;padding:6px 12px;font-weight:700;cursor:pointer;font-size:.78rem;}" +
      ".sim-maf-box .btn-outline{background:transparent;color:inherit;border:1px solid var(--bd,var(--border,rgba(148,163,184,.4)));border-radius:9px;padding:6px 12px;font-weight:600;cursor:pointer;font-size:.78rem;}" +
      ".sim-maf-box .sub-card{border:1px solid var(--bd,var(--border,rgba(148,163,184,.28)));border-radius:11px;padding:10px 12px;background:rgba(148,163,184,.07);}" +
      ".sim-maf-box .badge{display:inline-flex;align-items:center;font-size:.7rem;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(45,212,191,.16);color:#0f766e;}" +
      "[data-theme='dark'] .sim-maf-box .badge{color:#5eead4;}";
    document.head.appendChild(st);
  }

  function makeModal(id, title, bodyHtml) {
    ensureMafStyle();
    var old = document.getElementById(id);
    if (old) old.remove();
    var wrap = document.createElement("div");
    wrap.id = id;
    wrap.className = "modal-backdrop";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.style.cssText = "position:fixed;inset:0;z-index:11500;background:rgba(2,6,23,.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;";
    wrap.innerHTML =
      '<div class="panel-card sim-maf-box" style="width:min(820px,100%);max-height:92vh;overflow:auto;margin:0;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;border-bottom:1px solid var(--border);padding-bottom:10px;">' +
      '<h3 style="margin:0;font-size:1.05rem;">' + esc(title) + '</h3>' +
      '<button type="button" class="btn-outline btn-sm" data-mclose="1">Tutup ✕</button>' +
      '</div>' +
      bodyHtml +
      '</div>';
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.closest("[data-mclose]")) wrap.remove();
    });
    document.body.appendChild(wrap);
    return wrap;
  }

  function copyText(txt, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        toast("Disalin!", label + " siap ditempel.", "SALIN");
      }).catch(function () { fallbackCopy(txt, label); });
    } else {
      fallbackCopy(txt, label);
    }
  }
  function fallbackCopy(txt, label) {
    var ta = document.createElement("textarea");
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("Disalin!", label + " siap ditempel.", "SALIN"); } catch (e) {}
    ta.remove();
  }

  function openPromptBridgeModal(root) {
    var d = readRppForm(root);
    var hasGas = !!getGasEndpoint();
    var m = makeModal(
      "simModulPromptModal",
      "Asisten AI Gratis (0 Token) — Salin Prompt Super & Tempel JSON",
      '<div class="sub-card" style="margin-bottom:10px;font-size:0.82rem;">' +
      '<strong>Cara 100% Gratis Tanpa API Key:</strong> Salin Prompt Super → buka Gemini/ChatGPT/Claude Free → tempel hasilnya di kotak JSON bawah → klik <strong>Terapkan ke Studio RPP+</strong>. Data pribadi siswa otomatis tidak disertakan.' +
      '</div>' +
      '<div class="grid-2" style="margin-bottom:8px;">' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Konteks Lokal</label><input id="mafLocalCtx" class="input" value="SMPN 1 Gondang, Kab. Mojokerto (Trowulan/Pacet/Gondang)"></div>' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Mode Diferensiasi</label><input id="mafDiffMode" class="input" value="Reguler + Remedial + Pengayaan"></div>' +
      '</div>' +
      '<div class="field-group" style="margin-bottom:8px;"><label class="field-label">Catatan Khusus Guru (opsional)</label><input id="mafExtra" class="input" placeholder="Mis. sertakan 2 soal HOTS uraian, proyek poster tanpa gawai..."></div>' +
      '<div class="field-group"><label class="field-label">Prompt Super Siap Salin</label><textarea id="mafPromptOut" class="textarea" rows="7" style="font-family:ui-monospace,monospace;font-size:0.75rem;"></textarea></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">' +
      '<button type="button" class="btn-primary btn-sm" id="mafCopyPromptBtn">Salin Prompt Super</button>' +
      '<button type="button" class="btn-outline btn-sm" id="mafOpenQBtn">Prompt Soal HOTS (0 Token)</button>' +
      '<button type="button" class="btn-outline btn-sm" id="mafOpenTplBtn">Pustaka Template</button>' +
      '<a class="btn-outline btn-sm" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Buka Gemini Free ↗</a>' +
      '<a class="btn-outline btn-sm" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Buka ChatGPT Free ↗</a>' +
      '<a class="btn-outline btn-sm" href="https://claude.ai/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Buka Claude Free ↗</a>' +
      (hasGas ? '<button type="button" class="btn-outline btn-sm" id="mafCloudGenBtn">⚡ Generate via Cloud GAS (Multi-AI Fallback)</button>' : '') +
      '</div>' +
      '<div id="mafCloudStatus" style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;"></div>' +
      '<div class="field-group"><label class="field-label">Tempel JSON Hasil AI (boleh langsung dengan ```json ... ```)</label><textarea id="mafJsonIn" class="textarea" rows="6" placeholder=\'{"title":"...","objectives":"...","steps":"...","assessment":"..."}\'></textarea></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">' +
      '<button type="button" class="btn-outline btn-sm" id="mafSaveToTplBtn">Simpan sebagai Template Lokal</button>' +
      '<button type="button" class="btn-primary btn-sm" id="mafApplyJsonBtn">Terapkan ke Studio RPP+</button>' +
      '</div>'
    );

    function refreshPrompt() {
      m.querySelector("#mafPromptOut").value = buildSuperPrompt(readRppForm(root), {
        localContext: m.querySelector("#mafLocalCtx").value,
        diffMode: m.querySelector("#mafDiffMode").value,
        extra: m.querySelector("#mafExtra").value
      });
    }
    refreshPrompt();
    ["#mafLocalCtx", "#mafDiffMode", "#mafExtra"].forEach(function (sel) {
      m.querySelector(sel).addEventListener("input", refreshPrompt);
    });
    m.querySelector("#mafCopyPromptBtn").addEventListener("click", function () {
      copyText(m.querySelector("#mafPromptOut").value, "Prompt Super Modul Ajar");
    });
    m.querySelector("#mafOpenQBtn").addEventListener("click", function () {
      m.remove();
      openQuestionPromptModal({ subject: readRppForm(root).subject || "Bahasa Indonesia" });
    });
    m.querySelector("#mafOpenTplBtn").addEventListener("click", function () {
      m.remove();
      openTemplateLibraryModal(root);
    });

    var cloudBtn = m.querySelector("#mafCloudGenBtn");
    if (cloudBtn) {
      cloudBtn.addEventListener("click", function () {
        var stEl = m.querySelector("#mafCloudStatus");
        cloudBtn.disabled = true;
        stEl.textContent = "Memanggil Cloud GAS (Gemini → OpenRouter :free → Groq)...";
        callGas("aiModulFree", {
          doc: readRppForm(root),
          localContext: m.querySelector("#mafLocalCtx").value,
          diffMode: m.querySelector("#mafDiffMode").value,
          extra: m.querySelector("#mafExtra").value,
          saveToBank: true
        }).then(function (data) {
          var mod = (data && data.module) || data || {};
          m.querySelector("#mafJsonIn").value = JSON.stringify(mod, null, 2);
          stEl.textContent = "Berhasil via " + (data.provider || "AI") + " (" + (data.model || "-") + ")" + (data.savedToBank ? " • tersimpan ke BankModul." : ".");
          toast("Modul Dihasilkan", "Via " + (data.provider || "Cloud GAS"), "AI");
        }).catch(function (err) {
          stEl.textContent = "Gagal Cloud GAS: " + err.message + " — tetap bisa pakai tombol Salin Prompt Super di atas (0 token!).";
          toast("Cloud AI Belum Tersedia", err.message, "INFO");
        }).finally(function () {
          cloudBtn.disabled = false;
        });
      });
    }

    function parseAndApply(saveTplOnly) {
      try {
        var obj = extractJson(m.querySelector("#mafJsonIn").value);
        if (saveTplOnly) {
          var list = getCustomTemplates();
          list.unshift({
            id: "tpl-usr-" + Date.now(),
            source: "Kustom Guru",
            type: obj.type || d.type,
            fase: obj.fase || d.fase,
            subject: obj.subject || d.subject,
            className: obj.className || d.className,
            duration: obj.duration || d.duration,
            title: obj.title || d.title || "Template Kustom",
            objectives: obj.objectives || "",
            steps: obj.steps || "",
            assessment: obj.assessment || ""
          });
          saveCustomTemplates(list);
          toast("Template Tersimpan", "Disimpan ke Pustaka Template Lokal (0 token).", "TEMPLATE");
          return;
        }
        if (!document.querySelector("#rppTitle")) {
          var txt = (obj.title || "Modul Ajar") + "\n\nA. Tujuan Pembelajaran\n" + (obj.objectives || "-") + "\n\nB. Langkah Pembelajaran\n" + (obj.steps || "-") + "\n\nC. Asesmen & Rubrik\n" + (obj.assessment || "-");
          copyText(txt, "Isi Modul Ajar (disalin siap tempel)");
          m.remove();
          openAuditModalStandalone(obj);
          return;
        }
        writeRppForm(obj, root);
        m.remove();
        toast("Modul Diterapkan", "Isi Studio RPP+ diperbarui dari JSON AI.", "SUKSES");
        openAuditModal(root);
      } catch (e) {
        toast("JSON Belum Valid", e.message, "CEK");
      }
    }
    m.querySelector("#mafApplyJsonBtn").addEventListener("click", function () { parseAndApply(false); });
    m.querySelector("#mafSaveToTplBtn").addEventListener("click", function () { parseAndApply(true); });
  }

  function openTemplateLibraryModal(root) {
    var hasGas = !!getGasEndpoint();
    var m = makeModal(
      "simModulTplModal",
      "Pustaka Template Modul JSON (0 Token) & Bank Modul Bersama",
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;align-items:center;">' +
      '<button type="button" class="btn-primary btn-sm" id="tplSaveCurrentBtn">+ Simpan Draf Saat Ini sebagai Template</button>' +
      '<button type="button" class="btn-outline btn-sm" id="tplExportJsonBtn">Ekspor JSON</button>' +
      '<label class="btn-outline btn-sm" style="cursor:pointer;">Impor JSON<input type="file" id="tplImportFile" accept=".json" style="display:none;"></label>' +
      (hasGas ? '<button type="button" class="btn-outline btn-sm" id="tplPullCloudBtn">☁ Tarik BankModul GAS</button><button type="button" class="btn-outline btn-sm" id="tplPushCloudBtn">↑ Bagikan ke BankModul GAS</button>' : '') +
      '</div>' +
      '<div class="grid-2" style="margin-bottom:8px;">' +
      '<input id="tplSearchInput" class="input" placeholder="Cari judul / mapel / tujuan modul..." />' +
      '<select id="tplFilterSubj" class="select"><option value="">Semua Mapel &amp; Sumber</option><option value="Bahasa Indonesia">Bahasa Indonesia</option><option value="IPA">IPA</option><option value="Matematika">Matematika</option><option value="IPS">IPS</option><option value="KKA">KKA</option><option value="Kokurikuler">Kokurikuler</option><option value="Kustom Guru">Kustom Guru</option><option value="BankModul GAS">BankModul GAS</option></select>' +
      '</div>' +
      '<div id="tplCloudNote" style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">' +
      (hasGas ? "Cloud GAS aktif — guru dapat berbagi template agar hemat kuota AI (0 token)." : "Berfungsi 100% offline dari template bawaan & kustom lokal perangkat.") +
      '</div>' +
      '<div id="tplListWrap" class="grid-2" style="gap:10px;"></div>'
    );

    var cloudItems = [];
    function renderList() {
      var q = String((m.querySelector("#tplSearchInput") && m.querySelector("#tplSearchInput").value) || "").toLowerCase().trim();
      var flt = String((m.querySelector("#tplFilterSubj") && m.querySelector("#tplFilterSubj").value) || "").toLowerCase().trim();
      var all = getCustomTemplates().concat(cloudItems).concat(SEED_TEMPLATES).filter(function (t) {
        var hay = (String(t.title || "") + " " + String(t.subject || "") + " " + String(t.className || "") + " " + String(t.objectives || "") + " " + String(t.source || "")).toLowerCase();
        if (q && hay.indexOf(q) < 0) return false;
        if (flt && hay.indexOf(flt) < 0) return false;
        return true;
      });
      var wrap = m.querySelector("#tplListWrap");
      if (!all.length) {
        wrap.innerHTML = '<div class="sub-card" style="grid-column:1/-1;text-align:center;font-size:0.82rem;opacity:.8;">Tidak ada template yang cocok dengan pencarian/filter.</div>';
        return;
      }
      wrap.innerHTML = all.map(function (t, idx) {
        return '<div class="sub-card" style="display:flex;flex-direction:column;gap:6px;margin:0;">' +
          '<div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
          '<span class="badge">' + esc(t.subject || "-") + ' • ' + esc(t.className || "-") + '</span>' +
          '<span style="font-size:0.7rem;opacity:0.75;">' + esc(t.source || "Template") + ' • ' + esc(t.duration || "-") + '</span>' +
          '</div>' +
          '<strong style="font-size:0.88rem;">' + esc(t.title) + '</strong>' +
          '<div style="font-size:0.76rem;color:var(--text-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + esc(t.objectives || "") + '</div>' +
          '<div style="display:flex;gap:6px;margin-top:auto;">' +
          '<button type="button" class="btn-primary btn-sm" data-use-tpl="' + idx + '">Gunakan (0 Token)</button>' +
          (t.source === "Kustom Guru" ? '<button type="button" class="btn-outline btn-sm" data-del-tpl="' + esc(t.id) + '">Hapus</button>' : '') +
          '</div></div>';
      }).join("");

      wrap.querySelectorAll("[data-use-tpl]").forEach(function (b) {
        b.addEventListener("click", function () {
          var t = all[parseInt(b.getAttribute("data-use-tpl"), 10)];
          if (!t) return;
          writeRppForm(t, root);
          m.remove();
          toast("Template Dipakai", t.title + " siap disesuaikan & dicetak.", "TEMPLATE");
        });
      });
      wrap.querySelectorAll("[data-del-tpl]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-del-tpl");
          saveCustomTemplates(getCustomTemplates().filter(function (x) { return x.id !== id; }));
          renderList();
    m.querySelector("#tplSearchInput").addEventListener("input", renderList);
    m.querySelector("#tplFilterSubj").addEventListener("change", renderList);
        });
      });
    }
    renderList();
    m.querySelector("#tplSearchInput").addEventListener("input", renderList);
    m.querySelector("#tplFilterSubj").addEventListener("change", renderList);

    m.querySelector("#tplSaveCurrentBtn").addEventListener("click", function () {
      var d = readRppForm(root);
      if (!d.title) { toast("Isi Judul Dulu", "Tulis judul modul sebelum menyimpan template.", "CEK"); return; }
      var list = getCustomTemplates();
      list.unshift(Object.assign({}, d, { id: "tpl-usr-" + Date.now(), source: "Kustom Guru" }));
      saveCustomTemplates(list);
      toast("Disimpan", "Draf masuk ke Pustaka Template Lokal.", "TEMPLATE");
      renderList();
    m.querySelector("#tplSearchInput").addEventListener("input", renderList);
    m.querySelector("#tplFilterSubj").addEventListener("change", renderList);
    });

    m.querySelector("#tplExportJsonBtn").addEventListener("click", function () {
      var data = { exportedAt: new Date().toISOString(), templates: getCustomTemplates() };
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "template-modul-sim-sekolah-pro.json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });

    m.querySelector("#tplImportFile").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var parsed = JSON.parse(String(fr.result || "{}"));
          var arr = Array.isArray(parsed) ? parsed : (parsed.templates || [parsed]);
          var cur = getCustomTemplates();
          var added = 0;
          arr.forEach(function (x) {
            if (x && x.title) {
              cur.unshift(Object.assign({}, x, { id: "tpl-usr-" + Date.now() + "-" + added, source: "Kustom Guru" }));
              added++;
            }
          });
          saveCustomTemplates(cur);
          toast("Impor Berhasil", added + " template ditambahkan.", "IMPOR");
          renderList();
    m.querySelector("#tplSearchInput").addEventListener("input", renderList);
    m.querySelector("#tplFilterSubj").addEventListener("change", renderList);
        } catch (err) { toast("Gagal Impor", err.message, "CEK"); }
      };
      fr.readAsText(f);
    });

    var pullBtn = m.querySelector("#tplPullCloudBtn");
    if (pullBtn) {
      pullBtn.addEventListener("click", function () {
        var note = m.querySelector("#tplCloudNote");
        note.textContent = "Mengambil BankModul dari Cloud GAS...";
        callGas("modulBankList", {}).then(function (data) {
          cloudItems = ((data && data.items) || []).map(function (x) {
            return Object.assign({}, x, { source: "BankModul GAS" });
          });
          note.textContent = "Ditemukan " + cloudItems.length + " modul bersama di Cloud GAS.";
          renderList();
    m.querySelector("#tplSearchInput").addEventListener("input", renderList);
    m.querySelector("#tplFilterSubj").addEventListener("change", renderList);
        }).catch(function (err) {
          note.textContent = "Gagal tarik BankModul: " + err.message;
        });
      });
    }

    var pushBtn = m.querySelector("#tplPushCloudBtn");
    if (pushBtn) {
      pushBtn.addEventListener("click", function () {
        var d = readRppForm(root);
        if (!d.title) { toast("Isi Judul Dulu", "Tulis judul sebelum membagikan ke BankModul GAS.", "CEK"); return; }
        var note = m.querySelector("#tplCloudNote");
        note.textContent = "Menyimpan ke BankModul Cloud GAS...";
        callGas("modulBankSave", { module: d }).then(function () {
          note.textContent = "Modul '" + d.title + "' berhasil dibagikan ke BankModul bersama!";
          toast("Tersimpan ke Cloud", "Guru lain kini bisa memakai modul ini tanpa token AI.", "GAS");
        }).catch(function (err) {
          note.textContent = "Gagal simpan BankModul: " + err.message;
        });
      });
    }
  }

  function openAuditModalStandalone(docObj) {
    var res = auditDraft(docObj || readRppForm());
    return renderAuditModal(res);
  }

  function openAuditModal(root) {
    var res = auditDraft(readRppForm(root));
    return renderAuditModal(res);
  }

  function renderAuditModal(res) {
    var rowsHtml = res.checks.map(function (c) {
      return '<div style="display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1px solid var(--border);border-radius:10px;margin-bottom:6px;">' +
        '<span style="font-size:1rem;line-height:1.2;">' + (c.ok ? "✅" : "⚠️") + '</span>' +
        '<div style="flex:1;min-width:0;">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:0.84rem;"><span>' + esc(c.label) + '</span><span>' + c.pts + ' poin</span></div>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">' + esc(c.note) + '</div>' +
        '</div></div>';
    }).join("");

    var m = makeModal(
      "simModulAuditModal",
      "Audit Kualitas Modul Otomatis (0 Token • Standar Kaldik Jatim)",
      '<div style="display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:12px;border:1px solid ' + res.color + ';margin-bottom:12px;flex-wrap:wrap;">' +
      '<div style="font-size:2rem;font-weight:900;color:' + res.color + ';line-height:1;">' + res.score + '<span style="font-size:0.9rem;opacity:0.7;">/100</span></div>' +
      '<div style="flex:1;min-width:180px;">' +
      '<div style="font-weight:800;font-size:0.96rem;">' + esc(res.status) + '</div>' +
      '<div style="font-size:0.78rem;color:var(--text-muted);">' + esc(res.doc.title || "(Tanpa judul)") + ' • ' + esc(res.doc.subject || "-") + ' • ' + esc(res.doc.duration || "-") + '</div>' +
      '</div>' +
      '<button type="button" class="btn-outline btn-sm" id="audCopyBtn">Salin Checklist ke WA</button>' +
      '</div>' +
      rowsHtml
    );
    m.querySelector("#audCopyBtn").addEventListener("click", function () {
      var txt = "Audit Modul Ajar: " + (res.doc.title || "-") + "\nSkor: " + res.score + "/100 (" + res.status + ")\n" +
        res.checks.map(function (c) { return (c.ok ? "[OK] " : "[CEK] ") + c.label + " (" + c.pts + "p): " + c.note; }).join("\n");
      copyText(txt, "Checklist Audit Modul");
    });
  }

  function openQuestionPromptModal(opts) {
    var o = opts || {};
    var defSubj = o.subject || ((S() && S().getState && S().getState().school && S().getState().school.defaultSubject) || "Bahasa Indonesia");
    var m = makeModal(
      "simModulQPromptModal",
      "Prompt Bank Soal HOTS (0 Token) & Impor JSON ke CBT",
      '<div class="sub-card" style="margin-bottom:10px;font-size:0.82rem;">' +
      'Buat 5–20 butir soal PG / Benar-Salah / Isian / Uraian menggunakan <strong>Gemini/ChatGPT/Claude Free Web (0 token API)</strong>, lalu tempel JSON hasilnya untuk langsung masuk ke <strong>Bank Soal &amp; ujian.html</strong>.' +
      '</div>' +
      '<div class="grid-3" style="margin-bottom:8px;">' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Mapel</label><input id="qaiSubj" class="input" value="' + esc(defSubj) + '"></div>' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Jumlah Soal</label><select id="qaiCount" class="select"><option value="5">5 Soal</option><option value="10" selected>10 Soal</option><option value="15">15 Soal</option><option value="20">20 Soal</option></select></div>' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Tipe Dominan</label><select id="qaiType" class="select"><option value="PG">Pilihan Ganda (PG)</option><option value="BENAR_SALAH">Benar-Salah</option><option value="ISIAN">Isian Singkat</option><option value="URAIAN">Uraian HOTS</option><option value="CAMPUR">Campuran AKM</option></select></div>' +
      '</div>' +
      '<div class="grid-2" style="margin-bottom:8px;">' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Materi / Topik</label><input id="qaiTopic" class="input" placeholder="Mis. Teks Deskripsi / PLSV / Ekosistem"></div>' +
      '<div class="field-group" style="margin:0;"><label class="field-label">Kelas &amp; Level</label><input id="qaiLvl" class="input" value="Kelas VII • C3-C5 (HOTS)"></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">Prompt Soal Siap Salin</label><textarea id="qaiPrompt" class="textarea" rows="6" style="font-family:ui-monospace,monospace;font-size:0.74rem;"></textarea></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
      '<button type="button" class="btn-primary btn-sm" id="qaiCopyBtn">Salin Prompt Soal</button>' +
      '<a class="btn-outline btn-sm" href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Gemini Free ↗</a>' +
      '<a class="btn-outline btn-sm" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">ChatGPT Free ↗</a>' +
      '<a class="btn-outline btn-sm" href="https://claude.ai/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Claude Free ↗</a>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">Tempel JSON Array Soal Hasil AI (boleh dengan ```json ... ```)</label><textarea id="qaiJsonIn" class="textarea" rows="6" placeholder=\'[{"type":"PG","level":"C4","prompt":"...","options":["A","B","C","D"],"answer":"A"}]\'></textarea></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">' +
      '<button type="button" class="btn-outline btn-sm" id="qaiDlCbtBtn">Unduh .cbt.json (Siap ujian.html)</button>' +
      '<button type="button" class="btn-primary btn-sm" id="qaiImportBtn">Tambahkan ke Bank Soal &amp; CBT</button>' +
      '</div>'
    );

    function refreshQPrompt() {
      var subj = m.querySelector("#qaiSubj").value.trim() || "Bahasa Indonesia";
      var cnt = m.querySelector("#qaiCount").value;
      var tp = m.querySelector("#qaiType").value;
      var topic = m.querySelector("#qaiTopic").value.trim() || "Materi Inti";
      var lvl = m.querySelector("#qaiLvl").value.trim() || "C4 (HOTS)";
      m.querySelector("#qaiPrompt").value = [
        "Anda adalah penyusun soal AKM/HOTS Kurikulum Merdeka SMP Indonesia.",
        "Buatkan " + cnt + " butir soal dalam FORMAT JSON ARRAY MURNI (tanpa teks pengantar).",
        "- Mata Pelajaran: " + subj,
        "- Materi/Topik: " + topic,
        "- Sasaran/Level: " + lvl,
        "- Tipe Soal: " + (tp === "CAMPUR" ? "Campuran PG, BENAR_SALAH, ISIAN, URAIAN" : tp),
        "- JANGAN cantumkan data pribadi siswa.",
        "",
        "STRUKTUR JSON WAJIB:",
        '[{"type":"PG","subject":"' + subj + '","level":"C4 (HOTS)","prompt":"Pertanyaan stimulus...","options":["Opsi A","Opsi B","Opsi C","Opsi D"],"answer":"A"}]',
        "Catatan: untuk PG, options berisi tepat 4 teks jawaban & answer berupa huruf A/B/C/D. Untuk BENAR_SALAH, options=['Benar','Salah']."
      ].join("\n");
    }
    refreshQPrompt();
    ["#qaiSubj", "#qaiCount", "#qaiType", "#qaiTopic", "#qaiLvl"].forEach(function (sel) {
      m.querySelector(sel).addEventListener("input", refreshQPrompt);
      m.querySelector(sel).addEventListener("change", refreshQPrompt);
    });
    m.querySelector("#qaiCopyBtn").addEventListener("click", function () {
      copyText(m.querySelector("#qaiPrompt").value, "Prompt Bank Soal HOTS");
    });
    function parseQList() {
      var raw = String(m.querySelector("#qaiJsonIn").value || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      var a = raw.indexOf("["), b = raw.lastIndexOf("]");
      var arr = a >= 0 && b > a ? JSON.parse(raw.slice(a, b + 1)) : extractJson(raw);
      if (!Array.isArray(arr)) arr = arr.questions || [arr];
      var subj = m.querySelector("#qaiSubj").value.trim() || defSubj;
      var valid = arr.filter(function (x) { return x && x.prompt; }).map(function (x) {
        var t = String(x.type || "PG").toUpperCase();
        if (["PG", "BENAR_SALAH", "ISIAN", "URAIAN"].indexOf(t) < 0) t = "PG";
        var opts = t === "BENAR_SALAH" ? ["Benar", "Salah"] : (Array.isArray(x.options) ? x.options.map(String) : ["Opsi A", "Opsi B", "Opsi C", "Opsi D"]);
        return {
          id: S() && S().uid ? S().uid("q") : ("q-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)),
          type: t,
          subject: String(x.subject || subj),
          level: String(x.level || "C4 (HOTS)"),
          prompt: String(x.prompt).trim(),
          options: opts,
          answer: String(x.answer || (t === "BENAR_SALAH" ? "Benar" : "A")).trim()
        };
      });
      if (!valid.length) throw new Error("Tidak ada butir soal valid (wajib ada field 'prompt').");
      return { subj: subj, valid: valid };
    }
    m.querySelector("#qaiDlCbtBtn").addEventListener("click", function () {
      try {
        var p = parseQList();
        var topic = m.querySelector("#qaiTopic").value.trim() || ("Latihan " + p.subj);
        var pkg = {
          sessionId: "cbt_" + Date.now(),
          schoolName: (S() && S().getState && S().getState().school && S().getState().school.schoolName) || "SMPN 1 Gondang",
          title: topic,
          subject: p.subj,
          className: "VII-A",
          token: ("AI" + String(Date.now()).slice(-4)),
          durationMinutes: Math.max(15, p.valid.length * 3),
          maxViolations: 3,
          shuffleQuestions: true,
          shuffleOptions: true,
          teacherWhatsApp: "628315882350",
          questions: p.valid.map(function (q) {
            return { id: q.id, type: q.type, prompt: q.prompt, options: q.options || [], answerKey: q.answer };
          })
        };
        var blob = new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "paket-soal-" + p.subj.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".cbt.json";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
        toast("Unduh .cbt.json Berhasil", p.valid.length + " soal siap dibuka di ujian.html (Token: " + pkg.token + ").", "CBT");
      } catch (err) {
        toast("JSON Soal Belum Valid", err.message, "CEK");
      }
    });
    m.querySelector("#qaiImportBtn").addEventListener("click", function () {
      try {
        var valid = parseQList().valid;
        if (S() && typeof S().mutate === "function") {
          S().mutate(function (s) {
            if (!Array.isArray(s.questions)) s.questions = [];
            valid.forEach(function (item) { s.questions.push(item); });
          }, "Impor Soal AI Free", valid.length + " soal ditambahkan");
          m.remove();
          toast("Berhasil Impor Soal", valid.length + " soal ditambahkan ke Bank Soal & siap untuk CBT ujian.html!", "SOAL AI");
          if (typeof o.onDone === "function") o.onDone(valid);
        } else {
          copyText(JSON.stringify(valid, null, 2), valid.length + " soal JSON");
        }
      } catch (err) {
        toast("JSON Soal Belum Valid", err.message, "CEK");
      }
    });
  }

  function openAiProvidersPanelModal() {
    var hasGas = !!getGasEndpoint();
    var m = makeModal(
      "simAiProvidersModal",
      "Status Provider AI Gratis (Cloud GAS Multi-Fallback)",
      '<div id="aipStatusWrap" class="sub-card" style="margin-bottom:10px;font-size:0.84rem;">' +
      (hasGas ? "Memeriksa status Script Properties di Cloud GAS..." : "URL Cloud GAS belum terhubung. Anda tetap bisa memakai <strong>Mode Prompt AI Gratis (0 Token)</strong> di Studio RPP+ &amp; Bank Soal tanpa API key.") +
      '</div>' +
      '<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px;">' +
      'Urutan fallback otomatis di <code>gas/code.gs</code>: <strong>1. Gemini Free</strong> &rarr; <strong>2. OpenRouter (:free)</strong> &rarr; <strong>3. Groq Free</strong>.' +
      '</div>' +
      '<pre style="font-size:0.74rem;padding:10px;border-radius:10px;border:1px solid var(--border);overflow:auto;margin:0 0 10px;">' +
      'GEMINI_API_KEY        = AIza... (Google AI Studio Free)\n' +
      'GEMINI_MODEL          = gemini-2.5-flash (opsional)\n' +
      'OPENROUTER_API_KEY    = sk-or-... (opsional, :free)\n' +
      'OPENROUTER_FREE_MODEL = openrouter/free (opsional)\n' +
      'GROQ_API_KEY          = gsk_... (opsional, super cepat)\n' +
      'GROQ_MODEL            = llama-3.3-70b-versatile (opsional)</pre>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">' +
      '<button type="button" class="btn-outline btn-sm" id="aipCopyPropsBtn">Salin Nama Script Properties</button>' +
      (hasGas ? '<button type="button" class="btn-primary btn-sm" id="aipRefreshBtn">Cek Status Live GAS</button>' : '') +
      '</div>'
    );
    m.querySelector("#aipCopyPropsBtn").addEventListener("click", function () {
      copyText(
        "GEMINI_API_KEY\nGEMINI_MODEL=gemini-2.5-flash\nOPENROUTER_API_KEY\nOPENROUTER_FREE_MODEL=openrouter/free\nGROQ_API_KEY\nGROQ_MODEL=llama-3.3-70b-versatile",
        "Daftar Script Properties AI Gratis"
      );
    });
    function loadStatus() {
      if (!hasGas) return;
      var wrap = m.querySelector("#aipStatusWrap");
      wrap.textContent = "Memeriksa aiProvidersStatus di Cloud GAS...";
      callGas("aiProvidersStatus", {}).then(function (d) {
        function badge(ok, label, model) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px dashed var(--border);">' +
            '<span>' + (ok ? "🟢" : "⚪") + ' <strong>' + esc(label) + '</strong> <small style="opacity:.75;">(' + esc(model) + ')</small></span>' +
            '<span class="badge">' + (ok ? "AKTIF" : "BELUM DIISI") + '</span></div>';
        }
        wrap.innerHTML =
          badge(!!d.gemini, "1. Google AI Studio (Gemini Free)", d.geminiModel || "gemini-2.5-flash") +
          badge(!!d.openrouter, "2. OpenRouter (:free)", d.openrouterModel || "openrouter/free") +
          badge(!!d.groq, "3. Groq Free", d.groqModel || "llama-3.3-70b-versatile") +
          '<div style="font-size:0.75rem;color:var(--text-muted);margin-top:6px;">Key API disimpan aman di Script Properties Google Apps Script (tidak pernah dikirim ke browser).</div>';
      }).catch(function (err) {
        wrap.innerHTML = '<strong>Belum aktif di deployment GAS saat ini:</strong> ' + esc(err.message) +
          '<div style="font-size:0.75rem;margin-top:4px;opacity:.8;">Pastikan file <code>gas/split/</code> terbaru sudah ditempel &amp; di-deploy Versi Baru di Apps Script.</div>';
      });
    }
    var ref = m.querySelector("#aipRefreshBtn");
    if (ref) ref.addEventListener("click", loadStatus);
    if (hasGas) loadStatus();
  }

  global.SimModulAiFree = {
    openPromptBridgeModal: openPromptBridgeModal,
    openTemplateLibraryModal: openTemplateLibraryModal,
    openAuditModal: openAuditModal,
    openQuestionPromptModal: openQuestionPromptModal,
    openAiProvidersPanelModal: openAiProvidersPanelModal,
    auditDraft: auditDraft,
    seedTemplates: SEED_TEMPLATES
  };
})(window);
