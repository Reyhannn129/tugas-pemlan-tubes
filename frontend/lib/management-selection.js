export function resolveManagementSelection(requestedId, items, label) {
  if (requestedId && !items.some((item) => item.id === requestedId)) {
    return {
      id: "",
      error: `${label} ini bukan bagian dari UKM yang Anda kelola`,
    };
  }
  return {
    id: requestedId || items[0]?.id || "",
    error: "",
  };
}
