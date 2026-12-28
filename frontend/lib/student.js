import { apiRequest } from "./api";

export const isRegistrationActive = (registration) => registration?.status === "registered";

export const getEvent = (id) => apiRequest(`/events/${id}`);
export const getRecruitment = (id) => apiRequest(`/recruitments/${id}`);
export const getRecruitmentDivisions = (id) => apiRequest(`/recruitments/${id}/divisions`);
export const getMyRegistration = (id) => apiRequest(`/events/${id}/registrations/me`);
export const registerForEvent = (id, details) => apiRequest(`/events/${id}/registrations`, { method: "POST", body: details });
export const cancelEventRegistration = (id) => apiRequest(`/events/${id}/registrations/me`, { method: "DELETE" });
export const submitApplication = (id, payload) => apiRequest(`/recruitments/${id}/applications`, { method: "POST", body: payload });
export const listApplications = () => apiRequest("/applications/me");
export const listApplicationEvaluations = (id) => apiRequest(`/applications/${id}/evaluations`);
export const getProfile = () => apiRequest("/me");
export const updateProfile = (payload) => apiRequest("/me", { method: "PATCH", body: payload });
export const changePassword = (payload) => apiRequest("/me/password", { method: "POST", body: payload });
export const listNotifications = () => apiRequest("/notifications");
export const markNotificationRead = (id) => apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () => apiRequest("/notifications/read-all", { method: "POST" });
