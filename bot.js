const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys")
const pino = require("pino")
async function start(){
const { state, saveCreds } = await useMultiFileAuthState("auth")
const sock = makeWASocket({ auth: state, logger: pino({level:"silent"}), printQRInTerminal: false, browser: ["Ubuntu","Chrome","22.04"] })
if(!sock.authState.creds.registered){
setTimeout(async()=>{
try{
const c = await sock.requestPairingCode("992901805807")
console.log("PAIRING CODE:", c)
}catch(e){ console.log("Pairing error", e) }
},3000)
}
sock.ev.on("creds.update", saveCreds)
sock.ev.on("connection.update", async (update)=>{
const { connection, lastDisconnect } = update
if(connection==="close"){
const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
console.log("connection closed, reconnecting:", shouldReconnect)
if(shouldReconnect) start()
}else if(connection==="open"){ console.log("Connected!") }
})
sock.ev.on("messages.upsert", async ({messages})=>{
const m = messages[0]
if(!m.message || m.key.fromMe) return
const text = m.message.conversation || m.message.extendedTextMessage?.text || ""
const from = m.key.remoteJid
console.log("Message:", text)
if(text.toLowerCase()==="hi" || text.toLowerCase()==="hello"){
await sock.sendMessage(from, {text:"Hello! Bot is online"})
}
})
}
start()
require("http").createServer((req,res)=>{res.end("Bot is alive")}).listen(process.env.PORT||3000)
