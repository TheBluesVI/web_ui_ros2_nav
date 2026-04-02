const API_BASE = "http://localhost:3001";

export async function fetchStations() {
  const res = await fetch(`${API_BASE}/stations`);
  if (!res.ok) throw new Error("Failed to fetch stations");
  return res.json();
}

export async function setStationPosition(payload) {
  const res = await fetch(`${API_BASE}/stations/set-position`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to set station position");
  }

  return res.json();
}

export async function goToStation(payload) {
  const res = await fetch(`${API_BASE}/stations/go`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to go to station");
  }

  return res.json();
}

export async function resetAllStationStatus() {
  const res = await fetch(`${API_BASE}/stations/reset-status`, {
    method: "PATCH",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to reset station status");
  }

  return res.json();
}

export async function deleteStationByName(name) {
  const res = await fetch(`${API_BASE}/stations/${encodeURIComponent(name)}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete station");
  }

  return res.json();
}

export async function deleteAllStations() {
  const res = await fetch(`${API_BASE}/stations`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete all stations");
  }

  return res.json();
}