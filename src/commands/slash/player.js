const {
  SlashCommandBuilder,
  ContainerBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const {
  getLocalization,
  getGuildInfo,
  translate,
} = require("../../../util/i18n");

module.exports = {
  data: new SlashCommandBuilder()
    .setName(translate("en", "commands.player.data.name"))
    .setNameLocalizations(getLocalization("commands.player.data.name"))
    .setDescription(translate("en", "commands.player.data.description"))
    .setDescriptionLocalizations(
      getLocalization("commands.player.data.description"),
    )
    .addStringOption((option) =>
      option
        .setName(translate("en", "commands.player.data.options.pseudonym.name"))
        .setNameLocalizations(
          getLocalization("commands.player.data.options.pseudonym.name"),
        )
        .setDescription(
          translate("en", "commands.player.data.options.pseudonym.description"),
        )
        .setDescriptionLocalizations(
          getLocalization("commands.player.data.options.pseudonym.description"),
        )
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async execute(client, interaction, config) {
    const guildInfo = await getGuildInfo(interaction.locale, interaction.guild);
    const currentLang = guildInfo.language;

    const pseudonym = interaction.options.getString(
      translate("en", "commands.player.data.options.pseudonym.name"),
    );

    const response = await fetch(
      `https://api.blrreborn.com/api/v1/players/${pseudonym}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${process.env.BATTLELANDS_API_KEY}` },
      },
    );

    const data = await response.json();

    if (!data || data.error) {
      const errorContainer = new ContainerBuilder()
        .setAccentColor(config.colors.error)
        .addTextDisplayComponents((textDisplay) =>
          textDisplay.setContent(
            `## ❌ ${translate(currentLang, "commands.player.error.undefined.title")}`,
          ),
        )
        .addSeparatorComponents((separator) => separator)
        .addTextDisplayComponents((textDisplay) =>
          textDisplay.setContent(
            translate(
              currentLang,
              "commands.player.error.undefined.description",
            ),
          ),
        );

      return await interaction.editReply({
        components: [errorContainer],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    const dateCreated = new Date(data.created).getTime();
    const dateLastLogin = new Date(data.lastLogin).getTime();

    const container = new ContainerBuilder()
      .setAccentColor(config.colors.normal)
      .addTextDisplayComponents((t) =>
        t.setContent(`## 🥷 ${data.displayName}`),
      )
      .addSeparatorComponents((s) => s)
      .addTextDisplayComponents((t) =>
        t.setContent(
          `🎨 **${translate(currentLang, "commands.player.global.nameColor.title")} :** ${data.nameColor || translate(currentLang, "commands.player.global.nameColor.undefined")}\n🧍 **${translate(currentLang, "commands.player.global.skin.title")} :** ${data.skin || translate(currentLang, "commands.player.global.skin.undefined")}\n🔨 **${translate(currentLang, "commands.player.global.banned.title")} :** ${data.banned ? translate(currentLang, "commands.player.global.banned.yes") : translate(currentLang, "commands.player.global.banned.no")}\n📤 **${translate(currentLang, "commands.player.global.friendCode")} :** ${data.friendCode}\n🕒 **${translate(currentLang, "commands.player.global.created")} :** <t:${Math.floor(dateCreated / 1000)}:F> <t:${Math.floor(dateCreated / 1000)}:R>\n💤 **${translate(currentLang, "commands.player.global.lastLogin")} :** <t:${Math.floor(dateLastLogin / 1000)}:F> <t:${Math.floor(dateLastLogin / 1000)}:R>`,
        ),
      )
      .addSeparatorComponents((s) => s)
      .addTextDisplayComponents((t) =>
        t.setContent(
          `🏅 **${translate(currentLang, "commands.player.stats.wins")} :** ${data.stats.Wins.toLocaleString()}\n🪎 **${translate(currentLang, "commands.player.stats.xp")} :** ${data.stats.XP.toLocaleString()}\n💀 **${translate(currentLang, "commands.player.stats.kills")} :** ${data.stats.Kills.toLocaleString()}\n🎮 **${translate(currentLang, "commands.player.stats.matchesPlayed")} :** ${data.stats.MatchesPlayed.toLocaleString()}\n🏆 **${translate(currentLang, "commands.player.stats.trophiesSeason14")} :** ${data.stats.Trophies_Season14.toLocaleString()}\n**💢 ${translate(currentLang, "commands.player.stats.damage")} :** ${data.stats.Damage.toLocaleString()}`,
        ),
      )
      .addSeparatorComponents((s) => s)
      .addActionRowComponents(
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`player-${data.playFabId}`)
            .setPlaceholder(
              translate(currentLang, "commands.player.select.placeholder"),
            )
            .addOptions([
              {
                label: translate(currentLang, "commands.player.select.home"),
                value: "home",
                emoji: "🏠",
                default: true,
              },
              {
                label: translate(currentLang, "commands.player.select.game"),
                value: "game",
                emoji: "🕹️",
              },
            ]),
        ),
      );

    await interaction.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  },
};
