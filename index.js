require("dotenv").config();
const fs = require('fs');

// .env dosyasını anlık izleme
fs.watchFile('.env', () => {
    require('dotenv').config({ override: true });
    console.log('[SİSTEM] .env dosyası güncellendi, değişkenler yeniden yüklendi.');
});

const { Database } = require("metusbase");
const db = new Database("db.json");

const { Client, GatewayIntentBits, Partials, EmbedBuilder, AuditLogEvent, Collection } = require("discord.js");
const { readdirSync } = require("fs");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildEmojisAndStickers,
        GatewayIntentBits.GuildIntegrations,
        GatewayIntentBits.GuildWebhooks,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    shards: "auto",
    partials: [Partials.Message, Partials.Channel, Partials.GuildMember, Partials.User]
});

global.client = client;
client.commands = new Collection();
global.commands = [];

readdirSync('./commands').forEach(f => {
    if (!f.endsWith(".js")) return;
    const props = require(`./commands/${f}`);
    
    global.commands.push({
        name: props.name.toLowerCase(),
        description: props.description,
        options: props.options,
        dm_permission: false,
        type: 1
    });

    client.commands.set(props.name.toLowerCase(), props);
    console.log(`[COMMAND] ${props.name} komutu yüklendi.`);
});


readdirSync('./events').forEach(e => {
    if (!e.endsWith(".js")) return;
    const eve = require(`./events/${e}`);
    const name = e.split(".")[0];
    client.on(name, (...args) => {
        eve(client, ...args)
    });
    console.log(`[EVENT] ${name} eventi yüklendi.`);
});

const guardCache = new Map();

const isWhitelisted = (userId) => {
    if (userId === client.user.id) return true; 
    const wlUsers = (process.env.WHITELIST_USERS || "").split(",");
    return wlUsers.includes(userId);
};

const checkLimit = (userId, limitKey, limitAmount) => {
    const key = `${userId}-${limitKey}`;
    const userData = guardCache.get(key) || { count: 0, timestamp: Date.now() };
    const maxLimit = parseInt(limitAmount);

    if (Date.now() - userData.timestamp > 60000) {
        userData.count = 1;
    } else {
        userData.count += 1;
    }
    
    userData.timestamp = Date.now();
    guardCache.set(key, userData);

    return {
        count: userData.count,
        limit: maxLimit,
        remaining: Math.max(0, maxLimit - userData.count),
        exceeded: userData.count > maxLimit
    };
};

const sendAuditLog = async (guild, executor, reason, limitInfo, isWl) => {
    const logChannel = guild.channels.cache.get(process.env.LOG_CHANNEL);
    if (!logChannel) return;

    let embedColor = 0x3498DB; // Normal: Mavi
    let statusText = "İşlem Tespit Edildi";

    if (isWl) {
        embedColor = 0x57F287; // Whitelist: Yeşil
        statusText = "Güvenli İşlem (Whitelist)";
    } else if (limitInfo.exceeded) {
        embedColor = 0xED4245; // Ceza: Kırmızı
        statusText = "Limit Aşıldı - Ceza Uygulandı";
    } else if (limitInfo.remaining === 0) {
        embedColor = 0xE67E22; // Son Hak: Turuncu
        statusText = "Kritik Eşik - Son Hak!";
    }

    const embed = new EmbedBuilder()
        .setColor(embedColor)
        .setAuthor({ name: `🛡️ Koruma Sistemi | ${statusText}`, iconURL: guild.iconURL({ dynamic: true }) })
        .setDescription(`**${executor.tag}** bir işlem gerçekleştirdi.`)
        .addFields(
            { name: "👤 Sorumlu", value: `<@${executor.id}> (\`${executor.id}\`)`, inline: true },
            { name: "📋 İşlem", value: `\`${reason}\``, inline: true },
            { name: "\u200B", value: "\u200B", inline: true }, // Boşluk
            { name: "📊 Kullanım", value: `\`${limitInfo.count} / ${limitInfo.limit}\``, inline: true },
            { name: "⏳ Kalan Hak", value: `\`${isWl ? "∞" : limitInfo.remaining}\``, inline: true },
            { name: "⚙️ Durum", value: `\`${isWl ? "Bağışık" : (limitInfo.exceeded ? "Cezalandırıldı" : "Güvenli")}\``, inline: true }
        )
        .setTimestamp()
        .setFooter({ text: "MetuS Guard Logs" });

    await logChannel.send({ embeds: [embed] });
};

const punishUser = async (guild, userId, reason) => {
    try {
        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) return;

        const punishmentType = process.env.PUNISHMENT_TYPE || "BAN";
        
        if (punishmentType === "BAN" && member.bannable) {
            await member.ban({ reason: `[Guard] ${reason} - Limit Aşımı` });
        } else if (punishmentType === "KICK" && member.kickable) {
            await member.kick(`[Guard] ${reason} - Limit Aşımı`);
        }
    } catch (error) {
        console.error(`[GUARD HATA]:`, error);
    }
};


const handleGuard = async (guild, auditType, limitEnvKey, reason) => {
    if (!guild) return;
    await new Promise(r => setTimeout(r, 1000)); 

    const fetchedLogs = await guild.fetchAuditLogs({ limit: 1, type: auditType }).catch(() => null);
    if (!fetchedLogs) return;
    
    const log = fetchedLogs.entries.first();
    if (!log || (Date.now() - log.createdTimestamp > 5000)) return; 

    const { executor } = log;
    if (!executor || executor.id === client.user.id) return;

    const isWl = isWhitelisted(executor.id);
    const limit = process.env[limitEnvKey] || 3;
    
    // Limit kontrolü
    const limitInfo = isWl 
        ? { count: 0, limit: "∞", remaining: "∞", exceeded: false } 
        : checkLimit(executor.id, limitEnvKey, limit);

    // Her durumda log gönder
    await sendAuditLog(guild, executor, reason, limitInfo, isWl);

    // Limit aşıldıysa cezalandır
    if (limitInfo.exceeded) {
        await punishUser(guild, executor.id, reason);
    }
};


client.on("channelCreate", (channel) => handleGuard(channel.guild, AuditLogEvent.ChannelCreate, "CHANNEL_CREATE_LIMIT", "Kanal Oluşturma"));
client.on("channelDelete", (channel) => handleGuard(channel.guild, AuditLogEvent.ChannelDelete, "CHANNEL_DELETE_LIMIT", "Kanal Silme"));
client.on("channelUpdate", (oldCh, newCh) => handleGuard(newCh.guild, AuditLogEvent.ChannelUpdate, "CHANNEL_UPDATE_LIMIT", "Kanal Güncelleme"));

client.on("roleCreate", (role) => handleGuard(role.guild, AuditLogEvent.RoleCreate, "ROLE_CREATE_LIMIT", "Rol Oluşturma"));
client.on("roleDelete", (role) => handleGuard(role.guild, AuditLogEvent.RoleDelete, "ROLE_DELETE_LIMIT", "Rol Silme"));
client.on("roleUpdate", (oldRole, newRole) => handleGuard(newRole.guild, AuditLogEvent.RoleUpdate, "ROLE_UPDATE_LIMIT", "Rol Güncelleme"));

client.on("emojiCreate", (emoji) => handleGuard(emoji.guild, AuditLogEvent.EmojiCreate, "EMOJI_LIMIT", "Emoji Ekleme"));
client.on("emojiUpdate", (oldEm, newEm) => handleGuard(newEm.guild, AuditLogEvent.EmojiUpdate, "EMOJI_LIMIT", "Emoji Güncelleme"));
client.on("stickerCreate", (sticker) => handleGuard(sticker.guild, AuditLogEvent.StickerCreate, "STICKER_LIMIT", "Sticker Ekleme"));
client.on("stickerDelete", (sticker) => handleGuard(sticker.guild, AuditLogEvent.StickerDelete, "STICKER_LIMIT", "Sticker Silme"));


client.on("guildBanAdd", (ban) => handleGuard(ban.guild, AuditLogEvent.MemberBanAdd, "BAN_LIMIT", "Ban Atma"));
client.on("guildMemberRemove", (member) => handleGuard(member.guild, AuditLogEvent.MemberKick, "KICK_LIMIT", "Kick Atma"));
client.on("guildMemberAdd", async (member) => {
    if (member.user.bot) handleGuard(member.guild, AuditLogEvent.BotAdd, "BOT_ADD_LIMIT", "Bot Ekleme");
});


client.on("guildUpdate", (oldG, newG) => handleGuard(newG, AuditLogEvent.GuildUpdate, "GUILD_UPDATE_LIMIT", "Sunucu Ayarı Güncelleme"));
client.on("webhookUpdate", (channel) => handleGuard(channel.guild, AuditLogEvent.WebhookCreate, "WEBHOOK_LIMIT", "Webhook İşlemi"));



process.on("unhandledRejection", (reason, p) => console.log(reason, p));
process.on("uncaughtException", async (error) => console.log("Bir hata oluştu! " + error));

client.login(process.env.TOKEN);