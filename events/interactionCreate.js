const { EmbedBuilder, InteractionType } = require("discord.js");
const { Database } = require("metusbase");
const db = new Database("db.json");

module.exports = async (client, interaction) => {
    if (!interaction.guild) return;

    // Slash Komutlarını İşle
    if (interaction.type === InteractionType.ApplicationCommand) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            await command.run(client, interaction, process.env, db);
        } catch (error) {
            console.error(`[INTERACTION ERROR] ${interaction.commandName}:`, error);
            const errorEmbed = new EmbedBuilder()
                .setColor(0xED4245)
                .setTitle("⚠️ Bir Hata Oluştu")
                .setDescription("Komut çalıştırılırken teknik bir sorun meydana geldi.")
                .setTimestamp();

            if (interaction.deferred || interaction.replied) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }

    // Buton Etkileşimlerini İşle
    if (interaction.isButton()) {
        const [action, userId] = interaction.customId.split("_");

        if (action === "messageDelete") {
            if (interaction.user.id !== userId) {
                return interaction.reply({ content: "Bu butonu sadece mesajı oluşturan kişi kullanabilir.", ephemeral: true });
            }
            try {
                await interaction.message.delete();
            } catch (e) {
                // Mesaj zaten silinmiş olabilir veya yetki yoktur
            }
        }
    }
};
