const {
  ContainerBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const { getGuildInfo, translate } = require("../../../../util/i18n");

module.exports = {
  data: {
    name: "player",
  },

  async execute(client, interaction, config) {
    const guildInfo = await getGuildInfo(interaction.locale, interaction.guild);
    const currentLang = guildInfo.language;

    const playFabId = interaction.customId.split("-")[1];
    const category = interaction.values[0];

    const response = await fetch(
      `https://api.blrreborn.com/api/v1/players/${playFabId}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${process.env.BATTLELANDS_API_KEY}` },
      },
    );

    const data = await response.json();

    const dateCreated = new Date(data.created).getTime();
    const dateLastLogin = new Date(data.lastLogin).getTime();

    const container = new ContainerBuilder()
      .setAccentColor(config.colors.normal)
      .addTextDisplayComponents((t) =>
        t.setContent(
          `## 🥷 ${data.displayName}${category !== "home" ? ` - ${translate(currentLang, `commands.player.select.${category}`)}` : ""}`,
        ),
      )
      .addSeparatorComponents((s) => s);

    if (category === "home") {
      container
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
        );
    } else if (category === "game") {
      /*const responseGame = await fetch(
        `https://api.blrreborn.com/api/v1/players/${playFabId}/games`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${process.env.BATTLELANDS_API_KEY}`,
          },
        },
      );

      const dataGame = await responseGame.json();*/

      container.addTextDisplayComponents((t) =>
        t.setContent(translate(currentLang, "commands.player.select.game_no")),
      );
    }

    container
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
                default: category === "home",
              },
              {
                label: translate(currentLang, "commands.player.select.game"),
                value: "game",
                emoji: "🕹️",
                default: category === "game",
              },
            ]),
        ),
      );

    await interaction.update({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  },
};
