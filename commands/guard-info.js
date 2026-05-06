const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

module.exports = {
  name: "guard-info",
  description: `Sunucunun aktif Guard (Koruma) limitlerini ve ayarlarını gösterir.`,
  options: [],

  run: async (client, interaction, config, db) => {
    await interaction.deferReply();

    if (!interaction.member.permissions.has("Administrator")) {
      return interaction.editReply({ content: "Bu komutu kullanmak için `Yönetici` yetkisine sahip olmalısın.", ephemeral: true });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Danger)
        .setLabel("Mesajı Sil")
        .setCustomId("messageDelete_" + interaction.user.id)
    );

    const wlUsersCount = (process.env.WHITELIST_USERS || "").split(",").filter(id => id.length > 5).length;

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setAuthor({ 
        name: `🛡️ MetuS Guard | Güvenlik ve Limit Paneli`, 
        iconURL: interaction.guild.iconURL({ dynamic: true }) 
      })
      .setThumbnail(client.user.displayAvatarURL())
      .setDescription("Aşağıda, sunucunuzu koruyan aktif limitler ve güvenlik ayarları listelenmiştir. Limit aşımı durumunda sistem otomatik müdahale eder.")
      .addFields([
        { name: "📁 Kanal Koruma", value: `\`${process.env.CHANNEL_DELETE_LIMIT || 1} İşlem / Dk\``, inline: true },
        { name: "📝 Rol Koruma", value: `\`${process.env.ROLE_DELETE_LIMIT || 1} İşlem / Dk\``, inline: true },
        { name: "🔨 Ban Koruma", value: `\`${process.env.BAN_LIMIT || 2} İşlem / Dk\``, inline: true },
        { name: "👢 Kick Koruma", value: `\`${process.env.KICK_LIMIT || 2} İşlem / Dk\``, inline: true },
        { name: "⚙️ Sunucu Ayarları", value: `\`${process.env.GUILD_UPDATE_LIMIT || 1} İşlem / Dk\``, inline: true },
        { name: "🤖 Bot Koruması", value: `\`${process.env.BOT_ADD_LIMIT || 1} İşlem / Dk\``, inline: true },
        { name: "⚖️ Uygulanan Ceza", value: `\`${process.env.PUNISHMENT_TYPE || "BAN"}\``, inline: true },
        { name: "🌟 Güvenli Liste", value: `\`${wlUsersCount} Kullanıcı\``, inline: true }
      ])
      .setFooter({ 
        text: `🛡️ Güvenlik sistemi aktif ve izliyor.`, 
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }) 
      })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed], components: [row] });
  }
};