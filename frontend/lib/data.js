const now = Date.now();

export const samplePortalData = {
  events: [
    {
      id: "event-design-sprint",
      title: "Campus Design Sprint",
      description: "Rancang solusi digital kecil yang membantu aktivitas kampus.",
      starts_at: new Date(now + 1000 * 60 * 60 * 24 * 6).toISOString(),
      deadline: new Date(now + 1000 * 60 * 60 * 24 * 3).toISOString(),
      quota: 120,
      registered_count: 76,
      ukm_name: "Kreasi Digital",
      category: "Workshop",
    },
    {
      id: "event-night-run",
      title: "Night Run for Campus",
      description: "Lari santai, komunitas baru, dan penggalangan dana sosial.",
      starts_at: new Date(now + 1000 * 60 * 60 * 24 * 12).toISOString(),
      deadline: new Date(now + 1000 * 60 * 60 * 24 * 9).toISOString(),
      quota: 240,
      registered_count: 191,
      ukm_name: "Lembaga Olahraga",
      category: "Community",
    },
    {
      id: "event-open-mic",
      title: "Open Mic: Suara Baru",
      description: "Panggung kecil untuk musik, puisi, dan cerita mahasiswa.",
      starts_at: new Date(now + 1000 * 60 * 60 * 24 * 18).toISOString(),
      deadline: new Date(now + 1000 * 60 * 60 * 24 * 15).toISOString(),
      quota: 80,
      registered_count: 32,
      ukm_name: "Seni Panggung",
      category: "Showcase",
    },
  ],
  recruitments: [
    {
      id: "recruitment-kreasi",
      title: "Open Recruitment 2027",
      description: "Bangun portofolio dan produk digital bersama tim lintas jurusan.",
      deadline: new Date(now + 1000 * 60 * 60 * 24 * 10).toISOString(),
      announced_at: null,
      ukm_name: "Kreasi Digital",
      divisions: [
        { name: "Riset", quota: 8 },
        { name: "Produk", quota: 12 },
      ],
      accent: "lime",
    },
    {
      id: "recruitment-olahraga",
      title: "Rekrutmen Pengurus Baru",
      description: "Perkuat ekosistem olahraga kampus lewat program mingguan.",
      deadline: new Date(now + 1000 * 60 * 60 * 24 * 16).toISOString(),
      announced_at: null,
      ukm_name: "Lembaga Olahraga",
      divisions: [
        { name: "Program", quota: 10 },
        { name: "Media", quota: 6 },
      ],
      accent: "orange",
    },
  ],
};

async function fetchList(path) {
  const baseUrl = typeof window === "undefined"
    ? `${process.env.BACKEND_URL || "http://127.0.0.1:8000"}/api/v1`
    : "/api/backend/v1";
  const response = await fetch(`${baseUrl}/${path}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`API ${path} returned ${response.status}`);
  }
  return response.json();
}

export async function fetchPortalData() {
  try {
    const data = await fetchList("portal");
    return {
      data: {
        events: data.events || [],
        recruitments: data.recruitments || [],
      },
      source: "api",
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: samplePortalData,
      source: "sample",
      errorMessage: "Backend belum terhubung. Menampilkan data demo yang aman untuk presentasi.",
    };
  }
}
