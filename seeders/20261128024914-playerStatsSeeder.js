'use strict';
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const filePath = ('data/miniSeed.csv');

/*
  Overview
  
  data value    schema name

  playername  = players_id
  date        = games_id
  champion    = champions_id
  kills       = kills
  deaths      = deaths
  assists     = assists
  total cs    = creep_score

  Pseudo
    Query to find 
      players_id
      games_id
      champions
    Traverse through csv for all teams
      find games_id
      find teams_id
      transform data to fit schema and add to results
    Bulk insert into database
*/

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    //Used to catch extra rows from subdividing data during seeding
    var extraRowCount = 0;
    // Query to find 
    //load in champions
    const champions = await queryInterface.sequelize.query(
      'SELECT champions_id, name FROM champions',
      { type: Sequelize.QueryTypes.SELECT }
    );

    //games_id
    const games = await queryInterface.sequelize.query(
      'SELECT games_id, date FROM games',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    //players_id
    const players = await queryInterface.sequelize.query(
      'SELECT ign, players_id FROM players',
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Traverse through csv for all teams
    const playerStats = await new Promise((resolve, reject) => {
      const results = [];

      fs.createReadStream(path.join(__dirname, filePath))
        .pipe(csv())
        .on('data', (row) => {
          //finding the rows containing player data
          if (row.participantid.trim() !== "200" && row.participantid.trim() !== "100") {
            // find game_id
            const dateObj = new Date(row.date);
            const gameId = games.find(({date}) => date.getTime() === (dateObj).getTime());
            
            //find players_id
            const playerId = players.find(({ign}) => ign === row.playername.trim()).players_id;

            const championId = champions.find(({name}) => name === row.champion).champions_id;

            //transform data to fit schema and add to results
            if (gameId === undefined) {
              extraRowCount += 1;
            } else {
              results.push({
                players_id: playerId,
                games_id: gameId.games_id,
                champions_id: championId,
                kills: row.kills,
                deaths:row.deaths,
                assists: row.assists,
                creep_score: row['total cs']
              });
            }
          }
        })
        .on('end', () => resolve(results))
        .on('error', reject);
    });
  
    // Bulk insert into database
    console.log(`${extraRowCount} extra rows at end of dataset missing full game data`);
    await queryInterface.bulkInsert('Player_Stats', playerStats, {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Player_Stats', null, {});
  }
};
