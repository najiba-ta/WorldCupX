import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Team from './models/Team';
import User from './models/User';
import Prediction from './models/Prediction';
import Recommendation from './models/Recommendation';

dotenv.config();

const teamsData = [
  {
    name: 'Argentina',
    confederation: 'CONMEBOL',
    fifaRanking: 1,
    squadSize: 26,
    worldCupTitles: 3,
    coach: 'Lionel Scaloni',
    topPlayers: ['Lionel Messi', 'Lautaro Martínez', 'Alexis Mac Allister'],
    recentForm: ['W', 'W', 'W', 'D', 'W'],
    description: 'Argentina is the reigning World Cup Champion, having won the title in Qatar 2022.',
    history: 'Argentina has won three World Cups (1978, 1986, 2022) and is home to football legends Diego Maradona and Lionel Messi.',
    achievements: ['3x World Cup Champions', '16x Copa América Winners'],
    imageUrl: '/flags/argentina.png',
  },
  {
    name: 'France',
    confederation: 'UEFA',
    fifaRanking: 2,
    squadSize: 26,
    worldCupTitles: 2,
    coach: 'Didier Deschamps',
    topPlayers: ['Kylian Mbappé', 'Antoine Griezmann', 'Ousmane Dembélé'],
    recentForm: ['W', 'L', 'W', 'D', 'W'],
    description: 'France is a dominant force in modern football, having won the World Cup in 1998 and 2018.',
    history: 'France won their first World Cup at home in 1998 under captain Didier Deschamps, and repeated the feat in Russia 2018 with Kylian Mbappé.',
    achievements: ['2x World Cup Champions', '2x European Champions'],
    imageUrl: '/flags/france.png',
  },
  {
    name: 'Spain',
    confederation: 'UEFA',
    fifaRanking: 3,
    squadSize: 26,
    worldCupTitles: 1,
    coach: 'Luis de la Fuente',
    topPlayers: ['Lamine Yamal', 'Rodri', 'Pedri'],
    recentForm: ['W', 'W', 'W', 'W', 'W'],
    description: 'Spain is the reigning European Champion and won their historic sole World Cup in 2010.',
    history: 'Spain dominated world football between 2008 and 2012, winning two Euros and the 2010 World Cup in South Africa with tiki-taka football.',
    achievements: ['1x World Cup Champions', '4x European Champions'],
    imageUrl: '/flags/spain.png',
  },
  {
    name: 'England',
    confederation: 'UEFA',
    fifaRanking: 4,
    squadSize: 26,
    worldCupTitles: 1,
    coach: 'Thomas Tuchel',
    topPlayers: ['Harry Kane', 'Jude Bellingham', 'Bukayo Saka'],
    recentForm: ['L', 'W', 'W', 'D', 'W'],
    description: 'England, the creators of the sport, won the World Cup once in 1966 at home.',
    history: 'England won in 1966 with Bobby Moore and Geoff Hurst. In recent years, they have reached multiple Euro finals and World Cup semi-finals.',
    achievements: ['1x World Cup Champions', '1966 World Cup Winners'],
    imageUrl: '/flags/england.png',
  },
  {
    name: 'Brazil',
    confederation: 'CONMEBOL',
    fifaRanking: 5,
    squadSize: 26,
    worldCupTitles: 5,
    coach: 'Dorival Júnior',
    topPlayers: ['Vinícius Júnior', 'Neymar Jr', 'Rodrygo'],
    recentForm: ['W', 'D', 'W', 'L', 'W'],
    description: 'Brazil is the most successful national team in the FIFA World Cup, being crowned winner five times.',
    history: 'Brazil has a rich history in the World Cup, participating in every edition since 1930. Legendary players like Pelé, Ronaldo, and Ronaldinho have worn the yellow shirt.',
    achievements: ['5x World Cup Champions', '9x Copa América Winners'],
    imageUrl: '/flags/brazil.png',
  },
  {
    name: 'Italy',
    confederation: 'UEFA',
    fifaRanking: 10,
    squadSize: 26,
    worldCupTitles: 4,
    coach: 'Luciano Spalletti',
    topPlayers: ['Nicolò Barella', 'Federico Chiesa', 'Gianluigi Donnarumma'],
    recentForm: ['D', 'W', 'L', 'W', 'W'],
    description: 'Italy is one of the most successful football nations, having won four World Cups.',
    history: 'Italy won in 1934, 1938, 1982, and 2006. They are famous for their defensive excellence ("Catenaccio").',
    achievements: ['4x World Cup Champions', '2x European Champions'],
    imageUrl: '/flags/italy.png',
  },
  {
    name: 'Germany',
    confederation: 'UEFA',
    fifaRanking: 11,
    squadSize: 26,
    worldCupTitles: 4,
    coach: 'Julian Nagelsmann',
    topPlayers: ['Jamal Musiala', 'Florian Wirtz', 'Kai Havertz'],
    recentForm: ['W', 'W', 'D', 'W', 'L'],
    description: 'Germany is known for its tactical discipline and has won four World Cup titles.',
    history: 'Germany has a consistent record, winning titles in 1954, 1974, 1990, and 2014, and appearing in numerous finals.',
    achievements: ['4x World Cup Champions', '3x European Champions'],
    imageUrl: '/flags/germany.png',
  },
  {
    name: 'Morocco',
    confederation: 'CAF',
    fifaRanking: 12,
    squadSize: 26,
    worldCupTitles: 0,
    coach: 'Walid Regragui',
    topPlayers: ['Achraf Hakimi', 'Brahim Díaz', 'Sofyan Amrabat'],
    recentForm: ['W', 'W', 'W', 'W', 'D'],
    description: 'Morocco made history in Qatar 2022 by becoming the first African nation to reach the World Cup semi-finals.',
    history: 'Morocco has participated in 6 World Cups. Their 2022 run was legendary, defeating Spain and Portugal in the knockout stages.',
    achievements: ['1x Africa Cup of Nations Winner', 'First African World Cup Semi-Finalist'],
    imageUrl: '/flags/morocco.png',
  }
];

async function seedDatabase() {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/documind';
  
  console.log('Connecting to MongoDB at:', mongoUri);
  try {
    await mongoose.connect(mongoUri);
    console.log('MongoDB Connected successfully for seeding.');

    // Clear old data
    console.log('Clearing old teams and predictions...');
    await Team.deleteMany({});
    await Prediction.deleteMany({});
    await Recommendation.deleteMany({});

    // Seed Teams
    console.log('Seeding national teams...');
    const insertedTeams = await Team.insertMany(teamsData);
    console.log(`Successfully seeded ${insertedTeams.length} national teams.`);

    // Mock Admin User
    if (insertedTeams.length >= 5) {
      const existingAdmin = await User.findOne({ email: 'admin@worldmind.ai' });
      if (!existingAdmin) {
        console.log('Creating a demo/admin user...');
        const demoUser = new User({
          name: 'Demo Analyst',
          email: 'admin@worldmind.ai',
          password: 'password123',
          role: 'admin',
          photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
          favoriteTeams: [insertedTeams[0]?._id, insertedTeams[4]?._id] // Argentina and Brazil
        });
        await demoUser.save();
        console.log('Demo user admin@worldmind.ai created (Password: password123).');
      } else {
        (existingAdmin as any).favoriteTeams = [insertedTeams[0]?._id, insertedTeams[4]?._id];
        await existingAdmin.save();
        console.log('Demo user updated with favorite teams.');
      }
    }

    console.log('Seeding finished successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();
