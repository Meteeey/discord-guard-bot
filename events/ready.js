const { REST, Routes, ActivityType } = require('discord.js');

module.exports = async (client) => {
    console.log(`\x1b[36m%s\x1b[0m`, `==================================================`);
    console.log(`\x1b[32m%s\x1b[0m`, `[BAĞLANTI] ${client.user.tag} aktif hale getirildi.`);
    console.log(`\x1b[36m%s\x1b[0m`, `==================================================`);

    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

    try {
        console.log(`\x1b[33m%s\x1b[0m`, `[KOMUT] ${global.commands.length} adet slash komutu tanımlanıyor...`);

        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: global.commands },
        );

        console.log(`\x1b[32m%s\x1b[0m`, `[KOMUT] Slash komutları başarıyla API'ye yüklendi.`);
    } catch (error) {
        console.error(`\x1b[31m%s\x1b[0m`, `[HATA] Komutlar senkronize edilemedi:`, error);
    }

    const wlCount = (process.env.WHITELIST_USERS || "").split(",").filter(id => id.length > 5).length;

    client.user.setPresence({
        activities: [{ 
            name: `${client.guilds.cache.size} Sunucu & ${wlCount} Özel Üye`, 
            type: ActivityType.Watching 
        }],
        status: 'dnd',
    });

    console.log(`\x1b[35m%s\x1b[0m`, `[SİSTEM] Koruma kalkanları %100 kapasiteyle çalışıyor.`);
    console.log(`\x1b[36m%s\x1b[0m`, `==================================================`);
};
