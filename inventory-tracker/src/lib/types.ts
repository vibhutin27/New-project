export type DeviceType = "Outdoor CPE" | "Indoor CPE" | "Wi-Fi Router" | "IPTV Box" | "CAT 6 Cable";
export type DeviceStatus = "In Stock" | "Assigned" | "Installed" | "Faulty" | "Returned" | "Repair";
export type Role = "Admin" | "Distributor" | "Engineer";

export type Device = {
  id: string;
  type: DeviceType;
  serial: string;
  mac: string;
  status: DeviceStatus;
  holder: string;
  holderId?: string | null;
  receivedAt?: string | null;
  updatedAt: string;
  customer?: string;
};

export type Activity = { id: string; action: string; details: string; when: string; tone: "green" | "blue" | "orange" | "red" };
