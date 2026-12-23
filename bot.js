const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const qrcode = require('qrcode-terminal')
const pino = require('pino')

let ownerActive = false
let lastOwnerMsg = 0

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth')
  const sock = makeWASocket({ auth: state, logger: pino({level:'silent'}) })
  sock.ev.on('creds.update', saveCreds)
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect, qr } = u
    if (qr) qrcode.generate(qr, { small: true })
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      if (shouldReconnect) start()
    }
    if (connection === 'open') console.log('✅ БОТ ДАРГИР ШУД!')
  })

  sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages[0]
    if (!msg.message || msg.key.fromMe) return
    const from = msg.key.remoteJid
    const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase()

    // Агар ту навиштӣ - бот 10 дақиқа хомӯш
    // Ин барои вақте ки ту худаш дар чат ҳастӣ
    if (msg.key.participant) { lastOwnerMsg = Date.now() }

    // Санҷ: агар ту ҳозир фаъол бошӣ, ҷавоб надиҳ
    if (Date.now() - lastOwnerMsg < 10*60*1000 && from.includes('120363')) { return }

    let reply = ''
    if (text.includes('салом') || text.includes('سلام') || text.includes('привет') || text.includes('hello') || text.includes('hi')) {
      reply = 'Салом! 👋 Ман боти Сулаймон ҳастам. Ҳозир Сулаймон банд аст, баъдтар ҷавоб медиҳад. / سلام! من ربات سلیمان هستم.'
    } else if (text.includes('чи хел') || text.includes('чӣ хел') || text.includes('как дела') || text.includes('how are')) {
      reply = 'Хуб, рахмат! Шумо чи хел? 😊'
    } else if (text.includes('нарх') || text.includes('قیمت') || text.includes('цена') || text.includes('price')) {
      reply = 'Барои нарх ба Сулаймон нависед, ҳозир банд аст. Лутфан паёматонро гузоред.'
    } else if (text) {
      reply = 'Паёматонро гирифтам! ✅ Сулаймон ба зудӣ ҷавоб медиҳад. / پیام شما رسید!'
    }

    if (reply) await sock.sendMessage(from, { text: reply })
  })
}
start()

require("http").createServer((req,res)=>{res.end("Bot is alive")}).listen(process.env.PORT||3000)
