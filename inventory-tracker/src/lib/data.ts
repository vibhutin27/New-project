import { Activity, Device } from "./types";

export const initialDevices: Device[] = [
  { id: "1", type: "Outdoor CPE", serial: "CPE-26-000184", mac: "A4:7B:9D:21:8C:10", status: "In Stock", holder: "Main Warehouse", updatedAt: "Today, 09:42" },
  { id: "2", type: "Wi-Fi Router", serial: "RTR-26-000752", mac: "B8:2C:1D:44:92:01", status: "Assigned", holder: "Rahul — Engineer", updatedAt: "Today, 10:15" },
  { id: "3", type: "IPTV Box", serial: "IPTV-26-000399", mac: "00:16:3E:7A:19:CE", status: "Installed", holder: "Anita Sharma", customer: "Anita Sharma · Sector 5", updatedAt: "Today, 11:10" },
  { id: "4", type: "Outdoor CPE", serial: "CPE-26-000185", mac: "A4:7B:9D:21:8C:11", status: "Faulty", holder: "Rakesh — Distributor", updatedAt: "Today, 11:32" },
  { id: "5", type: "Wi-Fi Router", serial: "RTR-26-000753", mac: "B8:2C:1D:44:92:02", status: "In Stock", holder: "Main Warehouse", updatedAt: "Yesterday, 16:25" },
  { id: "6", type: "IPTV Box", serial: "IPTV-26-000400", mac: "00:16:3E:7A:19:CF", status: "Assigned", holder: "Rakesh — Distributor", updatedAt: "Yesterday, 15:05" },
];

export const initialActivity: Activity[] = [
  { id: "a1", action: "Fault reported", details: "CPE-26-000185 · reported by Rakesh", when: "11:32", tone: "red" },
  { id: "a2", action: "Installed", details: "IPTV-26-000399 · Anita Sharma, Sector 5", when: "11:10", tone: "green" },
  { id: "a3", action: "Assigned", details: "RTR-26-000752 · Rahul — Engineer", when: "10:15", tone: "blue" },
  { id: "a4", action: "Received", details: "CPE-26-000184 · Main Warehouse", when: "09:42", tone: "orange" },
];
