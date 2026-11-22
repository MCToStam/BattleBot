const { getGuildInfo, translate } = require("../../../util/i18n");

module.exports = async (client, interaction) => {
  const guildInfo = await getGuildInfo(interaction.locale, interaction.guild);
  const currentLang = guildInfo.language;

  const focusedOption = interaction.options.getFocused(true);

  const input = focusedOption.value.toLowerCase();

  if (
    focusedOption.name ===
    translate("en", "commands.player.data.options.pseudonym.name")
  ) {
    const response = await fetch(
      `https://api.blrreborn.com/api/v1/players?name=${input}&limit=100`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${process.env.BATTLELANDS_API_KEY}` },
      },
    );

    const data = await response.json();

    await interaction.respond(
      (data?.players ?? []).slice(0, 25).map((player) => ({
        name: String(player.displayName).slice(0, 100),
        value: String(player.playFabId),
      })),
    );
  }
};
