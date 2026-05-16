// SES VE DEBUG HATALARINI ENGELLEMEK İÇİN EN ÜSTE EKLE
process.env.DISCORDJS_SELF_NO_VOICE = 'true'; 

const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { Client: SelfClient } = require('discord.js-selfbot-v13');
require('dotenv').config();

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

const aktifSpamlar = new Map();

async function spamBaslat(token, channelId, mesaj) {
    const self = new SelfClient({ checkUpdate: false });

    self.on('ready', async () => {
        console.log(`⚡ ${self.user.tag} MAKSİMUM HIZDA mesaj gönderimine başladı.`);
        
        // 500 ms (0.5 Saniye) - Discord'un izin verdiği en yüksek üst sınırdır.
        const interval = setInterval(async () => {
            try {
                const channel = await self.channels.fetch(channelId);
                if (channel) {
                    await channel.send(mesaj);
                }
            } catch (err) {
                console.log(`❌ Hız Limiti veya Erişim Hatası: ${err.message}`);
                // Kanal silinirse veya hesaba bir kısıtlama gelirse sistemi durdurur
                if (err.message.includes("Unknown") || err.message.includes("Permissions") || err.message.includes("Unauthorized")) {
                    clearInterval(interval);
                    self.destroy();
                }
            }
        }, 500); 

        aktifSpamlar.set(token, interval);
    });

    self.login(token).catch(() => console.log("🚫 Geçersiz Token!"));
}

client.once('ready', () => {
    console.log(`${client.user.tag} Aktif! .spam yazarak paneli açabilirsin.`);
});

client.on('messageCreate', async (m) => {
    if (m.author.bot || !m.content.startsWith('.spam')) return;

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('kur_fast').setLabel('Maksimum Hızda Başlat').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('dur_fast').setLabel('Sistemi Durdur').setStyle(ButtonStyle.Secondary)
    );

    await m.reply({ content: "**SPAM PANELİ**", components: [row] });
});

client.on('interactionCreate', async (i) => {
    if (i.isButton()) {
        if (i.customId === 'kur_fast') {
            const modal = new ModalBuilder().setCustomId('m_spam_fast').setTitle('Hızlı Spam Bilgileri');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('t').setLabel("Hesap Tokeni").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('k').setLabel("Kanal ID").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ms').setLabel("Gönderilecek Mesaj").setStyle(TextInputStyle.Paragraph).setRequired(true))
            );
            await i.showModal(modal);
        }
        if (i.customId === 'dur_fast') {
            aktifSpamlar.forEach((v) => clearInterval(v));
            aktifSpamlar.clear();
            await i.reply({ content: "🛑 Tüm hızlı gönderimler durduruldu.", ephemeral: true });
        }
    }

    if (i.isModalSubmit() && i.customId === 'm_spam_fast') {
        const t = i.fields.getTextInputValue('t');
        const k = i.fields.getTextInputValue('k');
        const ms = i.fields.getTextInputValue('ms');
        
        await i.reply({ content: "🚀 Maksimum hızda işlem başlatıldı! Hesap kanala akıyor...", ephemeral: true });
        spamBaslat(t, k, ms);
    }
});

client.login(process.env.TOKEN);