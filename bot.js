const { default: makeWASocket, useMultiFileAuthState } = require("@whiskeysockets/baileys")
const pino = require("pino")
async function start(){
const { state, saveCreds } = await useMultiFileAuthState("auth")
const sock = makeWASocket({ auth: state, logger: pino({level:"silent"}) })
if(!sock.authState.creds.registered){
setTimeout(async()=>{
try{ const c = await sock.requestPairingCode("992901805807"); console.log("PAIRING CODE:", c) }catch(e){ console.log("Pairing error", e) }
},3000)
}
sock.ev.on("creds.update", saveCreds)
sock.ev.on("connection.update", async (update)=>{
const { connection, lastDisconnect } = update
if(connection==="close"){
const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== 401
console.log("connection closed, reconnecting:", shouldReconnect)
if(shouldReconnect) start()
}else if(connection==="open"){ console.log("Connected!") }
})
sock.ev.on("messages.upsert", async ({messages})=>{
const m = messages[0]
if(!m.message || m.key.fromMe) return
const text = m.message.conversation || m.message.extendedTextMessage?.text || ""
const from = m.key.remoteJid
if(!text) return
try{
const prompt = encodeURIComponent("You are a helpful WhatsApp assistant. Answer in the same language the user writes in. Be short and friendly. User: " + text)
const res = await fetch("https://text.pollinations.ai/" + prompt)
let reply = await res.text()
if(!reply) reply = "Фаҳмидам, боз гӯй?"
await sock.sendMessage(from, { text: reply.slice(0,3000) })
}catch(e){ await sock.sendMessage(from, { text: "Салом! Ман онлайн ҳастам. Саволатро навиш!" }) }
})
}
start()
