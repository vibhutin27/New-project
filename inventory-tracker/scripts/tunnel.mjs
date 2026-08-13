import localtunnel from "localtunnel";

const port = Number(process.env.PORT || 3001);
const tunnel = await localtunnel({ port });

console.log(`Inventory test link: ${tunnel.url}`);
console.log("Keep this command running while testing on iPhone.");

tunnel.on("close", () => console.log("Tunnel closed."));
setInterval(() => {}, 60_000);
