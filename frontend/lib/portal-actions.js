export function getPortalAction(role, resource, resourceId) {
  if (role === "admin" || role === "ukm_admin") {
    const query = resource === "event" ? `tab=advanced&eventId=${encodeURIComponent(resourceId)}` : `tab=advanced&recruitmentId=${encodeURIComponent(resourceId)}`;
    return {
      label: resource === "event" ? "Kelola event" : "Kelola recruitment",
      href: `/manage?${query}`,
    };
  }
  return {
    label: resource === "event" ? "Daftar event" : "Daftar sekarang",
    href: null,
  };
}
