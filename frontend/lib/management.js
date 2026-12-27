import { apiRequest } from "./api";

export const listEvents = () => apiRequest("/events");
export const createEvent = (payload) => apiRequest("/events", { method: "POST", body: payload });
export const updateEvent = (id, payload) => apiRequest(`/events/${id}`, { method: "PATCH", body: payload });
export const deleteEvent = (id) => apiRequest(`/events/${id}`, { method: "DELETE" });

export const listRecruitments = () => apiRequest("/recruitments");
export const createRecruitment = (payload) => apiRequest("/recruitments", { method: "POST", body: payload });
export const updateRecruitment = (id, payload) => apiRequest(`/recruitments/${id}`, { method: "PATCH", body: payload });
export const deleteRecruitment = (id) => apiRequest(`/recruitments/${id}`, { method: "DELETE" });
export const announceRecruitment = (id) => apiRequest(`/recruitments/${id}/announce`, { method: "POST" });
export const setRecruitmentQuota = (recruitmentId, divisionId, quota) => apiRequest(`/recruitments/${recruitmentId}/divisions/${divisionId}?quota=${encodeURIComponent(quota)}`, { method: "PUT" });

export const listApplications = (recruitmentId) => apiRequest(`/recruitments/${recruitmentId}/applications`);
export const updateApplicationStatus = (id, status) => apiRequest(`/applications/${id}/status`, { method: "PATCH", body: { status } });
export const evaluateApplication = (id) => apiRequest(`/applications/${id}/evaluations`, { method: "POST" });
export const listEventRegistrations = (eventId) => apiRequest(`/events/${eventId}/registrations`);
export const listRecruitmentDivisions = (recruitmentId) => apiRequest(`/recruitments/${recruitmentId}/divisions`);
export const listApplicationEvaluations = (applicationId) => apiRequest(`/applications/${applicationId}/evaluations`);
export const getReportSummary = () => apiRequest("/reports/summary");
export const getDocumentDownload = (documentId) => apiRequest(`/documents/${documentId}/download`);

export const listMyUkm = () => apiRequest("/ukm/mine");
export const createUkm = (payload) => apiRequest("/ukm", { method: "POST", body: payload });
export const updateUkm = (id, payload) => apiRequest(`/ukm/${id}`, { method: "PATCH", body: payload });
export const deleteUkm = (id) => apiRequest(`/ukm/${id}`, { method: "DELETE" });
export const listMembers = (ukmId) => apiRequest(`/ukm/${ukmId}/members`);
export const addMember = (ukmId, userId) => apiRequest(`/ukm/${ukmId}/members?user_id=${encodeURIComponent(userId)}`, { method: "POST" });
export const removeMember = (ukmId, userId) => apiRequest(`/ukm/${ukmId}/members/${userId}`, { method: "DELETE" });
export const listDivisions = (ukmId) => apiRequest(`/ukm/${ukmId}/divisions`);
export const createDivision = (ukmId, payload) => apiRequest(`/ukm/${ukmId}/divisions`, { method: "POST", body: payload });
export const updateDivision = (id, payload) => apiRequest(`/divisions/${id}`, { method: "PATCH", body: payload });
export const deleteDivision = (id) => apiRequest(`/divisions/${id}`, { method: "DELETE" });

export const listUsers = () => apiRequest("/users");
export const updateUser = (id, payload) => apiRequest(`/users/${id}`, { method: "PATCH", body: payload });
export const deleteUser = (id) => apiRequest(`/users/${id}`, { method: "DELETE" });
export const getDashboard = () => apiRequest("/dashboard");
export const getAuditLogs = () => apiRequest("/audit-logs");
export const getReports = () => apiRequest("/reports");
