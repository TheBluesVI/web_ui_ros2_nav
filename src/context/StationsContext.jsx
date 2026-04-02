// src/context/StationsContext.jsx
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  fetchStations,
  setStationPosition,
  goToStation,
  resetAllStationStatus,
  deleteStationByName,
  deleteAllStations,
} from "../lib/stationApi";
import {
  sendGoalPose,
  addNavStatusListener,
  connectRosbridge,
  waitForNavDone,
} from "../hooks/rosNav";

const StationsContext = createContext(null);

export function StationsProvider({ children }) {
  const [stations, setStations] = useState([]);
  const [currentStation, setCurrentStation] = useState(null);
  const stationsRef = useRef([]);
  const autoRunningRef = useRef(false);
  const currentStationRef = useRef(null);

  // Sync stations vào ref tránh stale closure
  useEffect(() => {
    stationsRef.current = stations;
  }, [stations]);

  // Kết nối ROSBridge và load station khi app khởi động
  useEffect(() => {
    connectRosbridge();
    loadStations();
  }, []);

  // Lắng nghe status navigation từ ROSBridge
  useEffect(() => {
    const unsubscribe = addNavStatusListener(async (statusCode) => {
      try {
        if ([4, 5, 6].includes(statusCode)) {
          const resetList = await resetAllStationStatus();
          setStations((prev) =>
            prev.map((item) => resetList.find((row) => row.name === item.name) ?? item)
          );
        }
      } catch (error) {
        console.error("nav status handle error:", error);
      }
    });
    return unsubscribe;
  }, []);

  const loadStations = async () => {
    try {
      const data = await fetchStations();
      setStations(data);
    } catch (error) {
      console.error("loadStations error:", error);
    }
  };

  const mergeByPrevOrder = (prev, updatedList) =>
    prev.map((item) => updatedList.find((row) => row.name === item.name) ?? item);

  const updateStationPosition = async ({ name, position }) => {
    try {
      const updated = await setStationPosition({ name, position });
      setStations((prev) => {
        const index = prev.findIndex((item) => item.name === updated.name);
        if (index !== -1) {
          const next = [...prev];
          next[index] = updated;
          return next;
        }
        return [...prev, updated];
      });
      return updated;
    } catch (error) {
      console.error("updateStationPosition error:", error);
      throw error;
    }
  };

  const goStation = async ({ name }) => {
    try {
      const updatedList = await goToStation({ name });
      setStations((prev) => mergeByPrevOrder(prev, updatedList));
      return updatedList;
    } catch (error) {
      console.error("goStation error:", error);
      throw error;
    }
  };

  const resetStatus = async () => {
    try {
      const updatedList = await resetAllStationStatus();
      setStations((prev) => mergeByPrevOrder(prev, updatedList));
      return updatedList;
    } catch (error) {
      console.error("resetStatus error:", error);
      throw error;
    }
  };

  const reorderStations = (nextStations) => setStations(nextStations);

  const deleteStation = async (name) => {
    try {
      const updated = await deleteStationByName(name);
      const updatedNames = new Set(updated.map((item) => item.name));
      setStations((prev) => prev.filter((item) => updatedNames.has(item.name)));
    } catch (error) {
      console.error("deleteStation error:", error);
      throw error;
    }
  };

  const clearStations = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa tất cả station không?")) return;
    try {
      await deleteAllStations();
      setStations([]);
    } catch (error) {
      console.error("clearStations error:", error);
      throw error;
    }
  };

  const runAutoStations = async () => {
    if (autoRunningRef.current) return;
    autoRunningRef.current = true;

    try {
      const orderSnapshot = [...stationsRef.current];

      for (let i = 0; i < orderSnapshot.length; i++) {
        const activeStation = orderSnapshot[i];
        currentStationRef.current = activeStation.name;
        setCurrentStation(activeStation.name);

        // 1. GỬI LỆNH TỌA ĐỘ TRƯỚC (hàm sendGoalPose đã tự xử lý dọn dẹp biến chờ)
        sendGoalPose({
          position: activeStation.position,
          frameId: "map",
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        });

        // 2. CHỜ PHẢN HỒI SAU (rất an toàn, bắt được cả những phản hồi siêu nhanh)
        const [updatedList] = await Promise.all([
          goStation({ name: activeStation.name }),
          waitForNavDone(15000),
        ]);

        setStations((prev) => mergeByPrevOrder(prev, updatedList));
      }
    } catch (error) {
      console.error("runAutoStations error:", error);
      throw error;
    } finally {
      autoRunningRef.current = false;
      currentStationRef.current = null;
      setCurrentStation(null);
    }
  };

  return (
    <StationsContext.Provider
      value={{
        stations,
        currentStation,
        loadStations,
        updateStationPosition,
        goStation,
        resetStatus,
        reorderStations,
        deleteStation,
        clearStations,
        runAutoStations,
      }}
    >
      {children}
    </StationsContext.Provider>
  );
}

export function useStations() {
  const context = useContext(StationsContext);
  if (!context) throw new Error("useStations must be used inside StationsProvider");
  return context;
}