const { default: makeWASocket, useMultiFileAuthState } = require("@whiskeysockets/baileys");
const pino = require("pino");
const express = require("express");
const app = express();
app.get("/", (req,res)=>res.send("Bot is running"));
app.listen(process.env.PORT || 3000);
async function start(){
const { state, saveCreds } = await useMultiFileAuthState("auth");
const sock = makeWASocket({ auth: state, logger: pino({level:"silent"}) });
if(!sock.authState.creds.registered){
setTimeout(async()=>{
try{ const c = await sock.requestPairingCode(process.env.NUMBER || "992000000000"); console.log("CODE:",c); }catch(e){console.log(e)}
},3000)
}
sock.ev.on("creds.update", saveCreds);
sock.ev.on("connection.update", async (up)=>{
const { connection, lastDisconnect } = up;
if(connection==="close"){ const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== 401; console.log("closed, reconnecting"); if(shouldReconnect) start(); }
else if(connection==="open"){ console.log("READY"); }
});
sock.ev.on("messages.upsert", async ({messages})=>{
const m = messages[0];
if(!m.message || m.key.fromMe) return;
const text = m.message.conversation || m.message.extendedTextMessage?.text;
if(!text) return;
const jid = m.key.remoteJid;
try{
let res = await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+process.env.GROQ_API_KEY,'Content-Type':'application/json'},body: JSON.stringify({model:'llama-3.3-70b-versatile',messages:[{role:'system',content:'Ту ёрдамчии точикзабон хасти. Хамеша ба точики, кутох ва дустона чавоб дех.'},{role:'user',content:text}]})});
let data = await res.json();
let reply = data.choices[0].message.content;
await sock.sendMessage(jid,{text:reply},{quoted:m});
}catch(e){ console.log(e); }
});
}
start();
