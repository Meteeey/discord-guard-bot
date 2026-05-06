const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

module.exports = {
  name: "ping",
  description: "Botun anlık gecikme değerlerini analiz eder.",
  options: [],

  run: async (client, interaction, config, db) => {
    const sent = await interaction.deferReply({ fetchReply: true });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Secondary)
        .setLabel("Yenile")
        .setCustomId("ping_refresh_" + interaction.user.id)
        .setDisabled(true), 
      new ButtonBuilder()
        .setStyle(ButtonStyle.Danger)
        .setLabel("Mesajı Sil")
        .setCustomId("messageDelete_" + interaction.user.id)
    );

    const ping = client.ws.ping;
    const msgPing = sent.createdTimestamp - interaction.createdTimestamp;

    const embed = new EmbedBuilder()
      .setColor(ping > 200 ? 0xED4245 : 0x57F287)
      .setAuthor({ 
        name: `${client.user.username} | Gecikme Analizi`, 
        iconURL: client.user.displayAvatarURL() 
      })
      .setDescription(`Sistem performansı şu an **${ping < 100 ? "Mükemmel" : ping < 200 ? "Normal" : "Kritik"}** seviyede.`)
      .addFields([
        {
          name: "🚀 WebSocket",
          value: `\`\`\`arm\n${ping}ms\n\`\`\``,
          inline: true
        },
        {
          name: "⏱️ Yanıt Süresi",
          value: `\`\`\`arm\n${msgPing}ms\n\`\`\``,
          inline: true
        }
      ])
      .setFooter({ 
        text: `${interaction.user.tag} tarafından sorgulandı.`, 
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }) 
      })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed], components: [row] });
  }
};
