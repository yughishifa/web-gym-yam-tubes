import { apiRequest } from "./apiClient";

const COACH_PROFILE_KEY = "gymyam_coach_profile_v1";
const COACH_SESSIONS_KEY = "gymyam_coach_sessions_v1";

export const MOCK_COACH_PROFILE = {
  idCoach: 1,
  nama: "Coach Gym Yam",
  spesialisasi: "Strength & Conditioning",
  bio: "Pendampingan latihan terstruktur untuk member.",
  ketersediaan: true,
};

export const MOCK_COACH_SESSIONS = [
  {
    idSesi: 42,
    idMember: 7,
    namaMember: "Yughi Test",
    tanggalSesi: "2026-12-28T09:00:00",
    statusSesi: "SCHEDULED",
    riwayatCatatan: [],
  },
];

function extractArray(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
}

function readStorageMap(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStorageMap(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan error storage
  }
}

export function getLocalCoachProfile(coachId) {
  if (!coachId) return null;
  const map = readStorageMap(COACH_PROFILE_KEY);
  return map[String(coachId)] || null;
}

export function saveLocalCoachProfile(coachId, profile) {
  if (!coachId) return;
  const map = readStorageMap(COACH_PROFILE_KEY);
  map[String(coachId)] = profile;
  writeStorageMap(COACH_PROFILE_KEY, map);
}

export function getLocalCoachSessions(coachId) {
  if (!coachId) return null;
  const map = readStorageMap(COACH_SESSIONS_KEY);
  return map[String(coachId)] || null;
}

export function saveLocalCoachSessions(coachId, sessions) {
  if (!coachId) return;
  const map = readStorageMap(COACH_SESSIONS_KEY);
  map[String(coachId)] = sessions;
  writeStorageMap(COACH_SESSIONS_KEY, map);
}

export async function fetchCoaches() {
  const res = await apiRequest("/api/coaches", { method: "GET" });
  return extractArray(res);
}

export async function fetchCoachProfile(coachId) {
  if (!coachId) throw new Error("coachId tidak valid.");
  return apiRequest(
    `/api/coach/profile?coachId=${encodeURIComponent(coachId)}`,
    { method: "GET" }
  );
}

export async function updateCoachProfile(payload) {
  const coachId = payload?.coachId ?? payload?.idCoach;
  if (!coachId) throw new Error("coachId tidak valid.");

  return apiRequest("/api/coach/profile", {
    method: "PATCH",
    body: JSON.stringify({
      coachId: Number(coachId),
      spesialisasi: String(payload?.spesialisasi ?? "").trim(),
      bio: String(payload?.bio ?? "").trim(),
      ketersediaan: Boolean(payload?.ketersediaan),
    }),
  });
}

export async function fetchCoachMembers(coachId) {
  if (!coachId) throw new Error("coachId tidak valid.");
  const res = await apiRequest(
    `/api/coach/members?coachId=${encodeURIComponent(coachId)}`,
    { method: "GET" }
  );
  return extractArray(res);
}

export async function updateCoachAvailability(coachId, ketersediaan) {
  if (!coachId) throw new Error("coachId tidak valid.");
  return apiRequest("/api/coach/availability", {
    method: "PATCH",
    body: JSON.stringify({
      coachId: Number(coachId),
      ketersediaan: Boolean(ketersediaan),
    }),
  });
}

export async function createBimbinganSesi(payload) {
  return apiRequest("/api/bimbingan/sesi", {
    method: "POST",
    body: JSON.stringify({
      memberId: Number(payload.memberId),
      coachId: Number(payload.coachId),
      tanggalSesi: payload.tanggalSesi || null,
      catatanAwal: payload.catatanAwal ?? payload.catatan ?? "",
    }),
  });
}

export async function saveSessionProgress(payload) {
  const idSesi = payload?.idSesi ?? payload?.sesiId ?? null;
  const catatan = payload?.catatan ?? payload?.catatanBimbingan ?? "";

  if (idSesi) {
    return apiRequest("/api/bimbingan/sesi", {
      method: "PATCH",
      body: JSON.stringify({
        idSesi: Number(idSesi),
        catatanBimbingan: catatan,
      }),
    });
  }

  return createBimbinganSesi({
    memberId: payload?.memberId,
    coachId: payload?.coachId,
    tanggalSesi: payload?.tanggalSesi,
    catatanAwal: catatan,
  });
}

export async function fetchMemberRiwayat(memberId, coachId) {
  if (!memberId) throw new Error("memberId tidak valid.");
  const coachQuery =
    coachId != null && coachId !== ""
      ? `&coachId=${encodeURIComponent(coachId)}`
      : "";
  const res = await apiRequest(
    `/api/bimbingan/riwayat?memberId=${encodeURIComponent(memberId)}${coachQuery}`,
    { method: "GET" }
  );
  return extractArray(res);
}

export async function fetchMemberCoach(memberId) {
  if (!memberId) throw new Error("memberId tidak valid.");
  return apiRequest(
    `/api/member/coach?memberId=${encodeURIComponent(memberId)}`,
    { method: "GET" }
  );
}

export async function updateBimbinganSesi(payload) {
  if (!payload?.idSesi) throw new Error("idSesi wajib diisi.");
  const body = { idSesi: Number(payload.idSesi) };
  if (payload.statusSesi != null) body.statusSesi = payload.statusSesi;
  if (payload.catatanBimbingan != null) body.catatanBimbingan = payload.catatanBimbingan;
  if (payload.memberId != null) body.memberId = Number(payload.memberId);

  return apiRequest("/api/bimbingan/sesi", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}