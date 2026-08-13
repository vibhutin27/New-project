"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./auth.css";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { type User } from "@supabase/supabase-js";
import { initialActivity, initialDevices } from "../lib/data";
import { Activity, Device, DeviceStatus, DeviceType, Role } from "../lib/types";
import { supabase } from "../lib/supabase";

type IconProps = { size?: number };
const makeIcon = (symbol: string) => function Icon({ size = 18 }: IconProps) { return <span aria-hidden="true" style={{ fontSize: size, lineHeight: 1 }}>{symbol}</span>; };
const AlertTriangle = makeIcon("⚠");
const ArrowRightLeft = makeIcon("⇄");
const Box = makeIcon("▣");
const Camera = makeIcon("◉");
const CheckCircle2 = makeIcon("✓");
const ClipboardList = makeIcon("☷");
const KeyRound = makeIcon("↺");
const PackagePlus = makeIcon("⊞");
const ScanLine = makeIcon("⌗");
const Wrench = makeIcon("⚒");

const recipients = ["Rahul — Engineer", "Meera — Engineer", "Rakesh — Distributor", "SkyNet Distribution — Distributor"];
const deviceTypes: DeviceType[] = ["Outdoor CPE", "Indoor CPE", "Wi-Fi Router", "IPTV Box", "CAT 6 Cable"];
const tabs = ["Overview", "Receive stock", "Distributors", "Engineers", "Access", "Assign devices", "Install / return", "Reports"] as const;
type Tab = (typeof tabs)[number];
type Profile = { id: string; full_name: string; email?: string | null; role: "admin" | "distributor" | "engineer" };
type StockBatch = { id: string; batch_number: string; received_on: string; status: "open" | "closed" };
type AuthMode = "signIn" | "forgotPassword" | "recovery";

function statusClass(status: DeviceStatus) { return status.toLowerCase().replace(" ", "-"); }
function typeFromSerial(serial: string): DeviceType {
  if (serial.toUpperCase().startsWith("CPE")) return "Outdoor CPE";
  if (serial.toUpperCase().startsWith("IND")) return "Indoor CPE";
  if (serial.toUpperCase().startsWith("IPTV")) return "IPTV Box";
  if (serial.toUpperCase().startsWith("CAT")) return "CAT 6 Cable";
  return "Wi-Fi Router";
}
function decodeQr(value: string) {
  const params = new URLSearchParams(value.includes("?") ? value.split("?")[1] : value);
  const field = (names: string[]) => params.get(names[0]) || names.map(name => value.match(new RegExp(`(?:${name})\\s*[:=,-]\\s*([^\\n,;|]+)`, "i"))?.[1]?.trim()).find(Boolean) || "";
  const serial = field(["serial number", "serial", "sn"]);
  const mac = field(["mac address", "mac"]);
  const rawType = field(["type", "device type", "product", "model"]).toLowerCase();
  const type = rawType.includes("outdoor") ? "Outdoor CPE" : rawType.includes("indoor") ? "Indoor CPE" : rawType.includes("iptv") ? "IPTV Box" : rawType.includes("cat") || rawType.includes("cable") ? "CAT 6 Cable" : rawType.includes("router") || rawType.includes("wifi") ? "Wi-Fi Router" : typeFromSerial(serial);
  return { serial, mac, type };
}
function dbType(type: DeviceType) { return type === "Outdoor CPE" ? "outdoor_cpe" : type === "Indoor CPE" ? "indoor_cpe" : type === "IPTV Box" ? "iptv_box" : type === "CAT 6 Cable" ? "cat6_cable" : "wifi_router"; }
function displayType(type: string): DeviceType { return type === "outdoor_cpe" ? "Outdoor CPE" : type === "indoor_cpe" ? "Indoor CPE" : type === "iptv_box" ? "IPTV Box" : type === "cat6_cable" ? "CAT 6 Cable" : "Wi-Fi Router"; }
function displayStatus(status: string): DeviceStatus { return status === "in_stock" ? "In Stock" : status === "assigned" ? "Assigned" : status === "installed" ? "Installed" : status === "faulty" ? "Faulty" : status === "repair" ? "Repair" : "Returned"; }
function titleRole(role: Profile["role"]): Role { return role === "admin" ? "Admin" : role === "distributor" ? "Distributor" : "Engineer"; }

export default function Home() {
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [activity, setActivity] = useState<Activity[]>(initialActivity);
  const [account, setAccount] = useState<User | null>(null);
  const [team, setTeam] = useState<Profile[]>([]);
  const [activeBatch, setActiveBatch] = useState<StockBatch | null>(null);
  const [batchNumber, setBatchNumber] = useState("");
  const [batchDate, setBatchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("Overview");
  const [role, setRole] = useState<Role>("Admin");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanText, setScanText] = useState("");
  const [notice, setNotice] = useState("Ready to track every device.");
  const [selectedSerial, setSelectedSerial] = useState("");
  const [recipient, setRecipient] = useState(recipients[0]);
  const [customer, setCustomer] = useState("");
  const [faultReason, setFaultReason] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>("signIn");
  const [manualSerial, setManualSerial] = useState("");
  const [manualMac, setManualMac] = useState("");
  const [manualType, setManualType] = useState<DeviceType>("Outdoor CPE");
  const [distributorDeviceSerial, setDistributorDeviceSerial] = useState("");
  const [distributorEngineerId, setDistributorEngineerId] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerControlsRef = useRef<IScannerControls | null>(null);

  const refreshData = useCallback(async () => {
    if (!supabase || !account) return;
    const [{ data: profileRows }, { data: deviceRows }, { data: eventRows }, { data: batchRows }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, role").eq("active", true),
      supabase.from("devices").select("*").order("updated_at", { ascending: false }),
      supabase.from("device_events").select("*, devices(serial_number)").order("created_at", { ascending: false }).limit(10),
      supabase.from("stock_batches").select("id, batch_number, received_on, status").eq("status", "open").order("created_at", { ascending: false }).limit(1),
    ]);
    const profiles = (profileRows || []) as Profile[];
    setTeam(profiles);
    const holderName = (id: string | null, customer: string | null) => customer || profiles.find(profile => profile.id === id)?.full_name || "Main Warehouse";
    setDevices(((deviceRows || []) as Record<string, string | null>[]).map(row => ({
      id: row.id!, type: displayType(row.device_type!), serial: row.serial_number!, mac: row.mac_address!, status: displayStatus(row.status!),
      holder: holderName(row.current_holder_id, row.customer_name), holderId: row.current_holder_id, receivedAt: row.distributor_received_at,
      customer: row.customer_name || undefined,
      updatedAt: row.updated_at ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(row.updated_at)) : "Just now",
    })));
    setActivity(((eventRows || []) as Record<string, unknown>[]).map(event => ({
      id: event.id as string, action: displayStatus(event.event_type as string),
      details: `${(event.devices as { serial_number?: string } | null)?.serial_number || "Device"}${event.notes ? ` · ${event.notes}` : ""}`,
      when: new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date(event.created_at as string)),
      tone: event.event_type === "faulty" ? "red" : event.event_type === "installed" ? "green" : event.event_type === "assigned" ? "blue" : "orange",
    })));
    const ownProfile = profiles.find(profile => profile.id === account.id);
    if (ownProfile) setRole(titleRole(ownProfile.role));
    setActiveBatch(((batchRows || []) as StockBatch[])[0] || null);
  }, [account]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setAccount(data.session?.user ?? null);
      setLoading(false);
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "recover") setAuthMode("recovery");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      setAccount(session?.user ?? null);
      if (event === "SIGNED_OUT") setAuthMode("signIn");
      if (event === "PASSWORD_RECOVERY") setAuthMode("recovery");
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (account) void refreshData(); }, [account, refreshData]);
  useEffect(() => {
    if (!supabase) return;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    const code = params.get("code");
    const tokenHash = params.get("token_hash");
    const type = params.get("type");
    if (mode !== "recover" && type !== "recovery" && !code && !tokenHash) return;

    setAuthMode("recovery");
    if (!account) {
      if (code) {
        void supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
          if (error) setNotice(error.message);
        });
      } else if (tokenHash) {
        void supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash }).then(({ error }) => {
          if (error) setNotice(error.message);
        });
      }
    }
  }, [account]);

  const visibleDevices = useMemo(() => role === "Admin" ? devices : devices.filter(d => d.holderId === account?.id), [devices, role, account]);
  const counts = useMemo(() => Object.fromEntries((["In Stock", "Assigned", "Installed", "Faulty"] as DeviceStatus[]).map(status => [status, devices.filter(d => d.status === status).length])), [devices]);
  const stockDevices = devices.filter(d => d.status === "In Stock");
  const actionDevices = devices.filter(d => d.status === "Assigned" || d.status === "Installed");
  const distributorOptions = team.filter(profile => profile.role === "distributor").map(profile => `${profile.full_name} — Distributor`);
  const distributors = team.filter(profile => profile.role === "distributor");
  const engineers = team.filter(profile => profile.role === "engineer");
  const distributorAvailableDevices = devices.filter(device => role === "Distributor" && device.holderId === account?.id && device.status === "Assigned" && device.receivedAt);
  const distributorEngineerOptions = team.filter(profile => profile.role === "engineer");
  const awaitingDistributorReceipt = devices.filter(device => device.status === "Assigned" && device.holderId === account?.id && !device.receivedAt);
  const distributorPendingCount = awaitingDistributorReceipt.length;
  const distributorReadyCount = distributorAvailableDevices.length;
  const distributorInstalledCount = devices.filter(device => role === "Distributor" && device.holderId === account?.id && device.status === "Installed").length;
  const visibleTabs: Tab[] = role === "Admin" ? [...tabs] : role === "Distributor" ? ["Overview", "Assign devices"] : ["Overview", "Install / return"];

  function stopCamera() {
    scannerControlsRef.current?.stop();
    scannerControlsRef.current = null;
  }
  useEffect(() => () => stopCamera(), []);
  function log(action: string, details: string, tone: Activity["tone"]) {
    setActivity(items => [{ id: crypto.randomUUID(), action, details, when: new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date()), tone }, ...items]);
  }
  function generateTemporaryPassword() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    return Array.from(crypto.getRandomValues(new Uint8Array(14)), value => alphabet[value % alphabet.length]).join("");
  }
  async function sendResetEmail(email: string) {
    if (!supabase) return setNotice("Supabase configuration is missing.");
    if (!email.trim()) return setNotice("Enter an email address first.");
    const redirectTo = `${window.location.origin}/?mode=recover`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) return setNotice(error.message);
    setNotice(`Password reset email sent to ${email.trim()}.`);
  }
  async function setTemporaryPassword(userId: string, password: string) {
    if (!supabase) return setNotice("Supabase configuration is missing.");
    if (!password.trim()) return setNotice("Enter a temporary password first.");
    const { data: sessionData } = await supabase.auth.getSession();
    const response = await fetch("/api/admin/password-reset", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(sessionData.session?.access_token ? { Authorization: `Bearer ${sessionData.session.access_token}` } : {}),
      },
      body: JSON.stringify({ userId, password: password.trim() }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return setNotice(payload.error || "Unable to update the password.");
    setNotice("Temporary password updated for the selected user.");
  }
  async function receiveDevice({ serial, mac, type }: { serial: string; mac: string; type: DeviceType }) {
    if (!serial || !mac) return setNotice("QR code must contain a serial number and MAC address.");
    if (devices.some(d => d.serial === serial || d.mac.toLowerCase() === mac.toLowerCase())) return setNotice("This device already exists in inventory.");
    if (!supabase || !account) return setNotice("Please sign in before adding inventory.");
    if (!activeBatch) return setNotice("Create and open a stock batch before scanning devices.");
    const { data, error } = await supabase.from("devices").insert({ device_type: dbType(type), serial_number: serial, mac_address: mac.toUpperCase(), batch_id: activeBatch.id }).select("id").single();
    if (error) return setNotice(error.code === "23505" ? "This device already exists in inventory." : error.message);
    await supabase.from("device_events").insert({ device_id: data.id, event_type: "in_stock", actor_id: account.id, notes: "Received into Main Warehouse" });
    log("Received", `${serial} · ${activeBatch.batch_number}`, "orange");
    setNotice(`${serial} saved in batch ${activeBatch.batch_number}.`); stopCamera(); setScanOpen(false); setScanText(""); setManualSerial(""); setManualMac(""); setManualType("Outdoor CPE"); void refreshData();
  }
  async function createBatch(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !account || !batchNumber.trim()) return setNotice("Enter a batch number first.");
    const { data, error } = await supabase.from("stock_batches").insert({ batch_number: batchNumber.trim(), received_on: batchDate, created_by: account.id }).select("id, batch_number, received_on, status").single();
    if (error) return setNotice(error.code === "23505" ? "That batch number already exists." : error.message);
    setActiveBatch(data as StockBatch); setNotice(`Batch ${data.batch_number} is now open. Start scanning devices.`);
  }
  async function closeBatch() {
    if (!supabase || !activeBatch) return;
    const { error } = await supabase.from("stock_batches").update({ status: "closed", closed_at: new Date().toISOString() }).eq("id", activeBatch.id);
    if (error) return setNotice(error.message);
    setNotice(`Batch ${activeBatch.batch_number} is closed. All its scanned inventory is saved.`); setActiveBatch(null); setBatchNumber(""); void refreshData();
  }
  function submitScan(event: FormEvent) { event.preventDefault(); receiveDevice(decodeQr(scanText)); }
  function submitManualEntry(event: FormEvent) {
    event.preventDefault();
    void receiveDevice({ serial: manualSerial.trim(), mac: manualMac.trim(), type: manualType });
  }
  async function startCamera() {
    try {
      if (!window.isSecureContext) {
        setNotice("iPhone camera needs HTTPS. Open this app using a secure https:// link, then try again.");
        return;
      }
      if (!videoRef.current) return;
      stopCamera();
      setNotice("Point the camera at the device QR code.");
      const reader = new BrowserQRCodeReader();
      scannerControlsRef.current = await reader.decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } }, audio: false },
        videoRef.current,
        result => { if (result) void receiveDevice(decodeQr(result.getText())); },
      );
    } catch { setNotice("Camera access was blocked. On iPhone, use an HTTPS address and allow Camera access when Safari asks."); }
  }
  async function assignDevice(event: FormEvent) {
    event.preventDefault(); const device = devices.find(d => d.serial === selectedSerial); if (!device) return;
    const assignedTo = team.find(profile => `${profile.full_name} — Distributor` === recipient);
    if (!supabase || !account || !assignedTo) return setNotice("Create the distributor account first, then select it here.");
    const { error } = await supabase.from("devices").update({ status: "assigned", current_holder_id: assignedTo.id, assigned_at: new Date().toISOString(), distributor_received_at: null }).eq("id", device.id);
    if (error) return setNotice(error.message);
    await supabase.from("device_events").insert({ device_id: device.id, event_type: "assigned", actor_id: account.id, to_holder_id: assignedTo.id, notes: `Assigned to ${assignedTo.full_name}` });
    log("Assigned", `${device.serial} · ${recipient}`, "blue"); setNotice(`${device.serial} assigned to ${recipient}.`); setSelectedSerial(""); setTab("Overview"); void refreshData();
  }
  async function assignDeviceToEngineer(event: FormEvent) {
    event.preventDefault();
    const device = devices.find(d => d.serial === distributorDeviceSerial);
    const engineer = team.find(profile => profile.id === distributorEngineerId && profile.role === "engineer");
    if (!supabase || !account) return setNotice("Please sign in before assigning devices.");
    if (!device || !engineer) return setNotice("Select an available device and engineer.");
    if (device.holderId !== account.id || device.status !== "Assigned" || !device.receivedAt) return setNotice("Only confirmed devices from your stock can be assigned to an engineer.");
    const { error } = await supabase.from("devices").update({ status: "assigned", current_holder_id: engineer.id, assigned_at: new Date().toISOString() }).eq("id", device.id);
    if (error) return setNotice(error.message);
    await supabase.from("device_events").insert({ device_id: device.id, event_type: "assigned", actor_id: account.id, to_holder_id: engineer.id, notes: `Distributor assigned to ${engineer.full_name}` });
    log("Assigned to engineer", `${device.serial} · ${engineer.full_name}`, "blue");
    setNotice(`${device.serial} assigned to ${engineer.full_name}.`);
    setDistributorDeviceSerial("");
    setDistributorEngineerId("");
    void refreshData();
  }
  async function confirmDistributorReceipt(device: Device) {
    if (!supabase || !account) return;
    const { error } = await supabase.from("devices").update({ distributor_received_at: new Date().toISOString() }).eq("id", device.id);
    if (error) return setNotice(error.message);
    await supabase.from("device_events").insert({ device_id: device.id, event_type: "assigned", actor_id: account.id, notes: "Distributor confirmed receipt" });
    setNotice(`${device.serial} receipt confirmed.`); void refreshData();
  }
  async function addSampleData() {
    if (!supabase || !account) return;
    const holders = team.filter(profile => profile.role !== "admin");
    if (!holders.length) return setNotice("Create at least one distributor or engineer login before adding test data.");
    const suffix = Date.now().toString().slice(-6);
    const types: DeviceType[] = ["Outdoor CPE", "Wi-Fi Router", "IPTV Box", "Indoor CPE", "CAT 6 Cable"];
    const rows = Array.from({ length: 8 }, (_, index) => {
      const holder = index < 3 ? null : holders[(index - 3) % holders.length];
      const distributorConfirmed = holder?.role === "distributor" && index % 2 === 0;
      return {
        device_type: dbType(types[index % types.length]), serial_number: `TEST-${suffix}-${String(index + 1).padStart(2, "0")}`,
        mac_address: `02:AA:26:${suffix.slice(0, 2)}:${suffix.slice(2, 4)}:${String(index + 10).padStart(2, "0")}`,
        status: holder ? "assigned" : "in_stock", current_holder_id: holder?.id || null,
        assigned_at: holder ? new Date().toISOString() : null, distributor_received_at: distributorConfirmed ? new Date().toISOString() : null,
      };
    });
    const { data, error } = await supabase.from("devices").insert(rows).select("id, serial_number, current_holder_id");
    if (error) return setNotice(error.message);
    await supabase.from("device_events").insert((data || []).map(device => ({ device_id: device.id, event_type: device.current_holder_id ? "assigned" : "in_stock", actor_id: account.id, to_holder_id: device.current_holder_id, notes: "Sample test data" })));
    setNotice("Eight sample devices were added: warehouse stock plus distributor and engineer assignments."); void refreshData();
  }
  async function installDevice(event: FormEvent) {
    event.preventDefault(); const device = devices.find(d => d.serial === selectedSerial); if (!device || !customer.trim()) return setNotice("Select a device and enter the customer/site.");
    if (!supabase || !account) return;
    const { error } = await supabase.from("devices").update({ status: "installed", current_holder_id: null, customer_name: customer, installation_address: customer, installed_at: new Date().toISOString() }).eq("id", device.id);
    if (error) return setNotice(error.message);
    await supabase.from("device_events").insert({ device_id: device.id, event_type: "installed", actor_id: account.id, notes: `Installed at ${customer}` });
    log("Installed", `${device.serial} · ${customer}`, "green"); setNotice(`${device.serial} marked installed.`); setSelectedSerial(""); setCustomer(""); setTab("Overview"); void refreshData();
  }
  async function markFaulty(event: FormEvent) {
    event.preventDefault(); const device = devices.find(d => d.serial === selectedSerial); if (!device || !faultReason.trim()) return setNotice("Select a device and enter the fault reason.");
    if (!supabase || !account) return;
    const { error } = await supabase.from("devices").update({ status: "faulty" }).eq("id", device.id);
    if (error) return setNotice(error.message);
    await supabase.from("fault_reports").insert({ device_id: device.id, reported_by: account.id, reason: faultReason });
    await supabase.from("device_events").insert({ device_id: device.id, event_type: "faulty", actor_id: account.id, notes: faultReason });
    log("Fault reported", `${device.serial} · ${faultReason}`, "red"); setNotice(`${device.serial} removed from usable stock and marked faulty.`); setSelectedSerial(""); setFaultReason(""); setTab("Overview"); void refreshData();
  }

  if (loading) return <main className="auth-page"><p>Loading StockFlow…</p></main>;
  if (!account) return <LoginScreen mode={authMode} onModeChange={setAuthMode} onLogin={setAccount} />;

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Box size={19}/></span><div><strong>StockFlow</strong><small>Device control</small></div></div>
      <div className="role-switch"><label>Signed in as</label><strong>{role}</strong><button className="sign-out" onClick={() => void supabase?.auth.signOut()}>Sign out</button></div>
      <nav>{visibleTabs.map(item => <button className={tab === item ? "nav-active" : ""} key={item} onClick={() => setTab(item)}>{item === "Overview" ? <ClipboardList size={17}/> : item === "Receive stock" ? <PackagePlus size={17}/> : item === "Access" ? <KeyRound size={17}/> : item === "Assign devices" ? <ArrowRightLeft size={17}/> : item === "Install / return" ? <CheckCircle2 size={17}/> : <ClipboardList size={17}/>} {item}</button>)}</nav>
      <div className="sidebar-note"><span className="live-dot"/> All changes are recorded in the device history.</div>
    </aside>
    <section className="content">
      <header><div><p className="eyebrow">{role} workspace</p><h1>{tab}</h1><p className="subtle">Track each device from QR scan to final installation.</p></div><button className="primary" onClick={() => activeBatch ? setScanOpen(true) : setTab("Receive stock")}><ScanLine size={18}/> {activeBatch ? "Scan device" : "Open a batch"}</button></header>
      <p className="notice">{notice}</p>
      {tab === "Overview" && <>
        <div className="metrics">
          <Metric label="Warehouse stock" value={counts["In Stock"]} icon={<Box/>} tone="blue"/><Metric label="Assigned" value={counts.Assigned} icon={<ArrowRightLeft/>} tone="orange"/><Metric label="Installed" value={counts.Installed} icon={<CheckCircle2/>} tone="green"/><Metric label="Faulty / unusable" value={counts.Faulty} icon={<AlertTriangle/>} tone="red"/>
        </div>
        <div className="grid-two"><section className="card"><div className="card-title"><div><h2>Today’s movement</h2><p>Latest device activity</p></div><button className="text-button" onClick={() => setTab("Reports")}>View report</button></div><div className="timeline">{activity.slice(0, 5).map(item => <div className="activity" key={item.id}><span className={`activity-icon ${item.tone}`}>{item.tone === "red" ? <AlertTriangle size={16}/> : <CheckCircle2 size={16}/>}</span><div><strong>{item.action}</strong><p>{item.details}</p></div><time>{item.when}</time></div>)}</div></section>
        <section className="card"><div className="card-title"><div><h2>Attention needed</h2><p>Devices outside usable stock</p></div></div>{devices.filter(d => d.status === "Faulty").map(d => <DeviceLine device={d} key={d.id}/>)}</section></div>
        <section className="card"><div className="card-title"><div><h2>Device inventory</h2><p>{visibleDevices.length} visible devices · individual serial/MAC tracking</p></div></div><DeviceTable devices={visibleDevices}/></section>
        {role === "Distributor" && awaitingDistributorReceipt.length > 0 && <section className="card receipt-card"><div className="card-title"><div><h2>Confirm received stock</h2><p>Confirm each device physically received from the Admin.</p></div></div>{awaitingDistributorReceipt.map(device => <div className="device-line" key={device.id}><span className="type-mark">{device.type === "Outdoor CPE" ? "C" : device.type === "IPTV Box" ? "T" : "D"}</span><div><strong>{device.serial}</strong><p>{device.type} · {device.mac}</p></div><button className="primary receipt-button" onClick={() => void confirmDistributorReceipt(device)}>Confirm receipt</button></div>)}</section>}
      </>}
      {tab === "Receive stock" && <section className="card form-card"><h2>Receive stock by batch</h2><p>Create one batch for a delivery. Every scanned device is saved to that batch and becomes warehouse stock.</p>{activeBatch ? <div className="batch-open"><span className="live-dot"/><div><strong>{activeBatch.batch_number}</strong><p>Open since {activeBatch.received_on}</p></div><button className="primary" type="button" onClick={() => setScanOpen(true)}><Camera size={18}/> Scan device</button><button className="text-button" type="button" onClick={() => void closeBatch()}>Close batch</button></div> : <form onSubmit={createBatch}><label>Batch number<input value={batchNumber} onChange={event => setBatchNumber(event.target.value)} placeholder="e.g. AUG-2026-ISP-001" required/></label><label>Received date<input type="date" value={batchDate} onChange={event => setBatchDate(event.target.value)} required/></label><button className="primary" type="submit">Create and open batch</button></form>}<div className="qr-format"><strong>QR data required</strong><span>Scanner reads serial number, MAC address, and device type: Outdoor CPE, Indoor CPE, Wi-Fi Router, IPTV Box, or CAT 6 Cable.</span></div></section>}
      {tab === "Distributors" && role === "Admin" && <section className="card"><div className="card-title"><div><h2>Manage distributors</h2><p>Each distributor sees only devices assigned to their own account.</p></div><button className="primary sample-button" onClick={() => void addSampleData()}>Add sample data</button></div><PeoplePanel people={distributors} devices={devices} empty="No distributor accounts yet. Create them in Supabase Authentication and set their profile role to distributor." /></section>}
      {tab === "Engineers" && role === "Admin" && <section className="card"><div className="card-title"><div><h2>Manage engineers</h2><p>Each engineer sees only devices assigned to their own account.</p></div><button className="primary sample-button" onClick={() => void addSampleData()}>Add sample data</button></div><PeoplePanel people={engineers} devices={devices} empty="No engineer accounts yet. Create them in Supabase Authentication and set their profile role to engineer." /></section>}
      {tab === "Access" && role === "Admin" && <section className="card"><div className="card-title"><div><h2>Reset passwords</h2><p>Send recovery emails or set temporary passwords for any employee or user.</p></div></div><AdminAccessPanel people={team.filter(person => person.email)} onSendReset={sendResetEmail} onSetPassword={setTemporaryPassword} onGeneratePassword={generateTemporaryPassword} /></section>}
      {tab === "Assign devices" && role === "Admin" && <section className="card form-card"><h2>Assign stock to a distributor</h2><p>Select a warehouse device and distributor. The distributor must then confirm receipt from their own login.</p><form onSubmit={assignDevice}><FieldSelect label="Device in warehouse" value={selectedSerial} onChange={setSelectedSerial} options={stockDevices.map(d => `${d.serial} · ${d.type}`)} valueFrom={value => value.split(" · ")[0]}/><FieldSelect label="Distributor" value={recipient} onChange={setRecipient} options={distributorOptions}/><button className="primary" type="submit">Assign to distributor</button></form></section>}
      {tab === "Assign devices" && role === "Distributor" && <div className="distributor-workspace">
        <section className="card distributor-hero">
          <div>
            <p className="eyebrow">Distributor workspace</p>
            <h2>Manage assigned stock and handoffs</h2>
            <p>Confirm delivery from the admin, keep your own stock visible, and hand devices to engineers one by one from the same screen.</p>
          </div>
          <div className="distributor-hero-stats">
            <div className="distributor-pill"><strong>{distributorPendingCount}</strong><span>Pending receipt</span></div>
            <div className="distributor-pill"><strong>{distributorReadyCount}</strong><span>Ready to transfer</span></div>
            <div className="distributor-pill"><strong>{distributorInstalledCount}</strong><span>Installed</span></div>
          </div>
        </section>

        <div className="grid-two distributor-grid">
          <section className="card">
            <div className="card-title">
              <div>
                <h2>My stock</h2>
                <p>Only devices assigned to your account are shown here.</p>
              </div>
            </div>
            <div className="distributor-stack">
              {awaitingDistributorReceipt.length > 0 && <div className="distributor-block"><div className="distributor-block-title"><strong>Awaiting receipt</strong><span>{awaitingDistributorReceipt.length} device{awaitingDistributorReceipt.length === 1 ? "" : "s"}</span></div>{awaitingDistributorReceipt.map(device => <div className="device-line distributor-line" key={device.id}><span className="type-mark">{device.type === "Outdoor CPE" ? "C" : device.type === "IPTV Box" ? "T" : "D"}</span><div><strong>{device.serial}</strong><p>{device.type} · {device.mac}</p></div><button className="primary receipt-button" onClick={() => void confirmDistributorReceipt(device)}>Confirm receipt</button></div>)}</div>}
              <div className="distributor-block"><div className="distributor-block-title"><strong>Ready to transfer</strong><span>{distributorAvailableDevices.length} device{distributorAvailableDevices.length === 1 ? "" : "s"}</span></div>{distributorAvailableDevices.length ? distributorAvailableDevices.map(device => <div className="device-line distributor-line" key={device.id}><span className="type-mark">{device.type === "Outdoor CPE" ? "C" : device.type === "IPTV Box" ? "T" : "D"}</span><div><strong>{device.serial}</strong><p>{device.type} · {device.mac}</p></div><span className={`badge ${statusClass(device.status)}`}>{device.status}</span></div>) : <div className="empty-panel">Confirm received stock first. Once it is accepted, it will appear here for manual transfer.</div>}</div>
            </div>
          </section>

          <section className="card form-card distributor-transfer-card">
            <div className="card-title">
              <div>
                <h2>Transfer to engineer</h2>
                <p>Select only from your confirmed devices, then assign to an engineer.</p>
              </div>
            </div>
            <form onSubmit={assignDeviceToEngineer} className="distributor-transfer-form">
              <FieldSelect label="Available device" value={distributorDeviceSerial} onChange={setDistributorDeviceSerial} options={distributorAvailableDevices.map(d => `${d.serial} · ${d.type}`)} valueFrom={value => value.split(" · ")[0]}/>
              <FieldSelect label="Engineer" value={distributorEngineerId} onChange={setDistributorEngineerId} options={distributorEngineerOptions.map(person => `${person.id} · ${person.full_name}`)} valueFrom={value => value.split(" · ")[0]}/>
              <button className="primary" type="submit">Assign to engineer</button>
            </form>
            {!distributorAvailableDevices.length && <div className="qr-format"><strong>No available devices yet</strong><span>Confirm stock in the receipt queue first. After that, the confirmed devices will appear in the dropdown.</span></div>}
            <div className="distributor-note">
              <strong>Workflow</strong>
              <span>Admin assigns stock to you, you confirm it here, then you hand it to an engineer when needed.</span>
            </div>
          </section>
        </div>
      </div>}
      {tab === "Install / return" && <div className="grid-two"><section className="card form-card"><h2>Complete installation</h2><p>Marks the unit installed and links it to the customer site.</p><form onSubmit={installDevice}><FieldSelect label="Assigned device" value={selectedSerial} onChange={setSelectedSerial} options={actionDevices.filter(d => d.status === "Assigned").map(d => `${d.serial} · ${d.holder}`)} valueFrom={value => value.split(" · ")[0]}/><label>Customer / installation location<input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Customer name · area/site"/></label><button className="primary" type="submit">Mark installed</button></form></section><section className="card form-card fault-card"><h2><Wrench size={20}/> Report a faulty device</h2><p>This removes it from usable stock until repaired and approved by an admin.</p><form onSubmit={markFaulty}><FieldSelect label="Device" value={selectedSerial} onChange={setSelectedSerial} options={devices.filter(d => d.status !== "Faulty").map(d => `${d.serial} · ${d.status}`)} valueFrom={value => value.split(" · ")[0]}/><label>Fault reason<input value={faultReason} onChange={e => setFaultReason(e.target.value)} placeholder="e.g. no power, damaged port"/></label><button className="danger" type="submit">Mark as faulty</button></form></section></div>}
      {tab === "Reports" && <section className="card"><div className="card-title"><div><h2>End-of-day report</h2><p>31 July 2026 · organization-wide summary</p></div><button className="text-button" onClick={() => window.print()}>Print report</button></div><div className="report-grid"><Report label="Received today" value={activity.filter(a => a.action === "Received").length}/><Report label="Assigned today" value={activity.filter(a => a.action === "Assigned").length}/><Report label="Installed today" value={activity.filter(a => a.action === "Installed").length}/><Report label="Faulty today" value={activity.filter(a => a.action === "Fault reported").length}/></div><h3>Current stock accountability</h3><DeviceTable devices={devices}/></section>}
    </section>
    {scanOpen && <div className="modal-backdrop"><div className="modal"><button className="close" onClick={() => { stopCamera(); setScanOpen(false); }}>×</button><p className="eyebrow">Open batch · {activeBatch?.batch_number}</p><h2>Scan or enter the device</h2><p>Use your phone camera if the QR works. If not, enter the serial, MAC, and type manually and save it into the open batch.</p><video className="camera" ref={videoRef} muted playsInline/><button className="camera-button" onClick={startCamera}><Camera size={18}/> Use phone camera</button><div className="or"><span/>or enter manually<span/></div><form className="manual-entry" onSubmit={submitManualEntry}><label>Serial number<input value={manualSerial} onChange={e => setManualSerial(e.target.value)} placeholder="CPE-26-000184" /></label><label>MAC address<input value={manualMac} onChange={e => setManualMac(e.target.value)} placeholder="A4:7B:9D:21:8C:10" /></label><label>Device type<select value={manualType} onChange={e => setManualType(e.target.value as DeviceType)}>{deviceTypes.map(type => <option key={type} value={type}>{type}</option>)}</select></label><button className="primary" type="submit">Save manually</button></form><div className="or"><span/>or paste QR data<span/></div><form onSubmit={submitScan}><label>QR code contents<input value={scanText} onChange={e => setScanText(e.target.value)} placeholder="serial=...&mac=...&type=..."/></label><button className="primary" type="submit">Save into batch</button></form></div></div>}
  </main>;
}

function Metric({ label, value, icon, tone }: { label: string; value: number; icon: React.ReactNode; tone: string }) { return <div className={`metric ${tone}`}><span>{icon}</span><div><p>{label}</p><strong>{value}</strong></div></div>; }
function Report({ label, value }: { label: string; value: number }) { return <div className="report"><strong>{value}</strong><span>{label}</span></div>; }
function FieldSelect({ label, value, onChange, options, valueFrom = value => value }: { label: string; value: string; onChange: (value: string) => void; options: string[]; valueFrom?: (value: string) => string }) { return <label>{label}<select value={value ? options.find(option => valueFrom(option) === value) ?? value : ""} onChange={e => onChange(valueFrom(e.target.value))}><option value="">Select a device</option>{options.map(option => <option key={option}>{option}</option>)}</select></label>; }
function DeviceLine({ device }: { device: Device }) { return <div className="device-line"><span className="type-mark">{device.type === "Outdoor CPE" ? "C" : device.type === "Wi-Fi Router" ? "R" : "T"}</span><div><strong>{device.serial}</strong><p>{device.holder} · {device.mac}</p></div><span className={`badge ${statusClass(device.status)}`}>{device.status}</span></div>; }
function DeviceTable({ devices }: { devices: Device[] }) { return <div className="table-wrap"><table><thead><tr><th>Device</th><th>Serial / MAC</th><th>Current holder</th><th>Status</th><th>Updated</th></tr></thead><tbody>{devices.map(device => <tr key={device.id}><td>{device.type}</td><td><strong>{device.serial}</strong><small>{device.mac}</small></td><td>{device.holder}</td><td><span className={`badge ${statusClass(device.status)}`}>{device.status}</span></td><td>{device.updatedAt}</td></tr>)}</tbody></table></div>; }
function PeoplePanel({ people, devices, empty }: { people: Profile[]; devices: Device[]; empty: string }) {
  if (!people.length) return <p className="empty-panel">{empty}</p>;
  return <div className="people-grid">{people.map(person => {
    const assigned = devices.filter(device => device.holderId === person.id);
    const awaiting = assigned.filter(device => device.status === "Assigned" && !device.receivedAt).length;
    return <div className="person-card" key={person.id}><span className="type-mark">{person.full_name.slice(0, 1).toUpperCase()}</span><div><strong>{person.full_name}</strong><p>{titleRole(person.role)} · {assigned.length} assigned device{assigned.length === 1 ? "" : "s"}</p>{person.role === "distributor" && awaiting > 0 && <small>{awaiting} awaiting receipt confirmation</small>}</div></div>;
  })}</div>;
}

function AdminAccessPanel({ people, onSendReset, onSetPassword, onGeneratePassword }: { people: Profile[]; onSendReset: (email: string) => Promise<void>; onSetPassword: (userId: string, password: string) => Promise<void>; onGeneratePassword: () => string }) {
  const [selectedId, setSelectedId] = useState(people[0]?.id ?? "");
  const [temporaryPassword, setTemporaryPassword] = useState(onGeneratePassword());
  const selectedPerson = people.find(person => person.id === selectedId) ?? people[0];
  const stats = useMemo(() => {
    const total = people.length;
    const admins = people.filter(person => person.role === "admin").length;
    const distributors = people.filter(person => person.role === "distributor").length;
    const engineers = people.filter(person => person.role === "engineer").length;
    return { total, admins, distributors, engineers };
  }, [people]);

  useEffect(() => {
    if (!people.length) return;
    if (!selectedPerson) setSelectedId(people[0].id);
  }, [people, selectedPerson]);

  if (!people.length) return <p className="empty-panel">No user emails found yet. Add email addresses to your Supabase profiles first.</p>;

  return <div className="access-grid">
    <div className="access-hero">
      <div>
        <p className="eyebrow">Security center</p>
        <h3>Manage login access in one place</h3>
        <p>Send recovery emails, issue temporary passwords, and keep every account ready for field work.</p>
      </div>
      <div className="access-stat-row">
        <div className="access-stat"><strong>{stats.total}</strong><span>Accounts</span></div>
        <div className="access-stat"><strong>{stats.distributors}</strong><span>Distributors</span></div>
        <div className="access-stat"><strong>{stats.engineers}</strong><span>Engineers</span></div>
      </div>
    </div>

    <div className="access-card access-card-main">
      <div className="access-card-header">
        <div>
          <h3>Choose a user</h3>
          <p>Select the account you want to help regain access.</p>
        </div>
        <span className="access-pill">Admin only</span>
      </div>
      <label>User
        <select value={selectedPerson?.id ?? ""} onChange={event => { setSelectedId(event.target.value); setTemporaryPassword(onGeneratePassword()); }}>
          {people.map(person => <option key={person.id} value={person.id}>{person.full_name} · {titleRole(person.role)} · {person.email}</option>)}
        </select>
      </label>
      <div className="access-context">
        <span>{selectedPerson?.full_name}</span>
        <small>{selectedPerson?.email}</small>
      </div>
      <div className="access-actions">
        <button className="primary" type="button" onClick={() => selectedPerson?.email ? void onSendReset(selectedPerson.email) : undefined}>Send reset link</button>
        <button className="ghost-button" type="button" onClick={() => setTemporaryPassword(onGeneratePassword())}>Generate password</button>
      </div>
      <label>Temporary password
        <input value={temporaryPassword} onChange={event => setTemporaryPassword(event.target.value)} />
      </label>
      <button className="danger" type="button" onClick={() => selectedPerson ? void onSetPassword(selectedPerson.id, temporaryPassword) : undefined}>Set temporary password</button>
    </div>
    <div className="access-card access-list">
      <div className="access-card-header">
        <div>
          <h3>Users with email</h3>
          <p>Quick actions for the people on your team.</p>
        </div>
        <span className="access-pill muted">{stats.admins} admins</span>
      </div>
      {people.map(person => <div className={`access-row ${person.id === selectedPerson?.id ? "active" : ""}`} key={person.id}><div className="access-row-main"><strong>{person.full_name}</strong><p>{titleRole(person.role)} · {person.email}</p></div><div className="access-inline"><button className="text-button" type="button" onClick={() => void onSendReset(person.email || "")}>Reset email</button><button className="text-button" type="button" onClick={() => { setSelectedId(person.id); setTemporaryPassword(onGeneratePassword()); }}>Temp password</button></div></div>)}
    </div>
  </div>;
}

function LoginScreen({ mode, onModeChange, onLogin }: { mode: AuthMode; onModeChange: (mode: AuthMode) => void; onLogin: (user: User) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase configuration is missing.");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMessage(error.message);
    if (data.user) onLogin(data.user);
  }
  async function requestReset(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase configuration is missing.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/?mode=recover` });
    if (error) return setMessage(error.message);
    setMessage(`We sent a recovery link to ${email}.`);
    onModeChange("signIn");
  }
  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase configuration is missing.");
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return setMessage("Recovery session is missing. Open the password reset link from your email again.");
    if (!newPassword.trim()) return setMessage("Enter a new password.");
    if (newPassword !== confirmPassword) return setMessage("Passwords do not match.");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return setMessage(error.message);
    await supabase.auth.signOut();
    setPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setMessage("Password updated. Please sign in again with your new password.");
    onModeChange("signIn");
  }
  return <main className="auth-page"><section className="auth-card"><div className="brand"><span className="brand-mark"><Box size={19}/></span><div><strong>StockFlow</strong><small>Device control</small></div></div>{mode === "recovery" ? <><h1>Set a new password</h1><p>Use this screen after opening the reset link from your email.</p><form onSubmit={updatePassword}><label>New password<input type="password" value={newPassword} onChange={event => setNewPassword(event.target.value)} required /></label><label>Confirm password<input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required /></label><button className="primary" type="submit">Update password</button></form><button className="text-button auth-switch" type="button" onClick={() => onModeChange("signIn")}>Back to sign in</button></> : mode === "forgotPassword" ? <><h1>Reset password</h1><p>We’ll email a secure recovery link to the address on file.</p><form onSubmit={requestReset}><label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><button className="primary" type="submit">Send reset link</button></form><button className="text-button auth-switch" type="button" onClick={() => onModeChange("signIn")}>Back to sign in</button></> : <><h1>Sign in</h1><p>Use your admin, distributor, or engineer account.</p><form onSubmit={submit}><label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><label>Password<input type="password" value={password} onChange={event => setPassword(event.target.value)} required /></label><button className="primary" type="submit">Sign in</button></form><button className="text-button auth-switch" type="button" onClick={() => onModeChange("forgotPassword")}>Forgot password?</button></>}{message && <p className="auth-message">{message}</p>}</section></main>;
}
