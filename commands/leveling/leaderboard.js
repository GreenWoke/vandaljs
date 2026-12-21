import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { User } from '../../modules/sql.js';

const PAGE_SIZE = 10;
const MEDALS = ['🥇', '🥈', '🥉'];

export default {
	data: new SlashCommandBuilder()
		.setName('leaderboard')
		.setDescription('Shows the top members of the server ranked by XP.')
		.addIntegerOption((option) => option.setName('page').setDescription('Which page of the leaderboard to show.').setMinValue(1)),

	async execute(interaction) {
		await interaction.deferReply();

		const requested = interaction.options.getInteger('page') ?? 1;
		const { total } = await User.leaderboard(1, 0);
		const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
		const page = Math.min(requested, pageCount);
		const offset = (page - 1) * PAGE_SIZE;
		const { rows } = await User.leaderboard(PAGE_SIZE, offset);

		const lines = await Promise.all(rows.map(async (row, i) => {
			const position = offset + i + 1;
			const marker = MEDALS[position - 1] ?? `**#${position}**`;
			let name;
			try {
				const member = await interaction.guild.members.fetch(String(row.user_id));
				name = member.displayName;
			} catch {
				name = `<@${row.user_id}>`;
			}
			return `${marker} ${name} — Level ${row.usrlevel} · ${row.xp} XP`;
		}));

		const me = await User.create(interaction.user.id);
		const myRank = await me.getRank();

		const embed = new EmbedBuilder()
			.setAuthor({
				name: 'VANDAL',
				iconURL: 'https://projectradio.org/VANDAL/VANDAL-avatar-1024.png',
			})
			.setTitle('Leaderboard')
			.setDescription(lines.length ? lines.join('\n') : 'No one is on the leaderboard yet.')
			.addFields({ name: 'Your rank:', value: `#${myRank} of ${Math.max(total, myRank)} · Level ${me.level} · ${me.xp} XP` })
			.setColor('#057205')
			.setFooter({
				text: `Page ${page}/${pageCount} | Project Radio | Your guide through the noise.`,
				iconURL: 'https://projectradio.org/VANDAL/prlogowhite80x80.png',
			})
			.setTimestamp();

		await interaction.editReply({ embeds: [embed] });
	},
};
