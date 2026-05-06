const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

module.exports = {
  name: "whitelist",
  description: "Güvenli listedeki (whitelist) kullanıcıları listeler.",
  options: [],

  run: async (client, interaction, config, db) => {
    await interaction.deferReply();

    if (!interaction.member.permissions.has("Administrator")) {
      return interaction.editReply({ content: "Bu komutu kullanmak için `Yönetici` yetkisine sahip olmalısın.", ephemeral: true });
    }

    const wlUsers = (process.env.WHITELIST_USERS || "").split(",").filter(id => id.length > 5);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Danger)
        .setLabel("Mesajı Sil")
        .setCustomId("messageDelete_" + interaction.user.id)
    );

    const embed = new EmbedBuilder()
      .setColor(0xFEE75C)
      .setAuthor({ 
        name: `🌟 Güvenli Liste (Whitelist)`, 
        iconURL: interaction.guild.iconURL({ dynamic: true }) 
      })
      .setDescription(wlUsers.length > 0 
        ? `Aşağıdaki kullanıcılar sistem limitlerinden muaftır:\n\n${wlUsers.map(id => `• <@${id}> (\`${id}\`)`).join("\n")}`
        : "Şu anda güvenli listede kimse bulunmuyor.")
      .addFields([
        { 
          name: "ℹ️ Bilgilendirme", 
          value: "Listeye yeni birini eklemek için `.env` dosyasındaki `WHITELIST_USERS` kısmını güncelleyiniz." 
        }
      ])
      .setFooter({ 
        text: `MetuS Guard Protection`, 
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }) 
      })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed], components: [row] });
  }
};
